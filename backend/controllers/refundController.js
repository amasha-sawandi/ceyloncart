const mongoose = require("mongoose");

const Payment = require("../models/Payment");
const Order = require("../models/Order");

const {
  generateRefundReference,
  validateRefundRequest,
  syncRefundStatus
} = require("../services/refundService");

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
      message: "Refund conflict. Please try again"
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid refund data"
    });
  }

  console.error("Refund error:", error.name);

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

// ==========================================
// SYNCHRONIZE ORDER REFUND STATUS
// ==========================================

const syncOrderRefundStatus = async (
  order,
  session
) => {
  const payments = await Payment.find({
    order: order._id
  }).session(session);

  // Chargebacks require separate review
  if (
    payments.some(
      payment => payment.status === "chargedback"
    )
  ) {
    order.paymentStatus = "failed";

    await order.save({ session });

    return;
  }

  const collectedPayments = payments.filter(
    payment =>
      payment.verified &&
      [
        "paid",
        "partially_refunded",
        "refunded"
      ].includes(payment.status)
  );

  const collectedCents = collectedPayments.reduce(
    (total, payment) =>
      total + Math.round(payment.amount * 100),
    0
  );

  const refundedCents = collectedPayments.reduce(
    (total, payment) =>
      total + Math.round(
        payment.refundedAmount * 100
      ),
    0
  );

  if (
    !Number.isSafeInteger(collectedCents) ||
    !Number.isSafeInteger(refundedCents) ||
    refundedCents > collectedCents
  ) {
    throw createError(
      "Invalid order refund balance",
      409
    );
  }

  const activeSellerOrders =
    order.sellerOrders.filter(
      item => item.status !== "cancelled"
    );

  const hasOutstandingCOD =
    order.paymentMethod === "cod" &&
    activeSellerOrders.some(
      sellerOrder =>
        !collectedPayments.some(
          payment =>
            String(payment.sellerOrder) ===
              String(sellerOrder._id) &&
            Math.round(payment.amount * 100) ===
              Math.round(
                sellerOrder.totalAmount * 100
              )
        )
    );

  if (
    collectedCents > 0 &&
    refundedCents === collectedCents &&
    !hasOutstandingCOD
  ) {
    order.paymentStatus = "refunded";

  } else if (refundedCents > 0) {
    order.paymentStatus = "partially_refunded";

  } else if (hasOutstandingCOD) {
    order.paymentStatus = "pending";

  } else if (collectedCents > 0) {
    order.paymentStatus = "paid";
  }

  await order.save({ session });
};

// ==========================================
// CREATE REFUND REQUEST - ADMIN
// ==========================================

const createRefundRequest = async (req, res) => {
  let session;
  let refundData;

  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const { paymentId } = req.params;

    const {
      sellerOrderId,
      amount,
      reason
    } = req.body || {};

    // Validate IDs
    if (
      !mongoose.isObjectIdOrHexString(paymentId) ||
      !mongoose.isObjectIdOrHexString(sellerOrderId)
    ) {
      throw createError(
        "Invalid payment or seller order ID",
        400
      );
    }

    // Validate amount
    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !Number.isSafeInteger(
        Math.round(amount * 100)
      ) ||
      Math.abs(
        amount * 100 - Math.round(amount * 100)
      ) > 0.000001
    ) {
      throw createError(
        "Invalid refund amount",
        400
      );
    }

    // Validate reason
    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      throw createError(
        "A valid refund reason is required",
        400
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      // Find payment
      const payment = await Payment.findById(
        paymentId
      ).session(session);

      if (!payment) {
        throw createError(
          "Payment not found",
          404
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

      // Validate payment relationship
      if (
        String(order.customer) !==
          String(payment.customer) ||
        order.paymentMethod !==
          payment.paymentMethod
      ) {
        throw createError(
          "Invalid payment relationship",
          409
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

      // Prevent multiple active refund requests
      const existingRefund = payment.refunds.find(
        refund =>
          String(refund.sellerOrder) ===
            String(sellerOrderId) &&
          ["pending", "processing"]
            .includes(refund.status)
      );

      if (existingRefund) {
        throw createError(
          "An active refund request already exists",
          409
        );
      }

      // Validate available refund balance
      validateRefundRequest(
        payment,
        sellerOrder,
        amount
      );

      // Create refund request
      const refundReference =
        generateRefundReference();

      payment.refunds.push({
        refundReference,

        sellerOrder: sellerOrder._id,

        amount: Math.round(amount * 100) / 100,

        reason: reason.trim(),

        status: "pending"
      });

      await payment.save({ session });

      const refund = payment.refunds.find(
        item =>
          item.refundReference === refundReference
      );

      refundData = {
        paymentId: payment._id,
        paymentReference: payment.paymentReference,
        refund: refund.toObject()
      };
    });

    return res.status(201).json({
      success: true,
      message: "Refund request created successfully",
      data: refundData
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
// START MANUAL REFUND PROCESSING - ADMIN
// ==========================================

const processRefund = async (req, res) => {
  let session;
  let refundData;

  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const {
      paymentId,
      refundId
    } = req.params;

    if (
      !mongoose.isObjectIdOrHexString(paymentId) ||
      !mongoose.isObjectIdOrHexString(refundId)
    ) {
      throw createError(
        "Invalid payment or refund ID",
        400
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      const payment = await Payment.findById(
        paymentId
      ).session(session);

      if (!payment) {
        throw createError(
          "Payment not found",
          404
        );
      }

      if (
        !payment.verified ||
        !["paid", "partially_refunded"]
          .includes(payment.status)
      ) {
        throw createError(
          "Payment is not eligible for refund",
          409
        );
      }

      // Card refunds require gateway integration
      if (payment.paymentMethod === "card") {
        throw createError(
          "PayHere refund integration is not enabled",
          501
        );
      }

      const refund = payment.refunds.id(refundId);

      if (!refund) {
        throw createError(
          "Refund request not found",
          404
        );
      }

      if (refund.status !== "pending") {
        throw createError(
          "Refund cannot be processed",
          409
        );
      }

      refund.status = "processing";

      refund.processedBy = req.user._id;

      await payment.save({ session });

      refundData = refund.toObject();
    });

    return res.status(200).json({
      success: true,
      message: "Manual refund processing started",
      refund: refundData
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
// CONFIRM MANUAL REFUND - ADMIN
// ==========================================

const confirmManualRefund = async (req, res) => {
  let session;
  let refundData;

  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const {
      paymentId,
      refundId
    } = req.params;

    const {
      transactionReference
    } = req.body || {};

    if (
      !mongoose.isObjectIdOrHexString(paymentId) ||
      !mongoose.isObjectIdOrHexString(refundId)
    ) {
      throw createError(
        "Invalid payment or refund ID",
        400
      );
    }

    if (
      typeof transactionReference !== "string" ||
      !transactionReference.trim() ||
      transactionReference.trim().length > 100
    ) {
      throw createError(
        "A valid transaction reference is required",
        400
      );
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      const payment = await Payment.findById(
        paymentId
      ).session(session);

      if (!payment) {
        throw createError(
          "Payment not found",
          404
        );
      }

      // Only manual COD refunds can be confirmed here
      if (
        payment.paymentMethod !== "cod" ||
        payment.paymentGateway !== "manual"
      ) {
        throw createError(
          "Online refunds require gateway verification",
          409
        );
      }

      if (
        !payment.verified ||
        !["paid", "partially_refunded"]
          .includes(payment.status)
      ) {
        throw createError(
          "Payment is not eligible for refund",
          409
        );
      }

      const refund = payment.refunds.id(refundId);

      if (!refund) {
        throw createError(
          "Refund request not found",
          404
        );
      }

      if (refund.status !== "processing") {
        throw createError(
          "Refund is not being processed",
          409
        );
      }

      const order = await Order.findById(
        payment.order
      ).session(session);

      if (!order) {
        throw createError(
          "Related order not found",
          404
        );
      }

      if (
        String(order.customer) !==
          String(payment.customer) ||
        order.paymentMethod !== "cod" ||
        String(refund.sellerOrder) !==
          String(payment.sellerOrder) ||
        !order.sellerOrders.id(refund.sellerOrder)
      ) {
        throw createError(
          "Invalid refund relationship",
          409
        );
      }

      // Prevent duplicate references within payment
      const duplicateReference =
        payment.refunds.some(
          item =>
            String(item._id) !== String(refundId) &&
            item.gatewayRefundId ===
              transactionReference.trim()
        );

      if (duplicateReference) {
        throw createError(
          "Transaction reference already exists",
          409
        );
      }

      // Admin confirms that money was returned externally
      refund.status = "completed";

      refund.gatewayRefundId =
        transactionReference.trim();

      refund.processedBy = req.user._id;

      refund.processedAt = new Date();

      // Update payment refund balance
      syncRefundStatus(payment);

      await payment.save({ session });

      // Update main order payment status
      await syncOrderRefundStatus(
        order,
        session
      );

      refundData = {
        refund: refund.toObject(),

        refundedAmount: payment.refundedAmount,

        paymentStatus: payment.status,

        orderPaymentStatus: order.paymentStatus
      };
    });

    return res.status(200).json({
      success: true,
      message: "Manual refund recorded successfully",
      data: refundData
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
// GET REFUNDS FOR A PAYMENT - ADMIN
// ==========================================

const getPaymentRefunds = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      throw createError("Access denied", 403);
    }

    const { paymentId } = req.params;

    if (!mongoose.isObjectIdOrHexString(paymentId)) {
      throw createError(
        "Invalid payment ID",
        400
      );
    }

    const payment = await Payment.findById(
      paymentId
    )
      .select(
        "paymentReference amount currency status refundedAmount refunds"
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

      paymentReference: payment.paymentReference,

      paymentAmount: payment.amount,

      currency: payment.currency,

      paymentStatus: payment.status,

      refundedAmount: payment.refundedAmount,

      totalRefunds: payment.refunds.length,

      refunds: payment.refunds
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {
  createRefundRequest,
  processRefund,
  confirmManualRefund,
  getPaymentRefunds
};