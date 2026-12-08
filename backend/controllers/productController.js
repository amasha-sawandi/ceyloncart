const mongoose = require("mongoose");
const crypto = require("crypto");
const Product = require("../models/Product");
const Category = require("../models/Category");

// ==========================================
// Helper Functions
// ==========================================

const generateSlug = (name) => {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `${base || "product"}-${crypto.randomUUID()}`;
};

const generateSKU = () => {
  return `CC-${crypto.randomUUID().toUpperCase()}`;
};

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const isValidId = (id) => {
  return typeof id === "string" &&
    mongoose.isObjectIdOrHexString(id);
};

const handleError = (res, error, message) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate product data"
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  console.error(message, error.message);

  return res.status(500).json({
    success: false,
    message
  });
};

// ==========================================
// Create Product
// POST /api/products
// Access: Seller
// ==========================================

const createProduct = async (req, res) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can create products"
      });
    }

    const {
      name,
      description,
      price,
      discountPrice,
      stock,
      category,
      brand,
      images,
      tags
    } = req.body || {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 200 ||
      typeof description !== "string" ||
      !description.trim() ||
      price === undefined ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid name, description, price and category are required"
      });
    }

    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be greater than zero"
      });
    }

    if (
      discountPrice !== undefined &&
      discountPrice !== null &&
      (
        typeof discountPrice !== "number" ||
        !Number.isFinite(discountPrice) ||
        discountPrice < 0 ||
        discountPrice >= price
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount price must be less than the original price"
      });
    }

    if (
      stock !== undefined &&
      (!Number.isInteger(stock) || stock < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a non-negative integer"
      });
    }

    if (
      brand !== undefined &&
      typeof brand !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Brand must be a string"
      });
    }

    if (
      images !== undefined &&
      (
        !Array.isArray(images) ||
        images.some(image => typeof image !== "string")
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Images must be an array of strings"
      });
    }

    if (
      tags !== undefined &&
      (
        !Array.isArray(tags) ||
        tags.some(tag => typeof tag !== "string")
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Tags must be an array of strings"
      });
    }

    if (!isValidId(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    const existingCategory = await Category.findOne({
      _id: category,
      isActive: true
    });

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: "Category not found or inactive"
      });
    }

    const product = await Product.create({
      name: name.trim(),
      slug: generateSlug(name),
      description: description.trim(),
      price,
      discountPrice: discountPrice ?? null,
      stock: stock ?? 0,
      sku: generateSKU(),
      category,
      seller: req.user._id,
      brand: brand || "",
      images: images || [],
      tags: tags || [],
      status: "pending",
      isActive: true,
      isFeatured: false
    });

    return res.status(201).json({
      success: true,
      message: "Product created successfully. Pending admin approval.",
      product
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Server error while creating product"
    );
  }
};

// ==========================================
// Get All Public Products
// Search, Filtering and Sorting
// GET /api/products
// Access: Public
// ==========================================

const getProducts = async (req, res) => {
  try {
    const {
  search,
  category,
  brand,
  minPrice,
  maxPrice,
  inStock,
  sort,
  page = "1",
  limit = "20"
} = req.query;
// Validate pagination parameters
const currentPage = Number(page);
const pageSize = Number(limit);

if (
  typeof page !== "string" ||
  typeof limit !== "string" ||
  !/^\d+$/.test(page) ||
  !/^\d+$/.test(limit) ||
  !Number.isSafeInteger(currentPage) ||
  currentPage < 1 ||
  currentPage > 100000 ||
  !Number.isSafeInteger(pageSize) ||
  pageSize < 1 ||
  pageSize > 100
) {
  return res.status(400).json({
    success: false,
    message: "Invalid pagination parameters"
  });
}

const skip = (currentPage - 1) * pageSize;

    const filter = {
      status: "approved",
      isActive: true
    };

    // Validate query parameters
    const parameters = [
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      inStock,
      sort
    ];

    if (
      parameters.some(
        value =>
          value !== undefined &&
          typeof value !== "string"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters"
      });
    }

    // Search products
    if (search && search.trim()) {
      if (search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Search keyword is too long"
        });
      }

      const keyword = escapeRegex(search.trim());

      filter.$or = [
        {
          name: {
            $regex: keyword,
            $options: "i"
          }
        },
        {
          description: {
            $regex: keyword,
            $options: "i"
          }
        },
        {
          brand: {
            $regex: keyword,
            $options: "i"
          }
        },
        {
          tags: {
            $regex: keyword,
            $options: "i"
          }
        }
      ];
    }

    // Filter by category
    if (category !== undefined && !isValidId(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category ID"
      });
    }

    // Filter by brand
    if (brand && brand.trim()) {
      if (brand.length > 100) {
        return res.status(400).json({
          success: false,
          message: "Brand name is too long"
        });
      }

      filter.brand = {
        $regex: `^${escapeRegex(brand.trim())}$`,
        $options: "i"
      };
    }

    // Validate price range
    const minimum =
      minPrice !== undefined
        ? Number(minPrice)
        : null;

    const maximum =
      maxPrice !== undefined
        ? Number(maxPrice)
        : null;

    if (
      (
        minimum !== null &&
        (
          !minPrice.trim() ||
          !Number.isFinite(minimum) ||
          minimum < 0
        )
      ) ||
      (
        maximum !== null &&
        (
          !maxPrice.trim() ||
          !Number.isFinite(maximum) ||
          maximum < 0
        )
      ) ||
      (
        minimum !== null &&
        maximum !== null &&
        minimum > maximum
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price range"
      });
    }

    // Calculate effective selling price
    const priceConditions = [];

    const sellingPrice = {
      $ifNull: ["$discountPrice", "$price"]
    };

    if (minimum !== null) {
      priceConditions.push({
        $gte: [sellingPrice, minimum]
      });
    }

    if (maximum !== null) {
      priceConditions.push({
        $lte: [sellingPrice, maximum]
      });
    }

    if (priceConditions.length > 0) {
      filter.$expr = {
        $and: priceConditions
      };
    }

    // Filter by stock availability
    if (
      inStock !== undefined &&
      !["true", "false"].includes(inStock)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid inStock value"
      });
    }

    if (inStock === "true") {
      filter.stock = { $gt: 0 };
    }

    // Sorting options
    const sortOptions = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { sellingPrice: 1 },
      price_desc: { sellingPrice: -1 },
      rating: { rating: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 }
    };

    if (
      sort !== undefined &&
      !Object.prototype.hasOwnProperty.call(
        sortOptions,
        sort
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sorting option"
      });
    }

    // Retrieve active categories
    const activeCategories = await Category.find({
      isActive: true
    }).distinct("_id");

    if (category) {
      filter.category = {
        $eq: new mongoose.Types.ObjectId(category),
        $in: activeCategories
      };
    } else {
      filter.category = {
        $in: activeCategories
      };
    }

    // Retrieve matching products with pagination
const [result] = await Product.aggregate([
  { $match: filter },
  {
    $facet: {
      metadata: [
        { $count: "total" }
      ],
      products: [
        {
          $addFields: {
            sellingPrice: {
              $ifNull: ["$discountPrice", "$price"]
            }
          }
        },
        {
          $sort: {
            ...(sortOptions[sort] || sortOptions.newest),
            _id: 1
          }
        },
        { $skip: skip },
        { $limit: pageSize }
      ]
    }
  }
]);

const products = result?.products || [];
const totalProducts = result?.metadata?.[0]?.total || 0;
const totalPages = Math.ceil(totalProducts / pageSize);

// Populate category and seller details
await Product.populate(products, [
  {
    path: "category",
    select: "name slug"
  },
  {
    path: "seller",
    select: "name"
  }
]);

return res.status(200).json({
  success: true,
  count: products.length,

  pagination: {
    currentPage,
    limit: pageSize,
    totalProducts,
    totalPages,
    hasNextPage: currentPage < totalPages,
    hasPreviousPage: currentPage > 1 && totalPages > 0
  },

  products
});

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve products"
    );
  }
};

// ==========================================
// Get Single Product
// GET /api/products/:id
// Access: Public
// ==========================================

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await Product.findOne({
      _id: id,
      status: "approved",
      isActive: true
    })
      .populate("category", "name slug isActive")
      .populate("seller", "name");

    if (
      !product ||
      !product.category ||
      !product.category.isActive
    ) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const result = product.toObject();

    result.sellingPrice =
      result.discountPrice ?? result.price;

    return res.status(200).json({
      success: true,
      product: result
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve product"
    );
  }
};

// ==========================================
// Update Product
// PUT /api/products/:id
// Access: Seller - Product Owner
// ==========================================

const updateProduct = async (req, res) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can update products"
      });
    }

    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await Product.findOne({
      _id: id,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // Verify product ownership
    if (
      product.seller.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this product"
      });
    }

    const {
      name,
      description,
      price,
      discountPrice,
      stock,
      category,
      brand,
      images,
      tags
    } = req.body || {};

    // Validate name
    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 200
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product name"
        });
      }

      product.name = name.trim();
    }

    // Validate description
    if (description !== undefined) {
      if (
        typeof description !== "string" ||
        !description.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product description"
        });
      }

      product.description = description.trim();
    }

    // Validate price
    const newPrice =
      price !== undefined
        ? price
        : product.price;

    const newDiscountPrice =
      discountPrice !== undefined
        ? discountPrice
        : product.discountPrice;

    if (
      typeof newPrice !== "number" ||
      !Number.isFinite(newPrice) ||
      newPrice <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be greater than zero"
      });
    }

    // Validate discount price
    if (
      newDiscountPrice !== null &&
      newDiscountPrice !== undefined &&
      (
        typeof newDiscountPrice !== "number" ||
        !Number.isFinite(newDiscountPrice) ||
        newDiscountPrice < 0 ||
        newDiscountPrice >= newPrice
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Discount price must be less than the original price"
      });
    }

    product.price = newPrice;
    product.discountPrice = newDiscountPrice ?? null;

    // Validate stock
    if (stock !== undefined) {
      if (!Number.isInteger(stock) || stock < 0) {
        return res.status(400).json({
          success: false,
          message: "Stock must be a non-negative integer"
        });
      }

      product.stock = stock;
    }

    // Validate category
    if (category !== undefined) {
      if (!isValidId(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category ID"
        });
      }

      const existingCategory = await Category.findOne({
        _id: category,
        isActive: true
      });

      if (!existingCategory) {
        return res.status(404).json({
          success: false,
          message: "Category not found or inactive"
        });
      }

      product.category = category;
    }

    // Validate brand
    if (brand !== undefined) {
      if (typeof brand !== "string") {
        return res.status(400).json({
          success: false,
          message: "Brand must be a string"
        });
      }

      product.brand = brand.trim();
    }

    // Validate images
    if (images !== undefined) {
      if (
        !Array.isArray(images) ||
        images.some(image => typeof image !== "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Images must be an array of strings"
        });
      }

      product.images = images;
    }

    // Validate tags
    if (tags !== undefined) {
      if (
        !Array.isArray(tags) ||
        tags.some(tag => typeof tag !== "string")
      ) {
        return res.status(400).json({
          success: false,
          message: "Tags must be an array of strings"
        });
      }

      product.tags = tags;
    }

    // Product modifications require admin reapproval
    if (product.isModified()) {
      product.status = "pending";
      product.isFeatured = false;

      await product.save();
    }

    return res.status(200).json({
      success: true,
      message: "Product update request processed successfully",
      product
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Server error while updating product"
    );
  }
};

// ==========================================
// Soft Delete Product
// DELETE /api/products/:id
// Access: Seller - Product Owner
// ==========================================

const deleteProduct = async (req, res) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can delete products"
      });
    }

    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await Product.findOne({
      _id: id,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    if (
      product.seller.toString() !==
      req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this product"
      });
    }

    product.isActive = false;
    product.isFeatured = false;

    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully"
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Server error while deleting product"
    );
  }
};

// ==========================================
// Get Seller Products
// GET /api/products/my-products
// Access: Seller
// ==========================================

const getMyProducts = async (req, res) => {
  try {
    if (req.user?.role !== "seller") {
      return res.status(403).json({
        success: false,
        message: "Only sellers can access this resource"
      });
    }

    const products = await Product.find({
      seller: req.user._id,
      isActive: true
    })
      .populate("category", "name slug")
      .sort({ createdAt: -1 });

    const statistics = {
      total: products.length,

      approved: products.filter(
        product => product.status === "approved"
      ).length,

      pending: products.filter(
        product => product.status === "pending"
      ).length,

      rejected: products.filter(
        product => product.status === "rejected"
      ).length
    };

    return res.status(200).json({
      success: true,
      statistics,
      count: products.length,
      products
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve seller products"
    );
  }
};

// ==========================================
// Get All Products for Admin
// GET /api/products/admin/all
// Access: Admin
// ==========================================

const getAdminProducts = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can access this resource"
      });
    }

    const products = await Product.find({
      isActive: true
    })
      .populate("category", "name slug")
      .populate("seller", "name email")
      .sort({ createdAt: -1 });

    const statistics = {
      total: products.length,

      approved: products.filter(
        product => product.status === "approved"
      ).length,

      pending: products.filter(
        product => product.status === "pending"
      ).length,

      rejected: products.filter(
        product => product.status === "rejected"
      ).length
    };

    return res.status(200).json({
      success: true,
      statistics,
      count: products.length,
      products
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Failed to retrieve admin products"
    );
  }
};

// ==========================================
// Approve or Reject Product
// PATCH /api/products/:id/status
// Access: Admin
// ==========================================

const updateProductStatus = async (req, res) => {
  try {
    if (req.user?.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Only admins can update product status"
      });
    }

    const { id } = req.params;
    const { status } = req.body || {};

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected"
      });
    }

    const product = await Product.findOne({
      _id: id,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // Verify category before approving
    if (status === "approved") {
      const category = await Category.findOne({
        _id: product.category,
        isActive: true
      });

      if (!category) {
        return res.status(400).json({
          success: false,
          message: "Cannot approve a product with an inactive category"
        });
      }
    }

    product.status = status;

    if (status === "rejected") {
      product.isFeatured = false;
    }

    await product.save();

    return res.status(200).json({
      success: true,
      message: `Product ${status} successfully`,
      product
    });

  } catch (error) {
    return handleError(
      res,
      error,
      "Server error while updating product status"
    );
  }
};

// ==========================================
// Export Controllers
// ==========================================

module.exports = {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getMyProducts,
  getAdminProducts,
  updateProductStatus
};