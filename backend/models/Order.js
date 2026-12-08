const mongoose = require("mongoose");

// Order item schema
const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },

  name: {
    type: String,
    required: true
  },

  image: {
    type: String,
    default: ""
  },

  sku: {
    type: String,
    required: true
  },

  quantity: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isSafeInteger
  },

  unitPrice: {
    type: Number,
    required: true,
    min: 0
  },

  totalPrice: {
    type: Number,
    required: true,
    min: 0
  }
});

// Individual seller order schema
const sellerOrderSchema = new mongoose.Schema({
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  items: {
    type: [orderItemSchema],
    required: true,
    validate: {
      validator: items => items.length > 0,
      message: "Seller order must contain products"
    }
  },

  subtotal: {
    type: Number,
    required: true,
    min: 0
  },

  shippingFee: {
    type: Number,
    default: 0,
    min: 0
  },

  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },

  status: {
    type: String,
    enum: [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled"
    ],
    default: "pending"
  },

  trackingNumber: {
    type: String,
    default: ""
  },

  shippedAt: Date,
  deliveredAt: Date,
  cancelledAt: Date,

  cancellationReason: {
    type: String,
    default: ""
  }
});

// Delivery address schema
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    addressLine1: {
      type: String,
      required: true,
      trim: true
    },

    addressLine2: {
      type: String,
      default: "",
      trim: true
    },

    city: {
      type: String,
      required: true,
      trim: true
    },

    district: {
      type: String,
      required: true,
      trim: true
    },

    postalCode: {
      type: String,
      required: true,
      trim: true
    },

    country: {
      type: String,
      default: "Sri Lanka"
    }
  },
  {
    _id: false
  }
);

// Main order schema
const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true
    },

    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    sellerOrders: {
      type: [sellerOrderSchema],
      required: true,
      validate: {
        validator: orders => orders.length > 0,
        message: "Order must contain seller orders"
      }
    },

    shippingAddress: {
      type: shippingAddressSchema,
      required: true
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    shippingFee: {
      type: Number,
      default: 0,
      min: 0
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    currency: {
      type: String,
      default: "LKR",
      enum: ["LKR"]
    },

    paymentMethod: {
      type: String,
      enum: ["cod", "card"],
      default: "cod"
    },

    paymentStatus: {
      type: String,
      enum: [
        "pending",
        "paid",
        "failed",
        "partially_refunded",
        "refunded"
      ],
      default: "pending"
    },

    paymentReference: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: [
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
      ],
      default: "pending"
    },

    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500
    },

    paidAt: Date,
    completedAt: Date,
    cancelledAt: Date
  },
  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

// Database indexes
orderSchema.index({
  customer: 1,
  createdAt: -1
});

orderSchema.index({
  "sellerOrders.seller": 1,
  createdAt: -1
});

orderSchema.index({
  status: 1,
  createdAt: -1
});

orderSchema.index({
  paymentStatus: 1
});

module.exports = mongoose.model(
  "Order",
  orderSchema
);