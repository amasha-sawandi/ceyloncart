require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");
const User = require("../models/User");

const catalog = [
    [180, "Fashion", 4900, 3990],
    [181, "Fashion", 8900, 7490],

    [172, "Fashion", 4500, 3490],
    [173, "Fashion", 6900, 5490],
    [174, "Fashion", 12500, 9990],
    [175, "Fashion", 5900, 4490],

    [185, "Fashion", 2900, 2190],
    [186, "Fashion", 8900, 6990],
    [187, "Fashion", 4900, 3990],
    [188, "Fashion", 4500, 3490],

    [190, "Fashion", 24900, 19990],
    [191, "Fashion", 34900, 29990],
    [192, "Fashion", 29900, 24990],

    [6, "Beauty & Personal Care", 8900, 7490],
    [7, "Beauty & Personal Care", 15900, 12990],
    [8, "Beauty & Personal Care", 16900, 13990],
    [9, "Beauty & Personal Care", 12900, 9990],

    [182, "Fashion", 1900, 1490],
    [183, "Fashion", 2200, 1790],
    [184, "Fashion", 2500, 1990],

    [105, "Electronics & Accessories", 15900, 12990],
    [106, "Electronics & Accessories", 49900, 42990]
];

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        if (mongoose.connection.name !== "ceyloncart_db") {
            throw new Error("Unexpected database");
        }

        const seller = await User.findOne({
            email: "seller@example.com",
            role: "seller",
            isActive: true
        });

        if (!seller) {
            throw new Error("Demo seller not found");
        }

        let added = 0;
        let skipped = 0;

        for (const [id, categoryName, price, discountPrice] of catalog) {
            const sku = `CC-DEMO-${id}`;

            const existing = await Product.findOne({ sku });

            if (existing) {
                console.log("SKIPPED:", sku);
                skipped++;
                continue;
            }

            const category = await Category.findOne({
                name: categoryName,
                isActive: true
            });

            if (!category) {
                throw new Error(`Category not found: ${categoryName}`);
            }

            const response = await fetch(
                `https://dummyjson.com/products/${id}`,
                { signal: AbortSignal.timeout(20000) }
            );

            if (!response.ok) {
                throw new Error(`Unable to fetch product ${id}`);
            }

            const item = await response.json();

            const images = (item.images || []).filter(
                url => typeof url === "string" &&
                url.startsWith("https://")
            );

            if (!images.length) {
                console.log("SKIPPED - Missing images:", item.title);
                skipped++;
                continue;
            }

            const slug = item.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "") + `-demo-${id}`;

            const duplicate = await Product.findOne({
                $or: [
                    { slug },
                    { name: item.title }
                ]
            });

            if (duplicate) {
                console.log("SKIPPED:", item.title);
                skipped++;
                continue;
            }

            await Product.create({
                name: item.title,
                slug,
                description: item.description +
                    " This is a demonstration catalog item.",
                price,
                discountPrice,
                stock: 15 + (id % 20),
                sku,
                category: category._id,
                seller: seller._id,
                brand: item.brand || "Generic",
                images,
                tags: item.tags || [],
                rating: 0,
                numReviews: 0,
                status: "approved",
                isActive: true,
                isFeatured: false
            });

            added++;
            console.log("ADDED:", item.title);
        }

        console.log("\nNew products added:", added);
        console.log("Skipped:", skipped);

        console.log(
            "Total approved products:",
            await Product.countDocuments({
                isActive: true,
                status: "approved"
            })
        );

    } catch (error) {
        console.error("ERROR:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

main();
