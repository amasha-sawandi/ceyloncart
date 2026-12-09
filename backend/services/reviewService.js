const mongoose = require("mongoose");

const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Payment = require("../models/Payment");

// ==========================================
// ERROR HELPER
// ==========================================

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// ==========================================
// VERIFY CUSTOMER PURCHASE
// ==========================================

const verifyCustomerPurchase = async ({
  customerId,
  productId,
  orderId,
  session = null
}) => {

  if (
    !mongoose.isValidObjectId(customerId) ||
    !mongoose.isValidObjectId(productId) ||
    !mongoose.isValidObjectId(orderId)
  ) {
    throw createError("Invalid purchase details", 400);
  }

  const order = await Order.findOne({
    _id: orderId,
    customer: customerId
  }).session(session);

  if (!order) {
    throw createError("Order not found", 404);
  }

  const sellerOrder = order.sellerOrders.find(
    (sellerOrder) =>
      sellerOrder.status === "delivered" &&
      sellerOrder.items.some(
        (item) =>
          item.product.toString() === productId.toString()
      )
  );

  if (!sellerOrder) {
    throw createError(
      "You can only review delivered products",
      403
    );
  }

  // ========================================
  // VERIFY PAYMENT
  // ========================================

  const paymentFilter = {
    order: order._id,
    customer: customerId,
    paymentMethod: order.paymentMethod,
    verified: true,
    status: {
      $in: ["paid", "partially_refunded"]
    }
  };

  if (order.paymentMethod === "cod") {
    paymentFilter.sellerOrder = sellerOrder._id;
  }

  const payment = await Payment.findOne(
    paymentFilter
  ).session(session);

  if (!payment) {
    throw createError(
      "A verified payment is required to review this product",
      403
    );
  }

  // ========================================
  // RETURN VERIFIED PURCHASE DETAILS
  // ========================================

  return {
    order: order._id,
    sellerOrder: sellerOrder._id,
    seller: sellerOrder.seller,
    isVerifiedPurchase: true
  };
};

// ==========================================
// CHECK DUPLICATE REVIEW
// ==========================================

const checkDuplicateReview = async ({
  customerId,
  productId,
  session = null
}) => {

  const existingReview = await Review.findOne({
    customer: customerId,
    product: productId,
    isActive: true
  }).session(session);

  if (existingReview) {
    throw createError(
      "You have already reviewed this product",
      409
    );
  }

  return false;
};

// ==========================================
// CALCULATE PRODUCT RATING
// ==========================================

const calculateProductRating = async (
  productId,
  session = null
) => {

  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID", 400);
  }

  const productObjectId =
    new mongoose.Types.ObjectId(productId);

  const result = await Review.aggregate([
    {
      $match: {
        product: productObjectId,
        status: "approved",
        isActive: true,
        isVerifiedPurchase: true
      }
    },
    {
      $group: {
        _id: "$product",
        averageRating: {
          $avg: "$rating"
        },
        totalReviews: {
          $sum: 1
        }
      }
    }
  ]).session(session);

  const rating = result.length > 0
    ? Number(result[0].averageRating.toFixed(1))
    : 0;

  const numReviews = result.length > 0
    ? result[0].totalReviews
    : 0;

  const product = await Product.findByIdAndUpdate(
    productId,
    {
      $set: {
        rating,
        numReviews
      }
    },
    {
      new: true,
      runValidators: true,
      session
    }
  );

  if (!product) {
    throw createError("Product not found", 404);
  }

  return {
    productId: product._id,
    rating,
    numReviews
  };
};

// ==========================================
// GET RATING DISTRIBUTION
// ==========================================

const getRatingDistribution = async (
  productId,
  session = null
) => {

  if (!mongoose.isValidObjectId(productId)) {
    throw createError("Invalid product ID", 400);
  }

  const productObjectId =
    new mongoose.Types.ObjectId(productId);

  const result = await Review.aggregate([
    {
      $match: {
        product: productObjectId,
        status: "approved",
        isActive: true,
        isVerifiedPurchase: true
      }
    },
    {
      $group: {
        _id: "$rating",
        count: {
          $sum: 1
        }
      }
    }
  ]).session(session);

  const distribution = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0
  };

  result.forEach((item) => {
    distribution[item._id] = item.count;
  });

  const totalReviews = Object.values(
    distribution
  ).reduce(
    (total, count) => total + count,
    0
  );

  return {
    totalReviews,
    distribution
  };
};

// ==========================================
// VALIDATE REVIEW INPUT
// ==========================================

const validateReviewInput = ({
  rating,
  title = "",
  comment
}) => {

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    throw createError(
      "Rating must be an integer between 1 and 5",
      400
    );
  }

  if (
    typeof title !== "string" ||
    title.trim().length > 100
  ) {
    throw createError(
      "Review title cannot exceed 100 characters",
      400
    );
  }

  if (
    typeof comment !== "string" ||
    comment.trim().length < 3 ||
    comment.trim().length > 1000
  ) {
    throw createError(
      "Review comment must contain 3 to 1000 characters",
      400
    );
  }

  return {
    rating,
    title: title.trim(),
    comment: comment.trim()
  };
};

// ==========================================
// EXPORT SERVICES
// ==========================================

module.exports = {
  verifyCustomerPurchase,
  checkDuplicateReview,
  calculateProductRating,
  getRatingDistribution,
  validateReviewInput
};