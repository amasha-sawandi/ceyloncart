const mongoose = require("mongoose");
const Wishlist = require("../models/Wishlist");
const Product = require("../models/Product");
const Category = require("../models/Category");
const Cart = require("../models/Cart");

// Validate MongoDB ID
const isValidId = (id) => {
  return mongoose.isObjectIdOrHexString(id);
};

// Handle errors
const handleError = (res, error) => {
  if (
    error.name === "VersionError" ||
    error.code === 11000
  ) {
    return res.status(409).json({
      success: false,
      message: "Wishlist or cart was modified. Please try again"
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

  console.error("Wishlist operation failed:", error.name);

  return res.status(500).json({
    success: false,
    message: "Something went wrong"
  });
};

// Find available product
const findAvailableProduct = async (
  productId,
  session = null
) => {
  const product = await Product.findOne({
    _id: productId,
    isActive: true,
    status: "approved"
  }).session(session);

  if (!product) {
    return null;
  }

  const category = await Category.exists({
    _id: product.category,
    isActive: true
  }).session(session);

  return category ? product : null;
};

// Format wishlist response
const formatWishlist = async (wishlist) => {
  if (!wishlist) {
    return {
      items: [],
      totalItems: 0
    };
  }

  const productIds = wishlist.items.map(
    item => item.product.toString()
  );

  await wishlist.populate({
    path: "items.product",
    select: `
      name slug price discountPrice stock
      images brand rating numReviews
      seller category status isActive
    `,
    populate: [
      {
        path: "seller",
        select: "name"
      },
      {
        path: "category",
        select: "name slug isActive"
      }
    ]
  });

  const items = wishlist.items.map((item, index) => {
    const product = item.product;

    const isAvailable = Boolean(
      product &&
      product.isActive &&
      product.status === "approved" &&
      product.category?.isActive
    );

    return {
      productId: productIds[index],
      product: isAvailable ? product : null,
      addedAt: item.addedAt,

      sellingPrice: isAvailable
        ? product.discountPrice ?? product.price
        : null,

      isAvailable,

      inStock: Boolean(
        isAvailable && product.stock > 0
      )
    };
  });

  return {
    id: wishlist._id,
    customer: wishlist.customer,
    items,
    totalItems: items.length,
    updatedAt: wishlist.updatedAt
  };
};

// ==========================================
// GET WISHLIST
// ==========================================

const getWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({
      customer: req.user._id
    });

    return res.status(200).json({
      success: true,
      wishlist: await formatWishlist(wishlist)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// ADD PRODUCT TO WISHLIST
// ==========================================

const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body || {};

    if (!isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await findAvailableProduct(productId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product is not available"
      });
    }

    let wishlist = await Wishlist.findOne({
      customer: req.user._id
    });

    if (!wishlist) {
      wishlist = new Wishlist({
        customer: req.user._id,
        items: []
      });
    }

    const existingItem = wishlist.items.find(
      item => item.product.equals(productId)
    );

    if (existingItem) {
      return res.status(409).json({
        success: false,
        message: "Product already exists in wishlist"
      });
    }

    wishlist.items.push({
      product: productId
    });

    await wishlist.save();

    return res.status(200).json({
      success: true,
      message: "Product added to wishlist successfully",
      wishlist: await formatWishlist(wishlist)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// REMOVE PRODUCT FROM WISHLIST
// ==========================================

const removeFromWishlist = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!isValidId(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const wishlist = await Wishlist.findOne({
      customer: req.user._id
    });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: "Wishlist not found"
      });
    }

    const itemIndex = wishlist.items.findIndex(
      item => item.product.equals(productId)
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Product not found in wishlist"
      });
    }

    wishlist.items.splice(itemIndex, 1);

    await wishlist.save();

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully",
      wishlist: await formatWishlist(wishlist)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// CLEAR WISHLIST
// ==========================================

const clearWishlist = async (req, res) => {
  try {
    const wishlist = await Wishlist.findOne({
      customer: req.user._id
    });

    if (wishlist) {
      wishlist.items = [];
      await wishlist.save();
    }

    return res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully",
      wishlist: await formatWishlist(wishlist)
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// MOVE PRODUCT FROM WISHLIST TO CART
// ==========================================

const moveToCart = async (req, res) => {
  const { productId } = req.params;
  const { quantity = 1 } = req.body || {};

  if (
    !isValidId(productId) ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID or quantity"
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    await session.withTransaction(async () => {
      const wishlist = await Wishlist.findOne({
        customer: req.user._id
      }).session(session);

      const itemIndex = wishlist
        ? wishlist.items.findIndex(
            item => item.product.equals(productId)
          )
        : -1;

      if (itemIndex === -1) {
        const error = new Error(
          "Product not found in wishlist"
        );
        error.statusCode = 404;
        throw error;
      }

      const product = await findAvailableProduct(
        productId,
        session
      );

      if (!product) {
        const error = new Error(
          "Product is not available"
        );
        error.statusCode = 404;
        throw error;
      }

      let cart = await Cart.findOne({
        customer: req.user._id
      }).session(session);

      if (!cart) {
        cart = new Cart({
          customer: req.user._id,
          items: []
        });
      }

      const existingItem = cart.items.find(
        item => item.product.equals(productId)
      );

      const newQuantity = existingItem
        ? existingItem.quantity + quantity
        : quantity;

      if (
        !Number.isSafeInteger(newQuantity) ||
        newQuantity > product.stock
      ) {
        const error = new Error(
          "Insufficient product stock"
        );
        error.statusCode = 400;
        throw error;
      }

      if (existingItem) {
        existingItem.quantity = newQuantity;
      } else {
        cart.items.push({
          product: productId,
          quantity
        });
      }

      await cart.save({ session });

      // Remove product from wishlist
      wishlist.items.splice(itemIndex, 1);

      await wishlist.save({ session });
    });

    return res.status(200).json({
      success: true,
      message: "Product moved to cart successfully"
    });

  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
  moveToCart
};