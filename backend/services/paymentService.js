const crypto = require("crypto");
const Payment = require("../models/Payment");

// Generate unique payment reference
const generatePaymentReference = () => {
  return `PAY-${crypto
    .randomBytes(12)
    .toString("hex")
    .toUpperCase()}`;
};

// Create COD payment records
const createCODPayments = async (order, session) => {
  if (order.paymentMethod !== "cod") {
    return [];
  }

  const payments = [];

  for (const sellerOrder of order.sellerOrders) {
    if (sellerOrder.status === "cancelled") {
      continue;
    }

    const existingPayment = await Payment.findOne({
      order: order._id,
      sellerOrder: sellerOrder._id,
      paymentMethod: "cod"
    }).session(session);

    if (existingPayment) {
      payments.push(existingPayment);
      continue;
    }

    const payment = new Payment({
      paymentReference: generatePaymentReference(),
      order: order._id,
      sellerOrder: sellerOrder._id,
      customer: order.customer,
      paymentMethod: "cod",
      paymentGateway: "manual",
      amount: sellerOrder.totalAmount,
      currency: "LKR",
      status: "pending",
      verified: false
    });

    await payment.save({ session });

    payments.push(payment);
  }

  return payments;
};

// Synchronize main order payment status
const syncOrderPaymentStatus = async (order, session) => {
  const activeSellerOrders = order.sellerOrders.filter(
    item => item.status !== "cancelled"
  );

  const payments = await Payment.find({
    order: order._id,
    paymentMethod: "cod"
  }).session(session);

  const allPaid =
    activeSellerOrders.length > 0 &&
    activeSellerOrders.every(sellerOrder =>
      payments.some(payment =>
        payment.sellerOrder.equals(sellerOrder._id) &&
        payment.status === "paid" &&
        payment.verified === true &&
        Math.round(payment.amount * 100) ===
          Math.round(sellerOrder.totalAmount * 100)
      )
    );

  order.paymentStatus = allPaid ? "paid" : "pending";

  if (allPaid) {
    order.paidAt = order.paidAt || new Date();
  }

  await order.save({ session });
};

module.exports = {
  generatePaymentReference,
  createCODPayments,
  syncOrderPaymentStatus
};