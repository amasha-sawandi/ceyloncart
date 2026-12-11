const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");

const REVIEW_STATUSES = [
  "pending",
  "approved",
  "rejected"
];

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const handleError = (res, error) => {
  if (!error.statusCode) {
    console.error("Seller review error:", error.name);
  }

  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Unable to load seller reviews"
  });
};

const getSellerId = (req) => {
  if (!req.user || req.user.role !== "seller") {
    throw createError("Seller access required", 403);
  }

  return new mongoose.Types.ObjectId(
    req.user._id.toString()
  );
};

const escapeRegex = (value) => {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
};

const parseInteger = (
  value,
  defaultValue,
  min,
  max
) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    throw createError("Invalid pagination value", 400);
  }

  const number = Number(value);

  if (
    !Number.isSafeInteger(number) ||
    number < min ||
    number > max
  ) {
    throw createError("Invalid pagination value", 400);
  }

  return number;
};

const reviewFields = [
  "_id",
  "product",
  "customer",
  "rating",
  "title",
  "comment",
  "status",
  "isVerifiedPurchase",
  "isEdited",
  "editedAt",
  "createdAt",
  "updatedAt"
].join(" ");

// ==========================================
// GET SELLER REVIEWS
// GET /api/reviews/seller/all
// ==========================================

const getSellerReviews = async (req, res) => {
  try {
    const sellerId = getSellerId(req);

    const {
      status,
      rating,
      productId,
      search
    } = req.query;

    const page = parseInteger(
      req.query.page,
      1,
      1,
      100000
    );

    const limit = parseInteger(
      req.query.limit,
      10,
      1,
      100
    );

    const filter = {
      seller: sellerId,
      isActive: true
    };

    if (status !== undefined && status !== "all") {
      if (!REVIEW_STATUSES.includes(status)) {
        throw createError("Invalid review status", 400);
      }

      filter.status = status;
    }

    if (rating !== undefined && rating !== "all") {
      filter.rating = parseInteger(
        rating,
        1,
        1,
        5
      );
    }

    if (
      productId !== undefined &&
      productId !== "all"
    ) {
      if (
        typeof productId !== "string" ||
        !mongoose.isObjectIdOrHexString(productId)
      ) {
        throw createError("Invalid product ID", 400);
      }

      filter.product = new mongoose.Types.ObjectId(
        productId
      );
    }

    if (search !== undefined) {
      if (
        typeof search !== "string" ||
        search.length > 100
      ) {
        throw createError("Invalid search value", 400);
      }

      const keyword = search.trim();

      if (keyword) {
        const regex = new RegExp(
          escapeRegex(keyword),
          "i"
        );

        const products = await Product.find({
          seller: sellerId,
          name: regex
        })
          .select("_id")
          .lean();

        filter.$or = [
          { title: regex },
          { comment: regex },
          {
            product: {
              $in: products.map(
                product => product._id
              )
            }
          }
        ];
      }
    }

    const [reviews, totalReviews] =
      await Promise.all([
        Review.find(filter)
          .select(reviewFields)
          .populate("product", "name images slug")
          .populate("customer", "name")
          .sort({
            createdAt: -1,
            _id: -1
          })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),

        Review.countDocuments(filter)
      ]);

    const totalPages = Math.max(
      1,
      Math.ceil(totalReviews / limit)
    );

    return res.status(200).json({
      success: true,
      reviews,
      pagination: {
        currentPage: page,
        totalPages,
        totalReviews,
        limit,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER REVIEW STATISTICS
// GET /api/reviews/seller/stats
// ==========================================

const getSellerReviewStats = async (req, res) => {
  try {
    const sellerId = getSellerId(req);

    const result = await Review.aggregate([
      {
        $match: {
          seller: sellerId,
          isActive: true
        }
      },
      {
        $facet: {
          statuses: [
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 }
              }
            }
          ],

          ratingSummary: [
            {
              $match: {
                status: "approved",
                isVerifiedPurchase: true
              }
            },
            {
              $group: {
                _id: null,
                averageRating: {
                  $avg: "$rating"
                },
                total: {
                  $sum: 1
                }
              }
            }
          ],

          distribution: [
            {
              $match: {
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

          verified: [
            {
              $match: {
                isVerifiedPurchase: true
              }
            },
            {
              $count: "count"
            }
          ]
        }
      }
    ]);

    const data = result[0] || {};

    const statuses = {
      pending: 0,
      approved: 0,
      rejected: 0
    };

    const ratingDistribution = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0
    };

    for (const item of data.statuses || []) {
      if (REVIEW_STATUSES.includes(item._id)) {
        statuses[item._id] = item.count;
      }
    }

    for (const item of data.distribution || []) {
      if (item._id >= 1 && item._id <= 5) {
        ratingDistribution[item._id] = item.count;
      }
    }

    const summary = data.ratingSummary?.[0];

    return res.status(200).json({
      success: true,
      stats: {
        totalReviews:
          statuses.pending +
          statuses.approved +
          statuses.rejected,

        pendingReviews: statuses.pending,

        approvedReviews: statuses.approved,

        rejectedReviews: statuses.rejected,

        verifiedReviews:
          data.verified?.[0]?.count || 0,

        averageRating: summary
          ? Number(summary.averageRating.toFixed(1))
          : 0,

        ratedReviews: summary?.total || 0,

        ratingDistribution
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// ==========================================
// GET SELLER REVIEW DETAILS
// GET /api/reviews/seller/:id
// ==========================================

const getSellerReviewById = async (req, res) => {
  try {
    const sellerId = getSellerId(req);
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      throw createError("Invalid review ID", 400);
    }

    const review = await Review.findOne({
      _id: id,
      seller: sellerId,
      isActive: true
    })
      .select(reviewFields)
      .populate("product", "name images slug")
      .populate("customer", "name")
      .lean();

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

module.exports = {
  getSellerReviews,
  getSellerReviewStats,
  getSellerReviewById
};