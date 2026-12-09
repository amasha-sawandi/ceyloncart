const mongoose = require("mongoose");

const Review = require("../models/Review");
const Product = require("../models/Product");

const {
  verifyCustomerPurchase,
  checkDuplicateReview,
  calculateProductRating,
  getRatingDistribution,
  validateReviewInput
} = require("../services/reviewService");

// ==========================================
// ERROR HELPERS
// ==========================================

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const handleError = (res, error) => {
  if (error.statusCode) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "You have already reviewed this product"
    });
  }

  if (error.name === "VersionError") {
    return res.status(409).json({
      success: false,
      message: "Review conflict. Please try again"
    });
  }

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid review data"
    });
  }

  console.error("Review error:", error.name);

  return res.status(500).json({
    success: false,
    message: "Server error"
  });
};

// ==========================================
// CUSTOMER ROLE VALIDATION
// ==========================================

const requireCustomer = (req) => {
  if (!req.user || req.user.role !== "customer") {
    throw createError(
      "Only customers can manage reviews",
      403
    );
  }
};

// ==========================================
// CREATE PRODUCT REVIEW
// POST /api/reviews
// ==========================================

const createReview = async (req, res) => {
  let session;

  try {
    requireCustomer(req);

    const {
      productId,
      orderId,
      rating,
      title,
      comment
    } = req.body;

    if (
      !mongoose.isObjectIdOrHexString(productId) ||
      !mongoose.isObjectIdOrHexString(orderId)
    ) {
      throw createError(
        "Valid product ID and order ID are required",
        400
      );
    }

    const reviewInput = validateReviewInput({
      rating,
      title,
      comment
    });

    session = await mongoose.startSession();

    let createdReview;

    await session.withTransaction(async () => {

      // Check product availability

      const product = await Product.findOne({
        _id: productId,
        isActive: true,
        status: "approved"
      }).session(session);

      if (!product) {
        throw createError(
          "Product not found or unavailable",
          404
        );
      }

      // Verify customer purchase

      const purchase = await verifyCustomerPurchase({
        customerId: req.user._id,
        productId,
        orderId,
        session
      });

      // Prevent duplicate reviews

      await checkDuplicateReview({
        customerId: req.user._id,
        productId,
        session
      });

      // Create review

      const review = new Review({
        product: productId,
        customer: req.user._id,
        order: purchase.order,
        sellerOrder: purchase.sellerOrder,
        seller: purchase.seller,
        rating: reviewInput.rating,
        title: reviewInput.title,
        comment: reviewInput.comment,
        isVerifiedPurchase: true,
        status: "pending",
        isActive: true
      });

      await review.save({ session });

      createdReview = review.toObject();
    });

    return res.status(201).json({
      success: true,
      message: "Review submitted for approval",
      review: createdReview
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// GET MY REVIEWS
// GET /api/reviews/my-reviews
// ==========================================

const getMyReviews = async (req, res) => {
  try {
    requireCustomer(req);

    const {
      page = "1",
      limit = "10",
      status
    } = req.query;

    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit)
    ) {
      throw createError(
        "Invalid pagination values",
        400
      );
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      throw createError(
        "Invalid pagination values",
        400
      );
    }

    const filter = {
      customer: req.user._id,
      isActive: true
    };

    if (status !== undefined) {
      const validStatuses = [
        "pending",
        "approved",
        "rejected"
      ];

      if (!validStatuses.includes(status)) {
        throw createError(
          "Invalid review status",
          400
        );
      }

      filter.status = status;
    }

    const skip = (pageNumber - 1) * limitNumber;

    const [reviews, totalReviews] =
      await Promise.all([

        Review.find(filter)
          .select("-moderatedBy -__v")
          .populate(
            "product",
            "name slug images price discountPrice rating numReviews"
          )
          .populate(
            "order",
            "orderNumber status"
          )
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip(skip)
          .limit(limitNumber)
          .lean(),

        Review.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,
      reviews,
      pagination: {
        currentPage: pageNumber,
        totalPages: Math.ceil(
          totalReviews / limitNumber
        ),
        totalReviews,
        limit: limitNumber,
        hasNextPage:
          pageNumber * limitNumber < totalReviews,
        hasPreviousPage: pageNumber > 1
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET MY REVIEW BY ID
// GET /api/reviews/my-reviews/:id
// ==========================================

const getMyReviewById = async (req, res) => {
  try {
    requireCustomer(req);

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    const review = await Review.findOne({
      _id: id,
      customer: req.user._id,
      isActive: true
    })
      .select("-moderatedBy -__v")
      .populate(
        "product",
        "name slug images price discountPrice rating numReviews"
      )
      .populate(
        "order",
        "orderNumber status"
      );

    if (!review) {
      throw createError("Review not found", 404);
    }

    return res.status(200).json({
      success: true,
      review
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// UPDATE MY REVIEW
// PUT /api/reviews/:id
// ==========================================

const updateReview = async (req, res) => {
  let session;

  try {
    requireCustomer(req);

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    const {
      rating,
      title,
      comment
    } = req.body;

    session = await mongoose.startSession();

    let updatedReview;

    await session.withTransaction(async () => {

      const review = await Review.findOne({
        _id: id,
        customer: req.user._id,
        isActive: true
      }).session(session);

      if (!review) {
        throw createError("Review not found", 404);
      }

      // Verify purchase is still eligible

      await verifyCustomerPurchase({
        customerId: req.user._id,
        productId: review.product,
        orderId: review.order,
        session
      });

      // Validate updated values

      const reviewInput = validateReviewInput({
        rating:
          rating !== undefined
            ? rating
            : review.rating,

        title:
          title !== undefined
            ? title
            : review.title,

        comment:
          comment !== undefined
            ? comment
            : review.comment
      });

      // Prevent unnecessary updates

      const hasChanges =
        review.rating !== reviewInput.rating ||
        review.title !== reviewInput.title ||
        review.comment !== reviewInput.comment;

      if (!hasChanges) {
        throw createError(
          "No review changes provided",
          400
        );
      }

      const wasApproved =
        review.status === "approved";

      // Update review content

      review.rating = reviewInput.rating;
      review.title = reviewInput.title;
      review.comment = reviewInput.comment;

      // Require moderation again

      review.status = "pending";
      review.moderationReason = "";
      review.moderatedBy = undefined;
      review.moderatedAt = undefined;

      review.isEdited = true;
      review.editedAt = new Date();

      await review.save({ session });

      // Remove previous approved rating
      // from the product rating calculation

      if (wasApproved) {
        await calculateProductRating(
          review.product,
          session
        );
      }

      updatedReview = review.toObject();
    });

    return res.status(200).json({
      success: true,
      message: "Review updated and submitted for approval",
      review: updatedReview
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// DELETE MY REVIEW
// DELETE /api/reviews/:id
// ==========================================

const deleteReview = async (req, res) => {
  let session;

  try {
    requireCustomer(req);

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    session = await mongoose.startSession();

    await session.withTransaction(async () => {

      const review = await Review.findOne({
        _id: id,
        customer: req.user._id,
        isActive: true
      }).session(session);

      if (!review) {
        throw createError("Review not found", 404);
      }

      const wasApproved =
        review.status === "approved";

      // Soft delete review

      review.isActive = false;

      await review.save({ session });

      // Recalculate product rating

      if (wasApproved) {
        await calculateProductRating(
          review.product,
          session
        );
      }
    });

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully"
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================
// ==========================================
// GET PUBLIC PRODUCT REVIEWS
// GET /api/reviews/product/:productId
// ==========================================

const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isObjectIdOrHexString(productId)) {
      throw createError("Invalid product ID", 400);
    }

    const {
      page = "1",
      limit = "10",
      rating,
      sort = "latest"
    } = req.query;

    // Validate pagination

    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit)
    ) {
      throw createError("Invalid pagination values", 400);
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      throw createError("Invalid pagination values", 400);
    }

    // Check product availability

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
      status: "approved"
    })
      .select("name slug rating numReviews")
      .lean();

    if (!product) {
      throw createError("Product not found", 404);
    }

    // Public review filter

    const filter = {
      product: productId,
      status: "approved",
      isActive: true,
      isVerifiedPurchase: true
    };

    // Filter by star rating

    if (rating !== undefined) {
      if (
        typeof rating !== "string" ||
        !/^[1-5]$/.test(rating)
      ) {
        throw createError(
          "Rating must be between 1 and 5",
          400
        );
      }

      filter.rating = Number(rating);
    }

    // Review sorting

    const sortOptions = {
      latest: {
        createdAt: -1,
        _id: -1
      },

      oldest: {
        createdAt: 1,
        _id: 1
      },

      highest: {
        rating: -1,
        createdAt: -1,
        _id: -1
      },

      lowest: {
        rating: 1,
        createdAt: -1,
        _id: -1
      }
    };

    if (
      typeof sort !== "string" ||
      !Object.hasOwn(sortOptions, sort)
    ) {
      throw createError("Invalid sort option", 400);
    }

    const skip = (pageNumber - 1) * limitNumber;

    // Retrieve public reviews

    const [reviews, totalReviews, ratingSummary] =
      await Promise.all([

        Review.find(filter)
          .select(
            "customer rating title comment isVerifiedPurchase isEdited createdAt editedAt"
          )
          .populate(
            "customer",
            "name profileImage"
          )
          .sort(sortOptions[sort])
          .skip(skip)
          .limit(limitNumber)
          .lean(),

        Review.countDocuments(filter),

        getRatingDistribution(productId)
      ]);

    // Format public response

    const publicReviews = reviews.map((review) => ({
      _id: review._id,

      customer: {
        name: review.customer?.name || "Customer",
        profileImage:
          review.customer?.profileImage || ""
      },

      rating: review.rating,
      title: review.title,
      comment: review.comment,
      isVerifiedPurchase: review.isVerifiedPurchase,
      isEdited: review.isEdited,
      createdAt: review.createdAt,
      editedAt: review.editedAt
    }));

    return res.status(200).json({
      success: true,

      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        rating: product.rating,
        numReviews: product.numReviews
      },

      ratingSummary,

      reviews: publicReviews,

      pagination: {
        currentPage: pageNumber,
        totalPages: Math.ceil(
          totalReviews / limitNumber
        ),
        totalReviews,
        limit: limitNumber,
        hasNextPage:
          pageNumber * limitNumber < totalReviews,
        hasPreviousPage: pageNumber > 1
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET PRODUCT RATING SUMMARY
// GET /api/reviews/product/:productId/summary
// ==========================================

const getProductRatingSummary = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isObjectIdOrHexString(productId)) {
      throw createError("Invalid product ID", 400);
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
      status: "approved"
    })
      .select("name slug rating numReviews")
      .lean();

    if (!product) {
      throw createError("Product not found", 404);
    }

    const ratingSummary =
      await getRatingDistribution(productId);

    const distribution = ratingSummary.distribution;
    const totalReviews = ratingSummary.totalReviews;

    // Calculate star percentages

    const percentages = {};

    for (let star = 1; star <= 5; star++) {
      percentages[star] =
        totalReviews > 0
          ? Number(
              (
                (distribution[star] / totalReviews) * 100
              ).toFixed(1)
            )
          : 0;
    }

    // Calculate recommendation percentage
    // Based on 4-star and 5-star reviews

    const recommendedReviews =
      distribution[4] + distribution[5];

    const recommendationPercentage =
      totalReviews > 0
        ? Number(
            (
              (recommendedReviews / totalReviews) * 100
            ).toFixed(1)
          )
        : 0;

    // Calculate average from the same distribution

    const totalStars = Object.entries(distribution)
      .reduce(
        (total, [star, count]) =>
          total + Number(star) * count,
        0
      );

    const averageRating =
      totalReviews > 0
        ? Number(
            (totalStars / totalReviews).toFixed(1)
          )
        : 0;

    return res.status(200).json({
      success: true,

      data: {
        productId: product._id,
        productName: product.name,
        averageRating,
        totalReviews,
        distribution,
        percentages,
        recommendationPercentage
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};
// ==========================================
// ADMIN ROLE VALIDATION
// ==========================================

const requireAdmin = (req) => {
  if (!req.user || req.user.role !== "admin") {
    throw createError(
      "Admin access required",
      403
    );
  }
};

// ==========================================
// GET ALL REVIEWS - ADMIN
// GET /api/reviews/admin/all
// ==========================================

const getAdminReviews = async (req, res) => {
  try {
    requireAdmin(req);

    const {
      page = "1",
      limit = "10",
      status,
      rating,
      productId,
      customerId,
      sellerId
    } = req.query;

    if (
      typeof page !== "string" ||
      typeof limit !== "string" ||
      !/^\d+$/.test(page) ||
      !/^\d+$/.test(limit)
    ) {
      throw createError(
        "Invalid pagination values",
        400
      );
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isSafeInteger(pageNumber) ||
      !Number.isSafeInteger(limitNumber) ||
      pageNumber < 1 ||
      pageNumber > 100000 ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      throw createError(
        "Invalid pagination values",
        400
      );
    }

    const filter = {
      isActive: true
    };

    // Filter by status

    if (status !== undefined) {
      if (
        !["pending", "approved", "rejected"]
          .includes(status)
      ) {
        throw createError(
          "Invalid review status",
          400
        );
      }

      filter.status = status;
    }

    // Filter by rating

    if (rating !== undefined) {
      if (
        typeof rating !== "string" ||
        !/^[1-5]$/.test(rating)
      ) {
        throw createError(
          "Invalid rating",
          400
        );
      }

      filter.rating = Number(rating);
    }

    // Filter by product

    if (productId !== undefined) {
      if (!mongoose.isObjectIdOrHexString(productId)) {
        throw createError("Invalid product ID", 400);
      }

      filter.product = productId;
    }

    // Filter by customer

    if (customerId !== undefined) {
      if (!mongoose.isObjectIdOrHexString(customerId)) {
        throw createError("Invalid customer ID", 400);
      }

      filter.customer = customerId;
    }

    // Filter by seller

    if (sellerId !== undefined) {
      if (!mongoose.isObjectIdOrHexString(sellerId)) {
        throw createError("Invalid seller ID", 400);
      }

      filter.seller = sellerId;
    }

    const skip =
      (pageNumber - 1) * limitNumber;

    const [reviews, totalReviews] =
      await Promise.all([

        Review.find(filter)
          .populate(
            "product",
            "name slug images rating numReviews"
          )
          .populate(
            "customer",
            "name email profileImage"
          )
          .populate(
            "seller",
            "name email"
          )
          .populate(
            "order",
            "orderNumber status paymentStatus"
          )
          .populate(
            "moderatedBy",
            "name email"
          )
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip(skip)
          .limit(limitNumber)
          .lean(),

        Review.countDocuments(filter)
      ]);

    return res.status(200).json({
      success: true,
      reviews,

      pagination: {
        currentPage: pageNumber,
        totalPages: Math.ceil(
          totalReviews / limitNumber
        ),
        totalReviews,
        limit: limitNumber,
        hasNextPage:
          pageNumber * limitNumber < totalReviews,
        hasPreviousPage: pageNumber > 1
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET REVIEW BY ID - ADMIN
// GET /api/reviews/admin/:id
// ==========================================

const getAdminReviewById = async (req, res) => {
  try {
    requireAdmin(req);

    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    const review = await Review.findById(id)
      .populate(
        "product",
        "name slug images rating numReviews"
      )
      .populate(
        "customer",
        "name email profileImage"
      )
      .populate(
        "seller",
        "name email"
      )
      .populate(
        "order",
        "orderNumber status paymentStatus"
      )
      .populate(
        "moderatedBy",
        "name email"
      );

    if (!review) {
      throw createError("Review not found", 404);
    }

    return res.status(200).json({
      success: true,
      review
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// APPROVE OR REJECT REVIEW
// PATCH /api/reviews/admin/:id/moderate
// ==========================================

const moderateReview = async (req, res) => {
  let session;

  try {
    requireAdmin(req);

    const { id } = req.params;

    const {
      status,
      reason = ""
    } = req.body;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    if (!["approved", "rejected"].includes(status)) {
      throw createError(
        "Status must be approved or rejected",
        400
      );
    }

    if (
      typeof reason !== "string" ||
      reason.trim().length > 500
    ) {
      throw createError(
        "Invalid moderation reason",
        400
      );
    }

    if (
      status === "rejected" &&
      reason.trim().length < 3
    ) {
      throw createError(
        "Rejection reason is required",
        400
      );
    }

    session = await mongoose.startSession();

    let updatedReview;
    let productRating;

    await session.withTransaction(async () => {

      const review = await Review.findOne({
        _id: id,
        isActive: true
      }).session(session);

      if (!review) {
        throw createError("Review not found", 404);
      }

      if (review.status === status) {
        throw createError(
          `Review is already ${status}`,
          409
        );
      }

      // Reverify purchase before approval

      if (status === "approved") {

        if (!review.isVerifiedPurchase) {
          throw createError(
            "Only verified purchases can be approved",
            400
          );
        }

        await verifyCustomerPurchase({
          customerId: review.customer,
          productId: review.product,
          orderId: review.order,
          session
        });
      }

      // Update moderation information

      review.status = status;

      review.moderationReason =
        status === "rejected"
          ? reason.trim()
          : "";

      review.moderatedBy = req.user._id;
      review.moderatedAt = new Date();

      await review.save({ session });

      // Automatically update product rating

      productRating = await calculateProductRating(
        review.product,
        session
      );

      updatedReview = review.toObject();
    });

    return res.status(200).json({
      success: true,
      message: `Review ${status} successfully`,
      review: updatedReview,
      productRating
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// REMOVE REVIEW - ADMIN
// DELETE /api/reviews/admin/:id
// ==========================================

const removeAdminReview = async (req, res) => {
  let session;

  try {
    requireAdmin(req);

    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    if (
      typeof reason !== "string" ||
      reason.trim().length < 3 ||
      reason.trim().length > 500
    ) {
      throw createError(
        "Removal reason must contain 3 to 500 characters",
        400
      );
    }

    session = await mongoose.startSession();

    let productRating;

    await session.withTransaction(async () => {

      const review = await Review.findOne({
        _id: id,
        isActive: true
      }).session(session);

      if (!review) {
        throw createError("Review not found", 404);
      }

      // Soft delete review

      review.isActive = false;
      review.status = "rejected";
      review.moderationReason = reason.trim();
      review.moderatedBy = req.user._id;
      review.moderatedAt = new Date();

      await review.save({ session });

      // Recalculate product rating

      productRating = await calculateProductRating(
        review.product,
        session
      );
    });

    return res.status(200).json({
      success: true,
      message: "Review removed successfully",
      productRating
    });

  } catch (error) {
    return handleError(res, error);

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ==========================================
// GET ADMIN REVIEW STATISTICS
// GET /api/reviews/admin/stats
// ==========================================

const getAdminReviewStats = async (req, res) => {
  try {
    requireAdmin(req);

    const [stats] = await Review.aggregate([
      {
        $facet: {

          // All review counts

          overview: [
            {
              $group: {
                _id: null,

                totalReviews: {
                  $sum: 1
                },

                activeReviews: {
                  $sum: {
                    $cond: [
                      { $eq: ["$isActive", true] },
                      1,
                      0
                    ]
                  }
                },

                removedReviews: {
                  $sum: {
                    $cond: [
                      { $eq: ["$isActive", false] },
                      1,
                      0
                    ]
                  }
                }
              }
            }
          ],

          // Active review status counts

          statusCounts: [
            {
              $match: {
                isActive: true
              }
            },
            {
              $group: {
                _id: "$status",
                count: {
                  $sum: 1
                }
              }
            }
          ],

          // Approved rating distribution

          ratingDistribution: [
            {
              $match: {
                isActive: true,
                status: "approved",
                isVerifiedPurchase: true
              }
            },
            {
              $group: {
                _id: "$rating",
                count: {
                  $sum: 1
                }
              }
            }
          ],

          // Average approved rating

          averageRating: [
            {
              $match: {
                isActive: true,
                status: "approved",
                isVerifiedPurchase: true
              }
            },
            {
              $group: {
                _id: null,
                average: {
                  $avg: "$rating"
                }
              }
            }
          ]
        }
      }
    ]);

    const overview = stats?.overview?.[0] || {
      totalReviews: 0,
      activeReviews: 0,
      removedReviews: 0
    };

    const statusCounts = {
      pending: 0,
      approved: 0,
      rejected: 0
    };

    for (const item of stats?.statusCounts || []) {
      statusCounts[item._id] = item.count;
    }

    const distribution = {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0
    };

    for (
      const item of stats?.ratingDistribution || []
    ) {
      distribution[item._id] = item.count;
    }

    const averageRating = Number(
      (
        stats?.averageRating?.[0]?.average || 0
      ).toFixed(1)
    );

    return res.status(200).json({
      success: true,

      data: {
        totalReviews: overview.totalReviews,
        activeReviews: overview.activeReviews,
        removedReviews: overview.removedReviews,

        pendingReviews: statusCounts.pending,
        approvedReviews: statusCounts.approved,
        rejectedReviews: statusCounts.rejected,

        averageRating,
        ratingDistribution: distribution
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};
module.exports = {
  createReview,
  getMyReviews,
  getMyReviewById,
  updateReview,
  deleteReview,
  getProductReviews,
  getProductRatingSummary,
  getAdminReviews,
  getAdminReviewById,
  moderateReview,
  removeAdminReview,
  getAdminReviewStats
};