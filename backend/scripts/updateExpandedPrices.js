require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../models/Product");

const prices = [
    // Dresses
    [180, 2500, 1990],
    [181, 4200, 3490],

    // Handbags
    [172, 1900, 1490],
    [173, 3200, 2490],
    [174, 4200, 3490],
    [175, 2900, 2290],

    // Shoes
    [185, 1600, 1290],
    [186, 3600, 2990],
    [187, 2900, 2290],
    [188, 2500, 1990],

    // Watches
    [190, 3200, 2490],
    [191, 5900, 4990],
    [192, 4500, 3490],

    // Perfumes
    [6, 2500, 1990],
    [7, 4500, 3490],
    [8, 4900, 3990],
    [9, 3600, 2990],

    // Jewellery
    [182, 650, 490],
    [183, 850, 690],
    [184, 1100, 890],

    // Electronics
    [105, 6500, 4990],
    [106, 17900, 14990]
];

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        if (mongoose.connection.name !== "ceyloncart_db") {
            throw new Error("Unexpected database");
        }

        let updated = 0;

        for (const [id, price, discountPrice] of prices) {
            const product = await Product.findOneAndUpdate(
                {
                    sku: `CC-DEMO-${id}`,
                    isActive: true
                },
                {
                    $set: {
                        price,
                        discountPrice
                    }
                },
                {
                    new: true,
                    runValidators: true
                }
            );

            if (product) {
                updated++;

                console.log(
                    `${product.name}: Rs. ${discountPrice}`
                );
            } else {
                console.log(`Not found: CC-DEMO-${id}`);
            }
        }

        console.log("\nProducts updated:", updated);

    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

main();
