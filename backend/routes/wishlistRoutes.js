const express = require("express");

const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
  moveToCart
} = require("../controllers/wishlistController");

const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");

const router = express.Router();

// Customer authentication and authorization
router.use(protect, authorize("customer"));

// Get wishlist
router.get("/", getWishlist);

// Add product to wishlist
router.post("/", addToWishlist);

// Move product from wishlist to cart
router.post("/:productId/move-to-cart", moveToCart);

// Clear entire wishlist
router.delete("/", clearWishlist);

// Remove product from wishlist
router.delete("/:productId", removeFromWishlist);

module.exports = router;