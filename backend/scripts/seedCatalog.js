const catalogPrices = require("./catalogPrices");
require("dotenv").config();

const mongoose = require("mongoose");
const Category = require("../models/Category");
const Product = require("../models/Product");
const User = require("../models/User");

const APPLY = process.argv.includes("--apply");

const catalog = [
    {
        name: "Mobile Phones",
        parent: "Electronics",
        sources: ["smartphones"],
        count: 4
    },
    {
        name: "Laptops & Computers",
        parent: "Electronics",
        sources: ["laptops"],
        count: 5
    },
    {
        name: "Electronics & Accessories",
        parent: "Electronics",
        sources: ["mobile-accessories"],
        count: 6
    },
    {
        name: "Fashion",
        parent: null,
        sources: ["mens-shirts", "womens-dresses"],
        count: 8
    },
    {
        name: "Beauty & Personal Care",
        parent: null,
        sources: ["beauty", "skin-care"],
        count: 4
    },
    {
        name: "Home & Living",
        parent: null,
        sources: ["home-decoration", "kitchen-accessories"],
        count: 5
    }
];

const slugify = (value) =>
    value.toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");

async function getCategory(name, parentId = null) {
    const slug = slugify(name);

    const existing = await Category.findOne({
        $or: [{ name }, { slug }]
    });

    if (existing) {
        if (!existing.isActive) {
            throw new Error(
                `Category is inactive: ${name}`
            );
        }

        if (
            String(existing.parentCategory || "") !==
            String(parentId || "")
        ) {
            throw new Error(
                `Category parent mismatch: ${name}`
            );
        }

        return existing;
    }

    return Category.create({
        name,
        slug,
        description: `Explore ${name} on CeylonCart.`,
        parentCategory: parentId,
        isActive: true
    });
}

async function fetchProducts(category) {
    const response = await fetch(
        `https://dummyjson.com/products/category/${category}?limit=100`,
        {
            signal: AbortSignal.timeout(20000)
        }
    );

    if (!response.ok) {
        throw new Error(
            `Unable to fetch category: ${category}`
        );
    }

    const data = await response.json();

    if (!Array.isArray(data.products)) {
        throw new Error("Invalid catalog response");
    }

    return data.products;
}

async function seedCatalog() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing");
        }

        await mongoose.connect(process.env.MONGO_URI);

        if (mongoose.connection.name !== "ceyloncart_db") {
            throw new Error(
                "Unexpected database. Seed cancelled."
            );
        }

        console.log("Connected to CeylonCart database");

        const seller = await User.findOne({
            name: "CeylonCart Seller",
            role: "seller",
            isActive: true
        });

        if (!seller) {
            throw new Error("Active demo seller not found");
        }

        const existingProducts = await Product.find({})
            .select("name sku");

        const usedNames = new Set(
            existingProducts.map(
                (product) => product.name.toLowerCase()
            )
        );

        const plannedProducts = [];

        for (const group of catalog) {
            const sourceProducts = [];

            for (const source of group.sources) {
                const products = await fetchProducts(source);

                sourceProducts.push(...products);
            }

            let selected = 0;

            for (const item of sourceProducts) {
                if (selected >= group.count) break;

                const sku = `CC-DEMO-${item.id}`;

                const alreadySeeded = existingProducts.find(
                    (product) => product.sku === sku
                );

                if (alreadySeeded) {
                    selected++;
                    continue;
                }

                if (usedNames.has(item.title.toLowerCase())) {
                    continue;
                }

                const images = (item.images || [])
                    .filter(
                        (url) =>
                            typeof url === "string" &&
                            url.startsWith("https://")
                    )
                    .slice(0, 5);

                if (!images.length) continue;

                if (
                    !Number.isFinite(item.price) ||
                    item.price <= 0
                ) continue;

                // Illustrative demo pricing, not live FX.
                const discountPrice = catalogPrices[item.id];

                if (!discountPrice) continue;

                const price = Math.ceil(
                    discountPrice / 0.9 / 100
                ) * 100;

                plannedProducts.push({
                    group,
                    product: {
                        name: item.title,
                        slug: `${slugify(item.title)}-demo-${item.id}`,
                        description: item.description,
                        price,
                        discountPrice,
                        stock: 10 + (item.id % 40),
                        sku,
                        seller: seller._id,
                        brand: item.brand || "Generic",
                        images,
                        tags: [
                            item.category,
                            ...(item.tags || [])
                        ],
                        rating: 0,
                        numReviews: 0,
                        status: "approved",
                        isActive: true,
                        isFeatured: false
                    }
                });

                usedNames.add(item.title.toLowerCase());
                selected++;
            }

            if (selected < group.count) {
                throw new Error(
                    `Not enough products for ${group.name}`
                );
            }
        }

        console.table(
            plannedProducts.map(({ group, product }) => ({
                name: product.name,
                category: group.name,
                price: product.price,
                discount: product.discountPrice,
                stock: product.stock,
                images: product.images.length
            }))
        );

        console.log(
            `New products planned: ${plannedProducts.length}`
        );

        if (!APPLY) {
            console.log("PREVIEW ONLY. No database changes.");
            console.log(
                "Run with --apply to insert products."
            );
            return;
        }

        const categories = new Map();

        for (const group of catalog) {
            const parent = group.parent
                ? await getCategory(group.parent)
                : null;

            const category = await getCategory(
                group.name,
                parent ? parent._id : null
            );

            categories.set(group.name, category._id);
        }

        let inserted = 0;

        for (const { group, product } of plannedProducts) {
            const existing = await Product.findOne({
                $or: [
                    { sku: product.sku },
                    { slug: product.slug }
                ]
            });

            if (existing) continue;

            await Product.create({
                ...product,
                category: categories.get(group.name)
            });

            inserted++;

            console.log(`Added: ${product.name}`);
        }

        const total = await Product.countDocuments({
            isActive: true,
            status: "approved"
        });

        console.log("\nCatalog seed completed");
        console.log(`New products added: ${inserted}`);
        console.log(`Total approved products: ${total}`);

    } catch (error) {
        console.error("Seed error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seedCatalog();
