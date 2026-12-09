
import { Ionicons } from "@expo/vector-icons";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";
import type { Product } from "../../types/product";

import {
  formatPrice,
  getProductPrice,
  getDiscountPercentage,
  getProductImage,
  isProductInStock,
} from "../../utils/productUtils";

interface ProductCardProps {
  product: Product;
  isWishlisted?: boolean;
  onPress: (product: Product) => void;
  onWishlistPress?: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
}

export default function ProductCard({
  product,
  isWishlisted = false,
  onPress,
  onWishlistPress,
  onAddToCart,
}: ProductCardProps) {
  const image = getProductImage(product);
  const sellingPrice = getProductPrice(product);
  const discount = getDiscountPercentage(product);
  const inStock = isProductInStock(product);

  return (
    <View style={styles.card}>
      <View style={styles.imageContainer}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => onPress(product)}
          accessibilityLabel={`View ${product.name}`}
          style={styles.imageButton}
        >
          {image ? (
            <Image
              source={{ uri: image }}
              style={styles.image}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons
                name="image-outline"
                size={48}
                color={THEME.colors.textMuted}
              />
            </View>
          )}
        </TouchableOpacity>

        {discount > 0 ? (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>
              -{discount}%
            </Text>
          </View>
        ) : null}

        {onWishlistPress ? (
          <TouchableOpacity
            style={styles.wishlistButton}
            onPress={() => onWishlistPress(product)}
            accessibilityLabel={
              isWishlisted
                ? "Remove from wishlist"
                : "Add to wishlist"
            }
          >
            <Ionicons
              name={
                isWishlisted
                  ? "heart"
                  : "heart-outline"
              }
              size={22}
              color={
                isWishlisted
                  ? THEME.colors.error
                  : THEME.colors.textSecondary
              }
            />
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onPress(product)}
        >
          {product.brand ? (
            <Text
              style={styles.brand}
              numberOfLines={1}
            >
              {product.brand}
            </Text>
          ) : null}

          <Text
            style={styles.name}
            numberOfLines={2}
          >
            {product.name}
          </Text>

          <Text style={styles.price}>
            {formatPrice(sellingPrice)}
          </Text>

          {discount > 0 ? (
            <Text style={styles.originalPrice}>
              {formatPrice(product.price)}
            </Text>
          ) : null}
        </TouchableOpacity>

        <View style={styles.ratingRow}>
          <Ionicons
            name="star"
            size={14}
            color="#EAB308"
          />

          <Text style={styles.ratingText}>
            {(product.rating ?? 0).toFixed(1)}
          </Text>

          <Text style={styles.reviewCount}>
            ({product.numReviews ?? 0})
          </Text>
        </View>

        <Text
          style={[
            styles.stockText,
            {
              color: inStock
                ? "#16A34A"
                : THEME.colors.error,
            },
          ]}
        >
          {inStock ? "In Stock" : "Out of Stock"}
        </Text>

        {onAddToCart ? (
          <TouchableOpacity
            style={[
              styles.cartButton,
              !inStock && styles.disabledButton,
            ]}
            disabled={!inStock}
            onPress={() => onAddToCart(product)}
            accessibilityRole="button"
          >
            <Ionicons
              name="cart-outline"
              size={18}
              color="#FFFFFF"
            />

            <Text style={styles.cartButtonText}>
              Add to Cart
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    overflow: "hidden",
  },

  imageContainer: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: THEME.colors.background,
    position: "relative",
  },

  imageButton: {
    flex: 1,
  },

  image: {
    width: "100%",
    height: "100%",
  },

  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  discountBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: THEME.colors.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },

  discountText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  wishlistButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },

  content: {
    padding: 12,
  },

  brand: {
    fontSize: 11,
    color: THEME.colors.textMuted,
    marginBottom: 4,
  },

  name: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
    minHeight: 38,
    lineHeight: 19,
  },

  price: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.primary,
    marginTop: 6,
  },

  originalPrice: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    textDecorationLine: "line-through",
    marginTop: 3,
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 8,
  },

  ratingText: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  reviewCount: {
    fontSize: 11,
    color: THEME.colors.textMuted,
  },

  stockText: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 8,
  },

  cartButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.primary,
    borderRadius: 8,
    paddingVertical: 10,
    gap: 6,
    marginTop: 12,
  },

  cartButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },

  disabledButton: {
    opacity: 0.5,
  },
});
