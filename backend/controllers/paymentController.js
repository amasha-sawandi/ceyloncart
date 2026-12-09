const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Order = require("../models/Order");

const {
  getPayHereConfig
} = require("../config/payhere");

const {
  generatePaymentHash,
  formatAmount,
  verifyPaymentSignature
} = require("../utils/payhereUtils");

const {
  generatePaymentReference,
  createCODPayments,
  syncOrderPaymentStatus
} = require("../services/paymentService");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const handleError = (res, error) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  if (
    error.name === "VersionError" ||
    error.code === 11000
  ) {
    return res.status(409).json({
      success: false,
      message: "Payment conflict. Please try again"
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid payment data"
    });
  }

  console.error(
    "Payment operation failed:",
    error.name
  );

  return res.status(500).json({
    success: false,
    message: "Something went wrong"
  });
};

// ==========================================
// CONFIRM CASH ON DELIVERY PAYMENT - ADMIN
// ==========================================

const confirmCODPayment = async (req, res) => {
  const { orderId, sellerOrderId } = req.params;

  const { collectedAmount } = req.body || {};

  if (req.user?.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied"
    });
  }

  if (
    !mongoose.isObjectIdOrHexString(orderId) ||
    !mongoose.isObjectIdOrHexString(sellerOrderId)
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID"
    });
  }

  if (
    typeof collectedAmount !== "number" ||
    !Number.isFinite(collectedAmount) ||
    collectedAmount <= 0 ||
    !Number.isSafeInteger(
      Math.round(collectedAmount * 100)
    )
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid collected amount"
    });
  }

  let session;
  let confirmedPayment;
  let updatedOrder;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const order = await Order.findById(
        orderId
      ).session(session);

      if (!order) {
        throw createError("Order not found", 404);
      }

      if (order.paymentMethod !== "cod") {
        throw createError(
          "This is not a COD order",
          400
        );
      }

      const sellerOrder =
        order.sellerOrders.id(sellerOrderId);

      if (!sellerOrder) {
        throw createError(
          "Seller order not found",
          404
        );
      }

      if (sellerOrder.status !== "delivered") {
        throw createError(
          "Order must be delivered before confirming payment",
          400
        );
      }

      // Support orders created before payment integration
      await createCODPayments(order, session);

      const payment = await Payment.findOne({
        order: order._id,
        sellerOrder: sellerOrder._id,
        paymentMethod: "cod"
      }).session(session);

      if (!payment) {
        throw createError(
          "Payment record not found",
          404
        );
      }

      if (payment.status === "paid") {
        throw createError(
          "Payment has already been confirmed",
          409
        );
      }

      if (payment.status !== "pending") {
        throw createError(
          "Payment cannot be confirmed",
          409
        );
      }

      const expectedCents = Math.round(
        sellerOrder.totalAmount * 100
      );

      const collectedCents = Math.round(
        collectedAmount * 100
      );

      if (
        collectedCents !== expectedCents ||
        Math.round(payment.amount * 100) !== expectedCents
      ) {
        throw createError(
          "Collected amount does not match order amount",
          400
        );
      }

      payment.status = "paid";
      payment.verified = true;
      payment.verifiedAt = new Date();
      payment.paidAt = new Date();
      payment.collectedBy = req.user._id;

      await payment.save({ session });

      await syncOrderPaymentStatus(
        order,
        session
      );

      confirmedPayment = payment.toObject();

      updatedOrder = order.toObject();
    });

    return res.status(200).json({
      success: true,
      message: "COD payment confirmed successfully",
      payment: confirmedPayment,
      order: updatedOrder
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// INITIATE ONLINE PAYMENT - CUSTOMER
// ==========================================

const initiateOnlinePayment = async (req, res) => {
  const { orderId } = req.params;

  let session;
  let paymentData;

  try {
    // Validate customer role
    if (req.user?.role !== "customer") {
      throw createError(
        "Access denied",
        403
      );
    }

    // Validate order ID
    if (!mongoose.isObjectIdOrHexString(orderId)) {
      throw createError(
        "Invalid order ID",
        400
      );
    }

    const config = getPayHereConfig();

    // Validate callback URLs
    const requiredUrls = [
      config.notifyUrl,
      config.returnUrl,
      config.cancelUrl
    ];

    for (const value of requiredUrls) {
      let url;

      try {
        url = new URL(value);

      } catch {
        throw createError(
          "Payment callback URLs are not configured",
          503
        );
      }

      if (url.protocol !== "https:") {
        throw createError(
          "Payment callback URLs must use HTTPS",
          503
        );
      }
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // Validate order ownership
      const order = await Order.findOne({
        _id: orderId,
        customer: req.user._id
      }).session(session);

      if (!order) {
        throw createError(
          "Order not found",
          404
        );
      }

      // Validate payment method
      if (order.paymentMethod !== "card") {
        throw createError(
          "This is not an online payment order",
          400
        );
      }

      // Prevent duplicate successful payments
      if (order.paymentStatus === "paid") {
        throw createError(
          "Order has already been paid",
          409
        );
      }

      if (
        order.status !== "pending" ||
        order.paymentStatus !== "pending"
      ) {
        throw createError(
          "Order is not eligible for payment",
          409
        );
      }

      // Calculate payable amount
      const activeSellerOrders =
        order.sellerOrders.filter(
          item => item.status !== "cancelled"
        );

      if (activeSellerOrders.length === 0) {
        throw createError(
          "No payable items found",
          400
        );
      }

      const amountCents = activeSellerOrders.reduce(
        (total, item) =>
          total + Math.round(item.totalAmount * 100),
        0
      );

      if (
        !Number.isSafeInteger(amountCents) ||
        amountCents <= 0
      ) {
        throw createError(
          "Invalid payment amount",
          400
        );
      }

      const amount = amountCents / 100;

      // Prevent duplicate payment initiation
      const existingPayment = await Payment.findOne({
        order: order._id,
        paymentMethod: "card"
      }).session(session);

      if (existingPayment) {
        throw createError(
          "A payment attempt already exists for this order",
          409
        );
      }

      // Generate payment reference
      const paymentReference =
        generatePaymentReference();

      // Create pending payment record
      const payment = new Payment({
        paymentReference,

        order: order._id,

        customer: req.user._id,

        paymentMethod: "card",

        paymentGateway: "payhere",

        amount,

        currency: "LKR",

        status: "pending",

        verified: false
      });

      await payment.save({ session });

      // Link payment reference to order
      order.paymentReference = paymentReference;

      await order.save({ session });

      // Generate secure payment hash
      const hash = generatePaymentHash(
        paymentReference,
        amount,
        "LKR"
      );

      // Prepare customer information
      const address = order.shippingAddress;

      const nameParts = address.fullName
        .trim()
        .split(/\s+/);

      const firstName = nameParts.shift();

      const lastName =
        nameParts.join(" ") || firstName;

      // Prepare PayHere checkout request
      paymentData = {
        paymentId: payment._id,

        paymentReference,

        checkoutUrl: config.checkoutUrl,

        payment: {
          merchant_id: config.merchantId,

          return_url: config.returnUrl,

          cancel_url: config.cancelUrl,

          notify_url: config.notifyUrl,

          order_id: paymentReference,

          items: `CeylonCart Order ${order.orderNumber}`,

          currency: "LKR",

          amount: formatAmount(amount),

          first_name: firstName,

          last_name: lastName,

          email: req.user.email,

          phone: address.phone,

          address: [
            address.addressLine1,
            address.addressLine2
          ].filter(Boolean).join(", "),

          city: address.city,

          country: "Sri Lanka",

          hash
        }
      };
    });

    return res.status(200).json({
      success: true,
      message: "Online payment initiated successfully",
      data: paymentData
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// PAYHERE PAYMENT NOTIFICATION WEBHOOK
// ==========================================

const handlePayHereNotification = async (req, res) => {
  let session;

  try {
    // Validate notification content type
    if (!req.is("application/x-www-form-urlencoded")) {
      return res.status(415).send(
        "Unsupported content type"
      );
    }

    const data = req.body || {};

    // Verify PayHere notification signature
    if (!verifyPaymentSignature(data)) {
      return res.status(403).send(
        "Invalid payment signature"
      );
    }

    const {
      order_id,
      payment_id,
      payhere_amount,
      payhere_currency,
      status_code
    } = data;

    // Validate payment reference
    if (!/^PAY-[A-F0-9]{24}$/.test(order_id)) {
      return res.status(400).send(
        "Invalid payment reference"
      );
    }

    // Validate gateway payment ID
    if (
      typeof payment_id !== "string" ||
      !payment_id.trim() ||
      payment_id.length > 100
    ) {
      return res.status(400).send(
        "Invalid gateway payment ID"
      );
    }

    // Validate payment amount
    if (!/^\d+(\.\d{1,2})?$/.test(payhere_amount)) {
      return res.status(400).send(
        "Invalid payment amount"
      );
    }

    const receivedAmountCents = Math.round(
      Number(payhere_amount) * 100
    );

    if (
      !Number.isSafeInteger(receivedAmountCents) ||
      receivedAmountCents <= 0
    ) {
      return res.status(400).send(
        "Invalid payment amount"
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // Find original payment record
      const payment = await Payment.findOne({
        paymentReference: order_id,
        paymentMethod: "card",
        paymentGateway: "payhere"
      }).session(session);

      if (!payment) {
        throw createError(
          "Payment record not found",
          404
        );
      }

      // Verify amount against database
      const expectedAmountCents = Math.round(
        payment.amount * 100
      );

      if (
        receivedAmountCents !== expectedAmountCents
      ) {
        throw createError(
          "Payment amount mismatch",
          400
        );
      }

      // Verify currency
      if (payment.currency !== payhere_currency) {
        throw createError(
          "Payment currency mismatch",
          400
        );
      }

      // Find related order
      const order = await Order.findById(
        payment.order
      ).session(session);

      if (!order) {
        throw createError(
          "Related order not found",
          404
        );
      }

      // Verify payment and order relationship
      if (
        order.paymentMethod !== "card" ||
        order.paymentReference !== order_id ||
        !order.customer.equals(payment.customer)
      ) {
        throw createError(
          "Invalid payment relationship",
          409
        );
      }

      // Prevent conflicting gateway payment IDs
      if (
        payment.gatewayPaymentId &&
        payment.gatewayPaymentId !== payment_id
      ) {
        throw createError(
          "Conflicting gateway payment ID",
          409
        );
      }

      // Prevent replay after chargeback
      if (payment.status === "chargedback") {
        return;
      }

      // Preserve refund records
      if (
        ["refunded", "partially_refunded"]
          .includes(payment.status)
      ) {
        if (status_code === "-3") {
          throw createError(
            "Chargeback requires manual review",
            409
          );
        }

        return;
      }

      // Prevent delayed notifications from
      // overwriting successful payments
      if (
        payment.status === "paid" &&
        status_code !== "-3"
      ) {
        return;
      }

      const now = new Date();

      // ======================================
      // SUCCESSFUL PAYMENT
      // ======================================

      if (status_code === "2") {

        if (order.status !== "pending") {
          throw createError(
            "Order requires manual payment review",
            409
          );
        }

        const payableCents = order.sellerOrders
          .filter(
            item => item.status !== "cancelled"
          )
          .reduce(
            (total, item) =>
              total + Math.round(item.totalAmount * 100),
            0
          );

        if (
          payableCents !== receivedAmountCents
        ) {
          throw createError(
            "Order amount mismatch",
            409
          );
        }

        payment.status = "paid";

        payment.gatewayPaymentId = payment_id;

        payment.gatewayStatusCode = status_code;

        payment.verified = true;

        payment.verifiedAt = now;

        payment.paidAt = now;

        payment.failureReason = "";

        order.paymentStatus = "paid";

        order.paidAt = now;
      }

      // ======================================
      // PENDING PAYMENT
      // ======================================

      else if (status_code === "0") {

        if (
          !["pending", "processing"]
            .includes(payment.status)
        ) {
          return;
        }

        payment.status = "processing";

        payment.gatewayStatusCode = status_code;

        order.paymentStatus = "pending";
      }

      // ======================================
      // CANCELLED PAYMENT
      // ======================================

      else if (status_code === "-1") {

        payment.status = "cancelled";

        payment.gatewayStatusCode = status_code;

        payment.failureReason =
          "Payment cancelled";

        order.paymentStatus = "failed";
      }

      // ======================================
      // FAILED PAYMENT
      // ======================================

      else if (status_code === "-2") {

        payment.status = "failed";

        payment.gatewayStatusCode = status_code;

        payment.failureReason =
          "Payment failed";

        order.paymentStatus = "failed";
      }

      // ======================================
      // CHARGEBACK
      // ======================================

      else if (status_code === "-3") {

        if (
          payment.status !== "paid" ||
          !payment.gatewayPaymentId
        ) {
          throw createError(
            "Chargeback requires manual review",
            409
          );
        }

        payment.status = "chargedback";

        payment.gatewayStatusCode = status_code;

        payment.failureReason =
          "Payment reversed by payment provider";

        // Block further seller fulfillment
        order.paymentStatus = "failed";
      }

      // Save both records atomically
      await payment.save({ session });

      await order.save({ session });
    });

    return res.status(200).send("OK");

  } catch (error) {

    console.error(
      "PayHere notification error:",
      error.name
    );

    return res
      .status(error.statusCode || 500)
      .send("Payment notification processing failed");

  } finally {

    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// EXPORT CONTROLLER FUNCTIONS
// ==========================================
// ==========================================
// PAYMENT STATUSES
// ==========================================

const PAYMENT_STATUSES = [
  "pending",
  "processing",
  "paid",
  "failed",
  "cancelled",
  "partially_refunded",
  "refunded",
  "chargedback"
];

// ==========================================
// PAYMENT PAGINATION
// ==========================================

const validatePaymentPagination = (page, limit) => {
  if (
    typeof page !== "string" ||
    typeof limit !== "string" ||
    !/^\d+$/.test(page) ||
    !/^\d+$/.test(limit)
  ) {
    throw createError(
      "Invalid pagination parameters",
      400
    );
  }

  const currentPage = Number(page);
  const pageLimit = Number(limit);

  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1 ||
    currentPage > 100000 ||
    !Number.isSafeInteger(pageLimit) ||
    pageLimit < 1 ||
    pageLimit > 100
  ) {
    throw createError(
      "Invalid pagination parameters",
      400
    );
  }

  return {
    currentPage,
    pageLimit,
    skip: (currentPage - 1) * pageLimit
  };
};

const buildPaymentPagination = (
  totalPayments,
  currentPage,
  pageLimit
) => {
  const totalPages = Math.ceil(
    totalPayments / pageLimit
  );

  return {
    currentPage,
    totalPages,
    totalPayments,
    limit: pageLimit,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1
  };
};

// ==========================================
// GET CUSTOMER PAYMENT HISTORY
// ==========================================

const getMyPayments = async (req, res) => {
  try {
    if (req.user?.role !== "customer") {
      throw createError("Access denied", 403);
    }

    const {
      status,
      paymentMethod,
      page = "1",
      limit = "10"
    } = req.query;

    const {
      currentPage,
      pageLimit,
      skip
    } = validatePaymentPagination(page, limit);

    const filter = {
      customer: req.user._id
    };

    if (status !== undefined) {
      if (!PAYMENT_STATUSES.includes(status)) {
        throw createError(
          "Invalid payment status",
          400
        );
      }

      filter.status = status;
    }

    if (paymentMethod !== undefined) {
      if (!["cod", "card"].includes(paymentMethod)) {
        throw createError(
          "Invalid payment method",
          400
        );
      }

      filter.paymentMethod = paymentMethod;
    }

    const [payments, totalPayments] =
      await Promise.all([
        Payment.find(filter)
          .select(
            "-refunds.processedBy -collectedBy -__v"
          )
          .populate(
            "order",
            "orderNumber status paymentStatus"
          )
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip(skip)
          .limit(pageLimit)
          .lean(),

        Payment.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,
      payments,
      pagination: buildPaymentPagination(
        totalPayments,
        currentPage,
        pageLimit
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET CUSTOMER PAYMENT BY ID
// ==========================================

const getMyPaymentById = async (req, res) => {
  try {
    if (req.user?.role !== "customer") {
      throw createError("Access denied", 403);
    }

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError(
        "Invalid payment ID",
        400
      );
    }

    const payment = await Payment.findOne({
      _id: id,
      customer: req.user._id
    })
      .select(
        "-refunds.processedBy -collectedBy -__v"
      )
      .populate(
        "order",
        "orderNumber status paymentStatus"
      );

    if (!payment) {
      throw createError(
        "Payment not found",
        404
      );
    }

    return res.status(200).json({
      success: true,
      payment
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET ALL PAYMENTS - ADMIN
// ==========================================

const getAdminPayments = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const {
      status,
      paymentMethod,
      paymentGateway,
      customer,
      order,
      search,
      page = "1",
      limit = "20"
    } = req.query;

    const {
      currentPage,
      pageLimit,
      skip
    } = validatePaymentPagination(page, limit);

    const filter = {};

    if (status !== undefined) {
      if (!PAYMENT_STATUSES.includes(status)) {
        throw createError(
          "Invalid payment status",
          400
        );
      }

      filter.status = status;
    }

    if (paymentMethod !== undefined) {
      if (!["cod", "card"].includes(paymentMethod)) {
        throw createError(
          "Invalid payment method",
          400
        );
      }

      filter.paymentMethod = paymentMethod;
    }

    if (paymentGateway !== undefined) {
      if (
        !["manual", "payhere"]
          .includes(paymentGateway)
      ) {
        throw createError(
          "Invalid payment gateway",
          400
        );
      }

      filter.paymentGateway = paymentGateway;
    }

    if (customer !== undefined) {
      if (!mongoose.isObjectIdOrHexString(customer)) {
        throw createError(
          "Invalid customer ID",
          400
        );
      }

      filter.customer = customer;
    }

    if (order !== undefined) {
      if (!mongoose.isObjectIdOrHexString(order)) {
        throw createError(
          "Invalid order ID",
          400
        );
      }

      filter.order = order;
    }

    if (search !== undefined) {
      if (
        typeof search !== "string" ||
        search.length > 100
      ) {
        throw createError(
          "Invalid search value",
          400
        );
      }

      const escapedSearch = search
        .trim()
        .replace(
          /[.*+?^${}()|[\]\\]/g,
          "\\$&"
        );

      filter.$or = [
        {
          paymentReference: {
            $regex: escapedSearch,
            $options: "i"
          }
        },
        {
          gatewayPaymentId: {
            $regex: escapedSearch,
            $options: "i"
          }
        }
      ];
    }

    const [payments, totalPayments] =
      await Promise.all([
        Payment.find(filter)
          .populate(
            "customer",
            "name email phone"
          )
          .populate(
            "order",
            "orderNumber status paymentStatus"
          )
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip(skip)
          .limit(pageLimit)
          .lean(),

        Payment.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,
      payments,
      pagination: buildPaymentPagination(
        totalPayments,
        currentPage,
        pageLimit
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET PAYMENT DETAILS - ADMIN
// ==========================================

const getAdminPaymentById = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError(
        "Invalid payment ID",
        400
      );
    }

    const payment = await Payment.findById(id)
      .populate(
        "customer",
        "name email phone profileImage"
      )
      .populate(
        "order",
        "orderNumber status paymentStatus totalAmount"
      )
      .populate(
        "collectedBy",
        "name email"
      )
      .populate(
        "refunds.processedBy",
        "name email"
      );

    if (!payment) {
      throw createError(
        "Payment not found",
        404
      );
    }

    return res.status(200).json({
      success: true,
      payment
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET PAYMENT STATISTICS - ADMIN
// ==========================================

const getAdminPaymentStats = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const [result] = await Payment.aggregate([
      {
        $facet: {
          overview: [
            {
              $group: {
                _id: null,
                totalPayments: {
                  $sum: 1
                }
              }
            }
          ],

          statusSummary: [
            {
              $group: {
                _id: "$status",
                count: {
                  $sum: 1
                },
                totalAmount: {
                  $sum: "$amount"
                }
              }
            }
          ],

          methodSummary: [
            {
              $group: {
                _id: "$paymentMethod",
                count: {
                  $sum: 1
                }
              }
            }
          ],

          collectedSummary: [
            {
              $match: {
                verified: true,
                status: {
                  $in: [
                    "paid",
                    "partially_refunded",
                    "refunded"
                  ]
                }
              }
            },
            {
              $group: {
                _id: null,
                grossCollected: {
                  $sum: "$amount"
                },
                totalRefunded: {
                  $sum: "$refundedAmount"
                }
              }
            }
          ]
        }
      }
    ]);

    const overview =
      result?.overview?.[0] || {};

    const collected =
      result?.collectedSummary?.[0] || {};

    const roundAmount = (amount) =>
      Math.round(amount * 100) / 100;

    const stats = {
      totalPayments: overview.totalPayments || 0,

      grossCollected: roundAmount(
        collected.grossCollected || 0
      ),

      totalRefunded: roundAmount(
        collected.totalRefunded || 0
      ),

      netCollected: 0,

      pendingAmount: 0,

      failedAmount: 0,

      chargebackAmount: 0,

      paymentStatuses: {},

      paymentMethods: {
        cod: 0,
        card: 0
      },

      currency: "LKR"
    };

    stats.netCollected = roundAmount(
      stats.grossCollected - stats.totalRefunded
    );

    for (const status of PAYMENT_STATUSES) {
      stats.paymentStatuses[status] = 0;
    }

    for (const item of result?.statusSummary || []) {
      stats.paymentStatuses[item._id] =
        item.count;

      if (
        ["pending", "processing"].includes(item._id)
      ) {
        stats.pendingAmount += item.totalAmount;
      }

      if (item._id === "failed") {
        stats.failedAmount += item.totalAmount;
      }

      if (item._id === "chargedback") {
        stats.chargebackAmount += item.totalAmount;
      }
    }

    for (const item of result?.methodSummary || []) {
      stats.paymentMethods[item._id] =
        item.count;
    }

    stats.pendingAmount = roundAmount(
      stats.pendingAmount
    );

    stats.failedAmount = roundAmount(
      stats.failedAmount
    );

    stats.chargebackAmount = roundAmount(
      stats.chargebackAmount
    );

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};
module.exports = {
  confirmCODPayment,
  initiateOnlinePayment,
  handlePayHereNotification,

  getMyPayments,
  getMyPaymentById,

  getAdminPayments,
  getAdminPaymentById,
  getAdminPaymentStats
};