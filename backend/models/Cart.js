const mongoose = require("mongoose");

// Individual cart item schema
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    quantity: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number"
      }
    }
  },
  {
    _id: false
  }
);

// Shopping cart schema
const cartSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    items: {
      type: [cartItemSchema],
      default: [],
      validate: {
        validator: function (items) {
          const productIds = items.map(
            item => item.product.toString()
          );

          return new Set(productIds).size === productIds.length;
        },
        message: "Duplicate products are not allowed in the cart"
      }
    }
  },
  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

module.exports = mongoose.model("Cart", cartSchema);