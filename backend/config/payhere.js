require("dotenv").config();

// ==========================================
// PAYHERE CONFIGURATION
// ==========================================

const getPayHereConfig = () => {
  const config = {
    sandbox: process.env.PAYHERE_SANDBOX === "true",

    merchantId:
      process.env.PAYHERE_MERCHANT_ID?.trim(),

    merchantSecret:
      process.env.PAYHERE_MERCHANT_SECRET?.trim(),

    notifyUrl:
      process.env.PAYHERE_NOTIFY_URL,

    returnUrl:
      process.env.PAYHERE_RETURN_URL,

    cancelUrl:
      process.env.PAYHERE_CANCEL_URL,

    currency: "LKR",

    checkoutUrl:
      "https://sandbox.payhere.lk/pay/checkout"
  };

  // Prevent accidental live payments
  if (!config.sandbox) {
    throw new Error(
      "Only PayHere Sandbox is currently supported"
    );
  }

  // Validate merchant credentials
  if (
    !config.merchantId ||
    !config.merchantSecret
  ) {
    throw new Error(
      "PayHere credentials are missing"
    );
  }

  return config;
};

module.exports = {
  getPayHereConfig
};