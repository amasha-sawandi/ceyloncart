const mongoose = require("mongoose");

// ==========================================
// REFUND SCHEMA
// ==========================================

const refundSchema = new mongoose.Schema(
  {
    refundReference: {
      type: String,
      required: true,
      trim: true
    },

    sellerOrder: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    reason: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },

    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "completed",
        "failed"
      ],
      default: "pending"
    },

    gatewayRefundId: {
      type: String,
      default: "",
      trim: true
    },

    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    processedAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// ==========================================
// PAYMENT SCHEMA
// ==========================================

const paymentSchema = new mongoose.Schema(
  {
    paymentReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },

    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true
    },

    sellerOrder: {
      type: mongoose.Schema.Types.ObjectId,
      required: function () {
        return this.paymentMethod === "cod";
      }
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // ======================================
    // PAYMENT METHOD
    // ======================================

    paymentMethod: {
      type: String,
      enum: [
        "cod",
        "card"
      ],
      required: true
    },

    paymentGateway: {
      type: String,
      enum: [
        "manual",
        "payhere"
      ],
      required: true
    },

    // ======================================
    // PAYMENT AMOUNT
    // ======================================

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    currency: {
      type: String,
      enum: ["LKR"],
      default: "LKR"
    },

    // ======================================
    // PAYMENT STATUS
    // ======================================

    status: {
      type: String,
      enum: [
        "pending",
        "processing",
        "paid",
        "failed",
        "cancelled",
        "partially_refunded",
        "refunded",
        "chargedback"
      ],
      default: "pending"
    },

    // ======================================
    // PAYMENT GATEWAY INFORMATION
    // ======================================

    gatewayPaymentId: {
      type: String,
      trim: true
    },

    gatewayStatusCode: {
      type: String,
      default: ""
    },

    failureReason: {
      type: String,
      default: "",
      maxlength: 500
    },

    // ======================================
    // PAYMENT VERIFICATION
    // ======================================

    verified: {
      type: Boolean,
      default: false
    },

    verifiedAt: {
      type: Date
    },

    paidAt: {
      type: Date
    },

    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    // ======================================
    // REFUND INFORMATION
    // ======================================

    refundedAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    refunds: {
      type: [refundSchema],
      default: []
    },

    // ======================================
    // PAYMENT EXPIRATION
    // ======================================

    expiresAt: {
      type: Date
    }
  },

  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

// ==========================================
// PAYMENT VALIDATION
// ==========================================

paymentSchema.pre("validate", function () {

  // COD payments must use manual collection
  if (
    this.paymentMethod === "cod" &&
    this.paymentGateway !== "manual"
  ) {
    this.invalidate(
      "paymentGateway",
      "COD requires manual payment collection"
    );
  }

  // Card payments must use PayHere
  if (
    this.paymentMethod === "card" &&
    this.paymentGateway !== "payhere"
  ) {
    this.invalidate(
      "paymentGateway",
      "Card payments require a payment gateway"
    );
  }

  // Prevent excessive refund amounts
  if (
    Math.round(this.refundedAmount * 100) >
    Math.round(this.amount * 100)
  ) {
    this.invalidate(
      "refundedAmount",
      "Refund amount cannot exceed payment amount"
    );
  }

  // Paid payments must be verified
  if (
    this.status === "paid" &&
    (!this.verified || !this.paidAt)
  ) {
    this.invalidate(
      "status",
      "Paid payments require verification"
    );
  }
});

// ==========================================
// DATABASE INDEXES
// ==========================================

// Order payment history
paymentSchema.index({
  order: 1,
  createdAt: -1
});

// Customer payment history
paymentSchema.index({
  customer: 1,
  createdAt: -1
});

// Payment status filtering
paymentSchema.index({
  status: 1,
  createdAt: -1
});

// Prevent duplicate gateway payments
paymentSchema.index(
  {
    paymentGateway: 1,
    gatewayPaymentId: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      gatewayPaymentId: {
        $type: "string",
        $gt: ""
      }
    }
  }
);

// One COD payment per seller order
paymentSchema.index(
  {
    order: 1,
    sellerOrder: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      paymentMethod: "cod"
    }
  }
);

// One card payment per order
paymentSchema.index(
  {
    order: 1,
    paymentMethod: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      paymentMethod: "card"
    }
  }
);

// ==========================================
// EXPORT PAYMENT MODEL
// ==========================================

module.exports = mongoose.model(
  "Payment",
  paymentSchema
);