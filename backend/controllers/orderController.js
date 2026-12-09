const mongoose = require("mongoose");
const crypto = require("crypto");

const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Category = require("../models/Category");
const User = require("../models/User");
const Payment = require("../models/Payment");

const {
  createCODPayments,
  syncOrderPaymentStatus
} = require("../services/paymentService");

// ==========================================
// CONSTANTS
// ==========================================

const SHIPPING_FEE = 350;

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "partially_shipped",
  "shipped",
  "partially_delivered",
  "delivered",
  "partially_cancelled",
  "cancelled",
  "completed"
];

const SELLER_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled"
];

const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "partially_refunded",
  "refunded"
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

const toCents = (amount) => {
  return Math.round(amount * 100);
};

const fromCents = (amount) => {
  return amount / 100;
};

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
      message: "Order data changed. Please try again."
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  console.error("Order error:", error.name);

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

// ==========================================
// GENERATE ORDER NUMBER
// ==========================================

const generateOrderNumber = () => {
  const date = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  const random = crypto
    .randomBytes(8)
    .toString("hex")
    .toUpperCase();

  return `CC-${date}-${random}`;
};

// ==========================================
// PAGINATION
// ==========================================

const validatePagination = (page, limit) => {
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

const buildPagination = (
  totalOrders,
  currentPage,
  pageLimit
) => {
  const totalPages = Math.ceil(
    totalOrders / pageLimit
  );

  return {
    currentPage,
    totalPages,
    totalOrders,
    limit: pageLimit,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1
  };
};

// ==========================================
// VALIDATE SHIPPING ADDRESS
// ==========================================

const validateShippingAddress = (address) => {
  if (
    !address ||
    typeof address !== "object" ||
    Array.isArray(address)
  ) {
    throw createError(
      "Shipping address is required",
      400
    );
  }

  const requiredFields = [
    "fullName",
    "phone",
    "addressLine1",
    "city",
    "district",
    "postalCode"
  ];

  for (const field of requiredFields) {
    if (
      typeof address[field] !== "string" ||
      !address[field].trim() ||
      address[field].trim().length > 200
    ) {
      throw createError(
        `Invalid shipping address field: ${field}`,
        400
      );
    }
  }

  if (
    address.addressLine2 !== undefined &&
    (
      typeof address.addressLine2 !== "string" ||
      address.addressLine2.length > 200
    )
  ) {
    throw createError(
      "Invalid address line 2",
      400
    );
  }

  const phoneRegex = /^(?:\+94|0)7\d{8}$/;

  if (!phoneRegex.test(address.phone.trim())) {
    throw createError(
      "Invalid Sri Lankan phone number",
      400
    );
  }

  if (!/^\d{5}$/.test(address.postalCode.trim())) {
    throw createError(
      "Invalid postal code",
      400
    );
  }

  if (
    address.country !== undefined &&
    address.country !== "Sri Lanka"
  ) {
    throw createError(
      "Only Sri Lankan shipping addresses are supported",
      400
    );
  }
};

// ==========================================
// CALCULATE MAIN ORDER STATUS
// ==========================================

const calculateOrderStatus = (sellerOrders) => {
  const statuses = sellerOrders.map(
    item => item.status
  );

  if (statuses.every(s => s === "cancelled")) {
    return "cancelled";
  }

  if (statuses.some(s => s === "cancelled")) {
    return "partially_cancelled";
  }

  if (statuses.every(s => s === "delivered")) {
    return "delivered";
  }

  if (statuses.some(s => s === "delivered")) {
    return "partially_delivered";
  }

  if (statuses.every(s => s === "shipped")) {
    return "shipped";
  }

  if (statuses.some(s => s === "shipped")) {
    return "partially_shipped";
  }

  if (statuses.some(s => s === "processing")) {
    return "processing";
  }

  if (statuses.every(s => s === "confirmed")) {
    return "confirmed";
  }

  return "pending";
};

// ==========================================
// FORMAT SELLER ORDER
// ==========================================

const formatSellerOrder = (order, sellerId) => {
  const sellerOrders = order.sellerOrders.filter(
    item =>
      item.seller.toString() === sellerId.toString()
  );

  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    shippingAddress: order.shippingAddress,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    currency: order.currency,
    sellerOrders,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt
  };
};

// ==========================================
// CREATE ORDER - CUSTOMER
// ==========================================

const createOrder = async (req, res) => {
  let session;
  let createdOrder;

  try {
    const {
      shippingAddress,
      paymentMethod = "cod",
      notes = ""
    } = req.body;

    validateShippingAddress(shippingAddress);

    // Support COD and Online Card Payments
    if (!["cod", "card"].includes(paymentMethod)) {
      throw createError(
        "Invalid payment method",
        400
      );
    }

    if (
      typeof notes !== "string" ||
      notes.length > 500
    ) {
      throw createError(
        "Invalid order notes",
        400
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({
        customer: req.user._id
      }).session(session);

      if (!cart || cart.items.length === 0) {
        throw createError(
          "Shopping cart is empty",
          400
        );
      }

      const sellerGroups = new Map();

      let subtotalCents = 0;

      for (const cartItem of cart.items) {
        const quantity = cartItem.quantity;

        if (
          !Number.isSafeInteger(quantity) ||
          quantity < 1
        ) {
          throw createError(
            "Invalid product quantity",
            400
          );
        }

        const product = await Product.findOne({
          _id: cartItem.product,
          status: "approved",
          isActive: true
        }).session(session);

        if (!product) {
          throw createError(
            "A product in your cart is unavailable",
            400
          );
        }

        const category = await Category.findOne({
          _id: product.category,
          isActive: true
        }).session(session);

        if (!category) {
          throw createError(
            `Category unavailable for ${product.name}`,
            400
          );
        }

        const seller = await User.findOne({
          _id: product.seller,
          role: "seller",
          isActive: true
        }).session(session);

        if (!seller) {
          throw createError(
            `Seller unavailable for ${product.name}`,
            400
          );
        }

        if (product.stock < quantity) {
          throw createError(
            `Insufficient stock for ${product.name}`,
            409
          );
        }

        const sellingPrice =
          product.discountPrice ?? product.price;

        if (
          !Number.isFinite(sellingPrice) ||
          sellingPrice < 0
        ) {
          throw createError(
            "Invalid product price",
            400
          );
        }

        const unitPriceCents = toCents(sellingPrice);

        const itemTotalCents =
          unitPriceCents * quantity;

        if (
          !Number.isSafeInteger(unitPriceCents) ||
          !Number.isSafeInteger(itemTotalCents)
        ) {
          throw createError(
            "Invalid order amount",
            400
          );
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            status: "approved",
            isActive: true,
            stock: { $gte: quantity }
          },
          {
            $inc: {
              stock: -quantity
            }
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw createError(
            `Stock unavailable for ${product.name}`,
            409
          );
        }

        const sellerId = product.seller.toString();

        if (!sellerGroups.has(sellerId)) {
          sellerGroups.set(sellerId, {
            seller: product.seller,
            items: [],
            subtotalCents: 0
          });
        }

        const group = sellerGroups.get(sellerId);

        group.items.push({
          product: product._id,
          name: product.name,
          image: product.images?.[0] || "",
          sku: product.sku,
          quantity,
          unitPrice: fromCents(unitPriceCents),
          totalPrice: fromCents(itemTotalCents)
        });

        group.subtotalCents += itemTotalCents;
        subtotalCents += itemTotalCents;
      }

      const sellerOrders = [];

      let shippingFeeCents = 0;

      for (const group of sellerGroups.values()) {
        const sellerShippingCents =
          toCents(SHIPPING_FEE);

        const sellerTotalCents =
          group.subtotalCents + sellerShippingCents;

        if (!Number.isSafeInteger(sellerTotalCents)) {
          throw createError(
            "Invalid seller order amount",
            400
          );
        }

        shippingFeeCents += sellerShippingCents;

        sellerOrders.push({
          seller: group.seller,
          items: group.items,
          subtotal: fromCents(group.subtotalCents),
          shippingFee: fromCents(sellerShippingCents),
          totalAmount: fromCents(sellerTotalCents),
          status: "pending"
        });
      }

      const totalAmountCents =
        subtotalCents + shippingFeeCents;

      if (
        !Number.isSafeInteger(totalAmountCents) ||
        totalAmountCents <= 0
      ) {
        throw createError(
          "Invalid total order amount",
          400
        );
      }

      const order = new Order({
        orderNumber: generateOrderNumber(),

        customer: req.user._id,

        sellerOrders,

        shippingAddress: {
          fullName: shippingAddress.fullName.trim(),
          phone: shippingAddress.phone.trim(),
          addressLine1:
            shippingAddress.addressLine1.trim(),
          addressLine2:
            shippingAddress.addressLine2?.trim() || "",
          city: shippingAddress.city.trim(),
          district: shippingAddress.district.trim(),
          postalCode:
            shippingAddress.postalCode.trim(),
          country: "Sri Lanka"
        },

        subtotal: fromCents(subtotalCents),

        shippingFee: fromCents(shippingFeeCents),

        totalAmount: fromCents(totalAmountCents),

        currency: "LKR",

        paymentMethod,

        paymentStatus: "pending",

        status: "pending",

        notes: notes.trim()
      });

      await order.save({ session });

      // Create payment records for COD orders only
      await createCODPayments(order, session);

      // Clear shopping cart
      cart.items = [];

      await cart.save({ session });

      createdOrder = order;
    });

    return res.status(201).json({
      success: true,

      message:
        paymentMethod === "card"
          ? "Order created. Please complete online payment."
          : "Order placed successfully",

      order: createdOrder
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
// GET CUSTOMER ORDERS
// ==========================================

const getMyOrders = async (req, res) => {
  try {
    const {
      status,
      page = "1",
      limit = "10"
    } = req.query;

    const {
      currentPage,
      pageLimit,
      skip
    } = validatePagination(page, limit);

    const filter = {
      customer: req.user._id
    };

    if (status !== undefined) {
      if (!ORDER_STATUSES.includes(status)) {
        throw createError(
          "Invalid order status",
          400
        );
      }

      filter.status = status;
    }

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .populate(
          "sellerOrders.seller",
          "name profileImage"
        )
        .sort({
          createdAt: -1,
          _id: -1
        })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Order.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      orders,
      pagination: buildPagination(
        totalOrders,
        currentPage,
        pageLimit
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET CUSTOMER ORDER BY ID
// ==========================================

const getMyOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      throw createError("Invalid order ID", 400);
    }

    const order = await Order.findOne({
      _id: id,
      customer: req.user._id
    }).populate(
      "sellerOrders.seller",
      "name profileImage"
    );

    if (!order) {
      throw createError("Order not found", 404);
    }

    return res.status(200).json({
      success: true,
      order
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET CUSTOMER ORDER STATISTICS
// ==========================================

const getMyOrderStats = async (req, res) => {
  try {
    const result = await Order.aggregate([
      {
        $match: {
          customer: new mongoose.Types.ObjectId(
            req.user._id
          )
        }
      },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    const stats = {
      totalOrders: 0
    };

    for (const status of ORDER_STATUSES) {
      stats[status] = 0;
    }

    for (const item of result) {
      stats[item._id] = item.count;
      stats.totalOrders += item.count;
    }

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER ORDERS
// ==========================================

const getSellerOrders = async (req, res) => {
  try {
    const {
      status,
      page = "1",
      limit = "10"
    } = req.query;

    const {
      currentPage,
      pageLimit,
      skip
    } = validatePagination(page, limit);

    const sellerFilter = {
      seller: req.user._id
    };

    if (status !== undefined) {
      if (!SELLER_ORDER_STATUSES.includes(status)) {
        throw createError(
          "Invalid seller order status",
          400
        );
      }

      sellerFilter.status = status;
    }

    const filter = {
      sellerOrders: {
        $elemMatch: sellerFilter
      }
    };

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .sort({
          createdAt: -1,
          _id: -1
        })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Order.countDocuments(filter)
    ]);

    const formattedOrders = orders.map(
      order => formatSellerOrder(
        order,
        req.user._id
      )
    );

    return res.status(200).json({
      success: true,

      orders: formattedOrders,

      pagination: buildPagination(
        totalOrders,
        currentPage,
        pageLimit
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER ORDER BY ID
// ==========================================

const getSellerOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      throw createError("Invalid order ID", 400);
    }

    const order = await Order.findOne({
      _id: id,
      "sellerOrders.seller": req.user._id
    }).lean();

    if (!order) {
      throw createError("Order not found", 404);
    }

    return res.status(200).json({
      success: true,

      order: formatSellerOrder(
        order,
        req.user._id
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// UPDATE SELLER ORDER STATUS
// ==========================================

const updateSellerOrderStatus = async (req, res) => {
  try {
    const { id, sellerOrderId } = req.params;

    const {
      status,
      trackingNumber
    } = req.body;

    if (
      !isValidId(id) ||
      !isValidId(sellerOrderId)
    ) {
      throw createError(
        "Invalid order ID",
        400
      );
    }

    const allowedStatuses = [
      "confirmed",
      "processing",
      "shipped",
      "delivered"
    ];

    if (!allowedStatuses.includes(status)) {
      throw createError(
        "Invalid order status",
        400
      );
    }

    const order = await Order.findOne({
      _id: id,

      sellerOrders: {
        $elemMatch: {
          _id: sellerOrderId,
          seller: req.user._id
        }
      }
    });

    if (!order) {
      throw createError("Order not found", 404);
    }

    const sellerOrder = order.sellerOrders.id(
      sellerOrderId
    );

    if (!sellerOrder) {
      throw createError(
        "Seller order not found",
        404
      );
    }

    // ======================================
    // ONLINE PAYMENT PROTECTION
    // ======================================

    // Prevent fulfillment of unpaid card orders
    if (
      order.paymentMethod === "card" &&
      order.paymentStatus !== "paid"
    ) {
      throw createError(
        "Online payment must be completed first",
        409
      );
    }

    // ======================================
    // VALIDATE STATUS TRANSITIONS
    // ======================================

    const transitions = {
      pending: ["confirmed"],
      confirmed: ["processing"],
      processing: ["shipped"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: []
    };

    const validTransitions =
      transitions[sellerOrder.status] || [];

    if (!validTransitions.includes(status)) {
      throw createError(
        `Cannot change status from ${sellerOrder.status} to ${status}`,
        400
      );
    }

    if (status === "shipped") {
      if (
        typeof trackingNumber !== "string" ||
        !trackingNumber.trim() ||
        trackingNumber.trim().length > 100
      ) {
        throw createError(
          "A valid tracking number is required",
          400
        );
      }

      sellerOrder.trackingNumber =
        trackingNumber.trim();

      sellerOrder.shippedAt = new Date();
    }

    if (status === "delivered") {
      sellerOrder.deliveredAt = new Date();
    }

    sellerOrder.status = status;

    order.status = calculateOrderStatus(
      order.sellerOrders
    );

    await order.save();

    return res.status(200).json({
      success: true,

      message: "Order status updated successfully",

      order: formatSellerOrder(
        order,
        req.user._id
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER ORDER STATISTICS
// ==========================================

const getSellerOrderStats = async (req, res) => {
  try {
    const sellerId = new mongoose.Types.ObjectId(
      req.user._id
    );

    const result = await Order.aggregate([
      {
        $match: {
          "sellerOrders.seller": sellerId
        }
      },
      {
        $unwind: "$sellerOrders"
      },
      {
        $match: {
          "sellerOrders.seller": sellerId
        }
      },
      {
        $group: {
          _id: "$sellerOrders.status",

          count: {
            $sum: 1
          },

          totalAmount: {
            $sum: "$sellerOrders.totalAmount"
          }
        }
      }
    ]);

    const stats = {
      totalOrders: 0,
      deliveredOrderValue: 0,
      currency: "LKR"
    };

    for (const status of SELLER_ORDER_STATUSES) {
      stats[status] = 0;
    }

    for (const item of result) {
      stats[item._id] = item.count;
      stats.totalOrders += item.count;

      if (item._id === "delivered") {
        stats.deliveredOrderValue =
          fromCents(toCents(item.totalAmount));
      }
    }

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET ALL ORDERS - ADMIN
// ==========================================

const getAdminOrders = async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      paymentMethod,
      customer,
      seller,
      search,
      page = "1",
      limit = "20"
    } = req.query;

    const {
      currentPage,
      pageLimit,
      skip
    } = validatePagination(page, limit);

    const filter = {};

    if (status !== undefined) {
      if (!ORDER_STATUSES.includes(status)) {
        throw createError(
          "Invalid order status",
          400
        );
      }

      filter.status = status;
    }

    if (paymentStatus !== undefined) {
      if (!PAYMENT_STATUSES.includes(paymentStatus)) {
        throw createError(
          "Invalid payment status",
          400
        );
      }

      filter.paymentStatus = paymentStatus;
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

    if (customer !== undefined) {
      if (!isValidId(customer)) {
        throw createError(
          "Invalid customer ID",
          400
        );
      }

      filter.customer = customer;
    }

    if (seller !== undefined) {
      if (!isValidId(seller)) {
        throw createError(
          "Invalid seller ID",
          400
        );
      }

      filter["sellerOrders.seller"] = seller;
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

      filter.orderNumber = {
        $regex: escapedSearch,
        $options: "i"
      };
    }

    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .populate(
          "customer",
          "name email phone"
        )
        .populate(
          "sellerOrders.seller",
          "name email"
        )
        .sort({
          createdAt: -1,
          _id: -1
        })
        .skip(skip)
        .limit(pageLimit)
        .lean(),

      Order.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,

      orders,

      pagination: buildPagination(
        totalOrders,
        currentPage,
        pageLimit
      )
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET ORDER BY ID - ADMIN
// ==========================================

const getAdminOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      throw createError("Invalid order ID", 400);
    }

    const order = await Order.findById(id)
      .populate(
        "customer",
        "name email phone profileImage"
      )
      .populate(
        "sellerOrders.seller",
        "name email phone"
      );

    if (!order) {
      throw createError("Order not found", 404);
    }

    return res.status(200).json({
      success: true,
      order
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET ADMIN ORDER STATISTICS
// ==========================================

const getAdminOrderStats = async (req, res) => {
  try {
    const [result] = await Order.aggregate([
      {
        $facet: {
          overview: [
            {
              $group: {
                _id: null,

                totalOrders: {
                  $sum: 1
                },

                grossOrderValue: {
                  $sum: "$totalAmount"
                }
              }
            }
          ],

          orderStatuses: [
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 }
              }
            }
          ],

          paymentStatuses: [
            {
              $group: {
                _id: "$paymentStatus",
                count: { $sum: 1 }
              }
            }
          ],

          paymentMethods: [
            {
              $group: {
                _id: "$paymentMethod",
                count: { $sum: 1 }
              }
            }
          ],

          sellerSummary: [
            {
              $unwind: "$sellerOrders"
            },
            {
              $group: {
                _id: "$sellerOrders.status",

                count: {
                  $sum: 1
                },

                totalAmount: {
                  $sum: "$sellerOrders.totalAmount"
                }
              }
            }
          ]
        }
      }
    ]);

    const overview = result?.overview?.[0] || {};

    const stats = {
      totalOrders: overview.totalOrders || 0,

      grossOrderValue: fromCents(
        toCents(overview.grossOrderValue || 0)
      ),

      deliveredOrderValue: 0,

      cancelledOrderValue: 0,

      activeOrderValue: 0,

      orderStatuses: {},

      paymentStatuses: {},

      paymentMethods: {
        cod: 0,
        card: 0
      },

      sellerOrderStatuses: {},

      currency: "LKR"
    };

    for (const status of ORDER_STATUSES) {
      stats.orderStatuses[status] = 0;
    }

    for (const status of PAYMENT_STATUSES) {
      stats.paymentStatuses[status] = 0;
    }

    for (const status of SELLER_ORDER_STATUSES) {
      stats.sellerOrderStatuses[status] = 0;
    }

    for (const item of result?.orderStatuses || []) {
      stats.orderStatuses[item._id] = item.count;
    }

    for (const item of result?.paymentStatuses || []) {
      stats.paymentStatuses[item._id] = item.count;
    }

    for (const item of result?.paymentMethods || []) {
      stats.paymentMethods[item._id] = item.count;
    }

    let activeValueCents = 0;

    for (const item of result?.sellerSummary || []) {
      stats.sellerOrderStatuses[item._id] =
        item.count;

      const amountCents = toCents(item.totalAmount);

      if (item._id === "delivered") {
        stats.deliveredOrderValue =
          fromCents(amountCents);
      }

      if (item._id === "cancelled") {
        stats.cancelledOrderValue =
          fromCents(amountCents);
      } else {
        activeValueCents += amountCents;
      }
    }

    stats.activeOrderValue =
      fromCents(activeValueCents);

    return res.status(200).json({
      success: true,
      stats
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// CANCEL SELLER ORDER
// CUSTOMER / SELLER / ADMIN
// ==========================================

const cancelSellerOrder = async (req, res) => {
  let session;
  let updatedOrder;

  try {
    const {
      id,
      sellerOrderId
    } = req.params;

    const { reason } = req.body;

    const role = req.user.role;

    if (
      !isValidId(id) ||
      !isValidId(sellerOrderId)
    ) {
      throw createError(
        "Invalid order ID",
        400
      );
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      throw createError(
        "A valid cancellation reason is required",
        400
      );
    }

    if (
      !["customer", "seller", "admin"].includes(role)
    ) {
      throw createError(
        "Access denied",
        403
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const filter = {
        _id: id,

        sellerOrders: {
          $elemMatch: {
            _id: sellerOrderId
          }
        }
      };

      // Validate customer ownership
      if (role === "customer") {
        filter.customer = req.user._id;
      }

      // Validate seller ownership
      if (role === "seller") {
        filter.sellerOrders.$elemMatch.seller =
          req.user._id;
      }

      const order = await Order.findOne(
        filter
      ).session(session);

      if (!order) {
        throw createError(
          "Order not found",
          404
        );
      }

      const sellerOrder = order.sellerOrders.id(
        sellerOrderId
      );

      if (!sellerOrder) {
        throw createError(
          "Seller order not found",
          404
        );
      }

      if (sellerOrder.status === "cancelled") {
        throw createError(
          "Order has already been cancelled",
          409
        );
      }

      const allowedStatuses =
        role === "customer"
          ? ["pending", "confirmed"]
          : ["pending", "confirmed", "processing"];

      if (!allowedStatuses.includes(sellerOrder.status)) {
        throw createError(
          "Order cannot be cancelled at its current status",
          409
        );
      }

      // Online cancellation and refund handling
      // will be implemented in the refund phase
      if (
        order.paymentMethod !== "cod" ||
        order.paymentStatus !== "pending"
      ) {
        throw createError(
          "This order requires payment cancellation or refund review",
          409
        );
      }

      // Create missing COD records for older orders
      await createCODPayments(order, session);

      const payment = await Payment.findOne({
        order: order._id,
        sellerOrder: sellerOrder._id,
        paymentMethod: "cod"
      }).session(session);

      if (!payment) {
        throw createError(
          "Payment record not found",
          409
        );
      }

      if (payment.status !== "pending") {
        throw createError(
          "Payment cannot be cancelled",
          409
        );
      }

      // Cancel payment record
      payment.status = "cancelled";

      await payment.save({ session });

      // Restore product stock
      for (const item of sellerOrder.items) {
        if (
          !Number.isSafeInteger(item.quantity) ||
          item.quantity < 1
        ) {
          throw createError(
            "Invalid stored product quantity",
            409
          );
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: item.product,

            stock: {
              $gte: 0,
              $lte:
                Number.MAX_SAFE_INTEGER -
                item.quantity
            }
          },
          {
            $inc: {
              stock: item.quantity
            }
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw createError(
            "Unable to restore product stock",
            409
          );
        }
      }

      sellerOrder.status = "cancelled";

      sellerOrder.cancelledAt = new Date();

      sellerOrder.cancellationReason =
        reason.trim();

      order.status = calculateOrderStatus(
        order.sellerOrders
      );

      if (order.status === "cancelled") {
        order.cancelledAt = new Date();
      }

      // Synchronize main order payment status
      await syncOrderPaymentStatus(
        order,
        session
      );

      updatedOrder = order;
    });

    return res.status(200).json({
      success: true,

      message: "Order cancelled successfully",

      order:
        role === "seller"
          ? formatSellerOrder(
              updatedOrder,
              req.user._id
            )
          : updatedOrder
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
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {
  createOrder,

  getMyOrders,
  getMyOrderById,
  getMyOrderStats,

  getSellerOrders,
  getSellerOrderById,
  updateSellerOrderStatus,
  getSellerOrderStats,

  getAdminOrders,
  getAdminOrderById,
  getAdminOrderStats,

  cancelSellerOrder
};