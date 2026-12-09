const crypto = require("crypto");

// ==========================================
// GENERATE REFUND REFERENCE
// ==========================================

const generateRefundReference = () => {
  return `REF-${crypto
    .randomBytes(12)
    .toString("hex")
    .toUpperCase()}`;
};

// ==========================================
// CREATE SERVICE ERROR
// ==========================================

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ==========================================
// CONVERT AMOUNT TO CENTS
// ==========================================

const toCents = (amount) => {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    throw createError(
      "Invalid refund amount",
      400
    );
  }

  const cents = Math.round(amount * 100);

  if (!Number.isSafeInteger(cents)) {
    throw createError(
      "Invalid refund amount",
      400
    );
  }

  return cents;
};

// ==========================================
// CALCULATE AVAILABLE REFUND AMOUNT
// ==========================================

const calculateAvailableRefund = (payment) => {
  const paymentCents = toCents(payment.amount);

  const reservedCents = payment.refunds
    .filter(refund =>
      [
        "pending",
        "processing",
        "completed"
      ].includes(refund.status)
    )
    .reduce(
      (total, refund) =>
        total + toCents(refund.amount),
      0
    );

  if (
    !Number.isSafeInteger(reservedCents) ||
    reservedCents > paymentCents
  ) {
    throw createError(
      "Invalid refund balance",
      409
    );
  }

  return (paymentCents - reservedCents) / 100;
};

// ==========================================
// VALIDATE REFUND REQUEST
// ==========================================

const validateRefundRequest = (
  payment,
  sellerOrder,
  amount
) => {
  if (
    !payment.verified ||
    !["paid", "partially_refunded"]
      .includes(payment.status)
  ) {
    throw createError(
      "Payment is not eligible for a refund",
      409
    );
  }

  if (
    payment.paymentMethod === "cod" &&
    String(payment.sellerOrder) !==
      String(sellerOrder._id)
  ) {
    throw createError(
      "Invalid seller order relationship",
      400
    );
  }

  const requestedCents = toCents(amount);

  if (requestedCents <= 0) {
    throw createError(
      "Refund amount must be greater than zero",
      400
    );
  }

  const availableCents = toCents(
    calculateAvailableRefund(payment)
  );

  if (requestedCents > availableCents) {
    throw createError(
      "Refund exceeds available payment balance",
      400
    );
  }

  const sellerRefundCents = payment.refunds
    .filter(refund =>
      String(refund.sellerOrder) ===
        String(sellerOrder._id) &&
      [
        "pending",
        "processing",
        "completed"
      ].includes(refund.status)
    )
    .reduce(
      (total, refund) =>
        total + toCents(refund.amount),
      0
    );

  const sellerTotalCents = toCents(
    sellerOrder.totalAmount
  );

  if (
    !Number.isSafeInteger(
      sellerRefundCents + requestedCents
    ) ||
    sellerRefundCents + requestedCents >
      sellerTotalCents
  ) {
    throw createError(
      "Refund exceeds seller order amount",
      400
    );
  }

  return true;
};

// ==========================================
// SYNCHRONIZE PAYMENT REFUND STATUS
// ==========================================

const syncRefundStatus = (payment) => {
  if (payment.status === "chargedback") {
    throw createError(
      "Chargeback requires manual review",
      409
    );
  }

  const refundedCents = payment.refunds
    .filter(
      refund => refund.status === "completed"
    )
    .reduce(
      (total, refund) =>
        total + toCents(refund.amount),
      0
    );

  const paymentCents = toCents(payment.amount);

  if (
    !Number.isSafeInteger(refundedCents) ||
    refundedCents > paymentCents
  ) {
    throw createError(
      "Refund amount exceeds payment amount",
      409
    );
  }

  payment.refundedAmount = refundedCents / 100;

  if (refundedCents === paymentCents) {
    payment.status = "refunded";
  } else if (refundedCents > 0) {
    payment.status = "partially_refunded";
  } else if (
    payment.verified &&
    payment.paidAt
  ) {
    payment.status = "paid";
  }

  return payment;
};

// ==========================================
// EXPORT SERVICE FUNCTIONS
// ==========================================

module.exports = {
  generateRefundReference,
  calculateAvailableRefund,
  validateRefundRequest,
  syncRefundStatus
};