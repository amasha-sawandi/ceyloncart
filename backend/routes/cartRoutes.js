const express = require("express");

const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart
} = require("../controllers/cartController");

const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");

const router = express.Router();

// All cart routes require customer authentication
router.use(protect, authorize("customer"));

// Get shopping cart
router.get("/", getCart);

// Add product to cart
router.post("/", addToCart);

// Update product quantity
router.put("/:productId", updateCartItem);

// Clear shopping cart
router.delete("/", clearCart);

// Remove product from cart
router.delete("/:productId", removeCartItem);

module.exports = router;