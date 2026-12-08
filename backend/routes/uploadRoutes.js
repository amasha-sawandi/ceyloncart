const express = require("express");

const {
  uploadImages
} = require("../controllers/uploadController");

const {
  protect
} = require("../middleware/authMiddleware");

const {
  authorize
} = require("../middleware/roleMiddleware");

const {
  uploadProductImages
} = require("../middleware/uploadMiddleware");

const router = express.Router();

// Upload product images - Seller only
router.post(
  "/products",
  protect,
  authorize("seller"),
  uploadProductImages,
  uploadImages
);

module.exports = router;