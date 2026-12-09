const crypto = require("crypto");

const {
  getPayHereConfig
} = require("../config/payhere");

// ==========================================
// MD5 HASH
// ==========================================

const md5Upper = (value) => {
  return crypto
    .createHash("md5")
    .update(String(value), "utf8")
    .digest("hex")
    .toUpperCase();
};

// ==========================================
// FORMAT PAYMENT AMOUNT
// ==========================================

const formatAmount = (amount) => {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    throw new Error("Invalid payment amount");
  }

  const cents = Math.round(amount * 100);

  if (
    !Number.isSafeInteger(cents) ||
    cents <= 0
  ) {
    throw new Error("Invalid payment amount");
  }

  return (cents / 100).toFixed(2);
};

// ==========================================
// GENERATE CHECKOUT HASH
// ==========================================

const generatePaymentHash = (
  orderId,
  amount,
  currency = "LKR"
) => {
  const config = getPayHereConfig();

  if (
    typeof orderId !== "string" ||
    !orderId.trim()
  ) {
    throw new Error("Invalid payment reference");
  }

  if (currency !== "LKR") {
    throw new Error("Unsupported currency");
  }

  const formattedAmount = formatAmount(amount);

  const hashedSecret = md5Upper(
    config.merchantSecret
  );

  const hash = md5Upper(
    config.merchantId +
    orderId +
    formattedAmount +
    currency +
    hashedSecret
  );

  return hash;
};
// ==========================================
// VERIFY PAYHERE NOTIFICATION SIGNATURE
// ==========================================

const verifyPaymentSignature = (data) => {
  const config = getPayHereConfig();

  const {
    merchant_id,
    order_id,
    payhere_amount,
    payhere_currency,
    status_code,
    md5sig
  } = data;

  const requiredFields = [
    merchant_id,
    order_id,
    payhere_amount,
    payhere_currency,
    status_code,
    md5sig
  ];

  if (
    requiredFields.some(
      value =>
        typeof value !== "string" ||
        !value.trim()
    )
  ) {
    return false;
  }

  if (merchant_id !== config.merchantId) {
    return false;
  }

  if (payhere_currency !== config.currency) {
    return false;
  }

  if (
    !["2", "0", "-1", "-2", "-3"]
      .includes(status_code)
  ) {
    return false;
  }

  if (!/^[A-Fa-f0-9]{32}$/.test(md5sig)) {
    return false;
  }

  const hashedSecret = md5Upper(
    config.merchantSecret
  );

  const localSignature = md5Upper(
    merchant_id +
    order_id +
    payhere_amount +
    payhere_currency +
    status_code +
    hashedSecret
  );

  return crypto.timingSafeEqual(
    Buffer.from(localSignature, "hex"),
    Buffer.from(md5sig, "hex")
  );
};
module.exports = {
  md5Upper,
  formatAmount,
  generatePaymentHash,
  verifyPaymentSignature
};