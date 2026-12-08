
const express = require("express");

const {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getMyProducts,
  getAdminProducts,
  updateProductStatus,
} = require("../controllers/productController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

// ==========================================
// Public Routes
// ==========================================

router.get("/", getProducts);

// ==========================================
// Seller Routes
// ==========================================

router.get(
  "/my-products",
  protect,
  authorize("seller"),
  getMyProducts
);

router.post(
  "/",
  protect,
  authorize("seller"),
  createProduct
);

// ==========================================
// Admin Routes
// ==========================================

router.get(
  "/admin/all",
  protect,
  authorize("admin"),
  getAdminProducts
);

router.patch(
  "/:id/status",
  protect,
  authorize("admin"),
  updateProductStatus
);

// ==========================================
// Product ID Routes
// ==========================================

router.get("/:id", getProductById);

router.put(
  "/:id",
  protect,
  authorize("seller"),
  updateProduct
);

router.delete(
  "/:id",
  protect,
  authorize("seller"),
  deleteProduct
);

module.exports = router;
