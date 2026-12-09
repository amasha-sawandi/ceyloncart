const mongoose = require("mongoose");

// ==========================================
// REVIEW SCHEMA
// ==========================================

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true
    },

    sellerOrder: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // ======================================
    // RATING
    // ======================================

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be a whole number"
      }
    },

    // ======================================
    // REVIEW CONTENT
    // ======================================

    title: {
      type: String,
      trim: true,
      maxlength: 100,
      default: ""
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 1000
    },

    // ======================================
    // PURCHASE VERIFICATION
    // ======================================

    isVerifiedPurchase: {
      type: Boolean,
      default: false
    },

    // ======================================
    // REVIEW MODERATION
    // ======================================

    status: {
      type: String,
      enum: [
        "pending",
        "approved",
        "rejected"
      ],
      default: "pending"
    },

    moderationReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },

    moderatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    moderatedAt: {
      type: Date
    },

    isEdited: {
      type: Boolean,
      default: false
    },

    editedAt: {
      type: Date
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },

  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

// ==========================================
// DATABASE INDEXES
// ==========================================

// Prevent duplicate active product reviews

reviewSchema.index(
  {
    product: 1,
    customer: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      isActive: true
    }
  }
);

// Public product reviews

reviewSchema.index({
  product: 1,
  status: 1,
  isActive: 1,
  createdAt: -1
});

// Customer review history

reviewSchema.index({
  customer: 1,
  createdAt: -1
});

// Seller product reviews

reviewSchema.index({
  seller: 1,
  createdAt: -1
});

// Admin review moderation

reviewSchema.index({
  status: 1,
  createdAt: -1
});

// ==========================================
// EXPORT REVIEW MODEL
// ==========================================

module.exports = mongoose.model(
  "Review",
  reviewSchema
);