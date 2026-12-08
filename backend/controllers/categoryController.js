const Category = require("../models/Category");
const mongoose = require("mongoose");

// Generate URL-friendly slug
const generateSlug = (name) => {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}\s-]/gu, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
};

// Handle controller errors
const handleError = (res, error) => {
    if (error.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "Category already exists"
        });
    }

    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            success: false,
            message: "Invalid category data"
        });
    }

    console.error("Category error:", error.message);

    return res.status(500).json({
        success: false,
        message: "Server error"
    });
};

// ==========================================
// Create Category
// POST /api/categories
// ==========================================

const createCategory = async (req, res) => {
    try {
        const {
            name,
            description,
            image,
            parentCategory
        } = req.body;

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required"
            });
        }

        const slug = generateSlug(name);

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Invalid category name"
            });
        }

        const existingCategory = await Category.findOne({
            slug
        });

        if (existingCategory) {
            return res.status(409).json({
                success: false,
                message: "Category already exists"
            });
        }

        // Validate parent category
        if (parentCategory) {
            if (!mongoose.isValidObjectId(parentCategory)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid parent category ID"
                });
            }

            const parent = await Category.findOne({
                _id: parentCategory,
                isActive: true
            });

            if (!parent) {
                return res.status(404).json({
                    success: false,
                    message: "Parent category not found"
                });
            }
        }

        const category = await Category.create({
            name: name.trim(),
            slug,
            description,
            image,
            parentCategory: parentCategory || null
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            category
        });

    } catch (error) {
        return handleError(res, error);
    }
};


// ==========================================
// Get All Categories
// GET /api/categories
// ==========================================

const getCategories = async (req, res) => {
    try {
        const categories = await Category.find({
            isActive: true
        })
            .populate("parentCategory", "name slug")
            .sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: categories.length,
            categories
        });

    } catch (error) {
        return handleError(res, error);
    }
};


// ==========================================
// Get Single Category
// GET /api/categories/:id
// ==========================================

const getCategoryById = async (req, res) => {
    try {
        const category = await Category.findOne({
            _id: req.params.id,
            isActive: true
        }).populate("parentCategory", "name slug");

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        return res.status(200).json({
            success: true,
            category
        });

    } catch (error) {
        return handleError(res, error);
    }
};


// ==========================================
// Update Category
// PUT /api/categories/:id
// ==========================================

const updateCategory = async (req, res) => {
    try {
        const category = await Category.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        const { name, description, image } = req.body;

        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                !name.trim() ||
                !generateSlug(name)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid category name"
                });
            }

            category.name = name.trim();
            category.slug = generateSlug(name);
        }

        if (description !== undefined) {
            category.description = description;
        }

        if (image !== undefined) {
            category.image = image;
        }

        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            category
        });

    } catch (error) {
        return handleError(res, error);
    }
};


// ==========================================
// Delete Category (Soft Delete)
// DELETE /api/categories/:id
// ==========================================

const deleteCategory = async (req, res) => {
    try {
        const category = await Category.findOne({
            _id: req.params.id,
            isActive: true
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found"
            });
        }

        // Check for active subcategories
        const hasSubcategories = await Category.exists({
            parentCategory: category._id,
            isActive: true
        });

        if (hasSubcategories) {
            return res.status(409).json({
                success: false,
                message: "Remove subcategories first"
            });
        }

        category.isActive = false;

        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category deleted successfully"
        });

    } catch (error) {
        return handleError(res, error);
    }
};


// ==========================================
// Export Controllers
// ==========================================

module.exports = {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};