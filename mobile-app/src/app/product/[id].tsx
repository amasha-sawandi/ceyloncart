
import { Ionicons } from "@expo/vector-icons";
import {
  Redirect,
  router,
  useLocalSearchParams,
} from "expo-router";

import { useEffect, useState } from "react";

import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { ScreenContainer } from "../../components/common";
import CartFeedback from "../../components/common/CartFeedback";

import { THEME } from "../../constants/theme";
import { productService } from "../../services";
import { useAuthStore } from "../../store/authStore";
import { useCartActions } from "../../hooks/useCartActions";

import type { Product } from "../../types";

import {
  formatPrice,
  getProductPrice,
  getDiscountPercentage,
  isProductInStock,
} from "../../utils/productUtils";

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{
    id: string;
  }>();

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const [product, setProduct] =
    useState<Product | null>(null);

  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // Shopping Cart Integration
  const { handleAddToCart, isCartBusy } =
    useCartActions();

  const [cartFeedback, setCartFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Load Product Details
  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;

    const loadProduct = async () => {
      setIsLoading(true);
      setError("");
      setProduct(null);
      setQuantity(1);
      setSelectedImage(0);
      setCartFeedback(null);

      try {
        if (!id) {
          throw new Error("Product ID is missing");
        }

        const data =
          await productService.getProductById(id);

        if (!data?._id) {
          throw new Error("Product not found");
        }

        if (active) {
          setProduct(data);
        }
      } catch {
        if (active) {
          setError("Unable to load product details.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadProduct();

    return () => {
      active = false;
    };
  }, [id, retry, isAuthenticated]);

  // Authentication Protection
  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  // Back Navigation
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  };

  // Add Product to Shopping Cart
  const addProductToCart = async () => {
    if (!product || isCartBusy) return;

    setCartFeedback(null);

    const result = await handleAddToCart(
      product,
      quantity
    );

    setCartFeedback(result);
  };

  // Loading State
  if (isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.stateContainer}>
          <ActivityIndicator
            size="large"
            color={THEME.colors.primary}
          />

          <Text style={styles.stateText}>
            Loading product details...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  // Error State
  if (error || !product) {
    return (
      <ScreenContainer>
        <View style={styles.stateContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={48}
            color={THEME.colors.error}
          />

          <Text style={styles.stateText}>
            {error || "Product not found"}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setRetry((value) => value + 1)}
          >
            <Text style={styles.primaryButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.linkText}>
              Go Back
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  // Product Images
  const images = (product.images || [])
    .map((image) =>
      typeof image === "string" ? image : image.url
    )
    .filter(Boolean);

  // Product Pricing
  const sellingPrice = getProductPrice(product);
  const discount = getDiscountPercentage(product);
  const inStock = isProductInStock(product);

  // Seller Information
  const sellerName =
    typeof product.seller === "object"
      ? product.seller?.name
      : null;

  // Category Information
  const categoryName =
    typeof product.category === "object"
      ? product.category?.name
      : null;

  // Increase Quantity
  const increaseQuantity = () => {
    setQuantity((value) =>
      Math.min(value + 1, product.stock)
    );
  };

  // Decrease Quantity
  const decreaseQuantity = () => {
    setQuantity((value) => Math.max(1, value - 1));
  };

  return (
    <ScreenContainer padded={false}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleBack}
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={THEME.colors.text}
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          Product Details
        </Text>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push("/cart")}
          accessibilityLabel="Shopping cart"
        >
          <Ionicons
            name="cart-outline"
            size={24}
            color={THEME.colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* Shopping Cart Feedback */}
      {cartFeedback ? (
        <CartFeedback
          message={cartFeedback.message}
          success={cartFeedback.success}
          onClose={() => setCartFeedback(null)}
          onViewCart={() => router.push("/cart")}
        />
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.page}>

          {/* Product Main Image */}
          <View style={styles.imageContainer}>
            {images[selectedImage] ? (
              <Image
                source={{
                  uri: images[selectedImage],
                }}
                style={styles.mainImage}
                resizeMode="contain"
              />
            ) : (
              <Ionicons
                name="image-outline"
                size={80}
                color={THEME.colors.textMuted}
              />
            )}

            {/* Discount Badge */}
            {discount > 0 ? (
              <View style={styles.discountBadge}>
                <Text style={styles.discountText}>
                  -{discount}%
                </Text>
              </View>
            ) : null}
          </View>

          {/* Product Image Gallery */}
          {images.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbnailList}
            >
              {images.map((image, index) => (
                <TouchableOpacity
                  key={`${image}-${index}`}
                  onPress={() => setSelectedImage(index)}
                  style={[
                    styles.thumbnail,
                    selectedImage === index &&
                      styles.selectedThumbnail,
                  ]}
                  accessibilityLabel={
                    `Product image ${index + 1}`
                  }
                >
                  <Image
                    source={{ uri: image }}
                    style={styles.thumbnailImage}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : null}

          {/* Product Information */}
          <View style={styles.section}>
            {product.brand ? (
              <Text style={styles.brand}>
                {product.brand}
              </Text>
            ) : null}

            <Text style={styles.productName}>
              {product.name}
            </Text>

            {/* Product Price */}
            <View style={styles.priceRow}>
              <Text style={styles.price}>
                {formatPrice(sellingPrice)}
              </Text>

              {discount > 0 ? (
                <Text style={styles.originalPrice}>
                  {formatPrice(product.price)}
                </Text>
              ) : null}
            </View>

            {/* Product Rating */}
            <View style={styles.ratingRow}>
              <Ionicons
                name="star"
                size={18}
                color="#EAB308"
              />

              <Text style={styles.ratingText}>
                {(product.rating ?? 0).toFixed(1)}
              </Text>

              <Text style={styles.secondaryText}>
                ({product.numReviews ?? 0} reviews)
              </Text>
            </View>

            {/* Stock Availability */}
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
              {inStock
                ? `In Stock (${product.stock} available)`
                : "Out of Stock"}
            </Text>
          </View>

          {/* Quantity Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Quantity
            </Text>

            <View style={styles.quantityRow}>

              {/* Decrease Quantity */}
              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  (quantity <= 1 || isCartBusy) &&
                    styles.disabled,
                ]}
                onPress={decreaseQuantity}
                disabled={quantity <= 1 || isCartBusy}
                accessibilityLabel="Decrease quantity"
              >
                <Ionicons
                  name="remove"
                  size={22}
                  color={THEME.colors.text}
                />
              </TouchableOpacity>

              <Text style={styles.quantityText}>
                {quantity}
              </Text>

              {/* Increase Quantity */}
              <TouchableOpacity
                style={[
                  styles.quantityButton,
                  (!inStock ||
                    quantity >= product.stock ||
                    isCartBusy) &&
                    styles.disabled,
                ]}
                onPress={increaseQuantity}
                disabled={
                  !inStock ||
                  quantity >= product.stock ||
                  isCartBusy
                }
                accessibilityLabel="Increase quantity"
              >
                <Ionicons
                  name="add"
                  size={22}
                  color={THEME.colors.text}
                />
              </TouchableOpacity>

              {/* Subtotal */}
              <View style={styles.totalContainer}>
                <Text style={styles.secondaryText}>
                  Subtotal
                </Text>

                <Text style={styles.totalPrice}>
                  {formatPrice(
                    sellingPrice * quantity
                  )}
                </Text>
              </View>
            </View>
          </View>

          {/* Product Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Product Description
            </Text>

            <Text style={styles.description}>
              {product.description ||
                "No description available."}
            </Text>
          </View>

          {/* Product Specifications */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Specifications
            </Text>

            <View style={styles.specRow}>
              <Text style={styles.secondaryText}>
                SKU
              </Text>

              <Text style={styles.specValue}>
                {product.sku || "N/A"}
              </Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.secondaryText}>
                Brand
              </Text>

              <Text style={styles.specValue}>
                {product.brand || "N/A"}
              </Text>
            </View>

            <View style={styles.specRow}>
              <Text style={styles.secondaryText}>
                Category
              </Text>

              <Text style={styles.specValue}>
                {categoryName || "Not available"}
              </Text>
            </View>
          </View>

          {/* Seller Information */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Seller Information
            </Text>

            <View style={styles.sellerCard}>
              <Ionicons
                name="storefront-outline"
                size={32}
                color={THEME.colors.primary}
              />

              <View style={{ flex: 1 }}>
                <Text style={styles.sellerName}>
                  {sellerName || "Seller"}
                </Text>

                <Text style={styles.secondaryText}>
                  CeylonCart Marketplace
                </Text>
              </View>
            </View>
          </View>

          {/* Ratings and Reviews */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Ratings & Reviews
            </Text>

            <Text style={styles.reviewRating}>
              {(product.rating ?? 0).toFixed(1)} / 5
            </Text>

            <View style={styles.reviewStars}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Ionicons
                  key={star}
                  name={
                    star <= (product.rating ?? 0)
                      ? "star"
                      : star - 0.5 <= (product.rating ?? 0)
                        ? "star-half"
                        : "star-outline"
                  }
                  size={22}
                  color="#EAB308"
                />
              ))}
            </View>

            <Text style={styles.secondaryText}>
              Based on {product.numReviews ?? 0} reviews
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Purchase Actions */}
      <View style={styles.bottomBar}>

        {/* Add to Cart Button */}
        <TouchableOpacity
          style={[
            styles.outlineButton,
            (!inStock || isCartBusy) &&
              styles.disabled,
          ]}
          disabled={!inStock || isCartBusy}
          onPress={() => void addProductToCart()}
        >
          {isCartBusy ? (
            <ActivityIndicator
              size="small"
              color={THEME.colors.primary}
            />
          ) : (
            <Ionicons
              name="cart-outline"
              size={20}
              color={THEME.colors.primary}
            />
          )}

          <Text style={styles.outlineButtonText}>
            {!inStock
              ? "Out of Stock"
              : isCartBusy
                ? "Please wait..."
                : "Add to Cart"}
          </Text>
        </TouchableOpacity>

        {/* Buy Now Button */}
        <TouchableOpacity
          style={[
            styles.primaryButton,
            styles.disabled,
          ]}
          disabled
        >
          <Text style={styles.primaryButtonText}>
            Buy Now
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: {
    paddingBottom: 24,
  },

  page: {
    width: "100%",
    maxWidth: 800,
    alignSelf: "center",
    padding: 16,
  },

  imageContainer: {
    width: "100%",
    aspectRatio: 1.2,
    maxHeight: 400,
    backgroundColor: THEME.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  mainImage: {
    width: "100%",
    height: "100%",
  },

  discountBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    backgroundColor: THEME.colors.error,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },

  discountText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },

  thumbnailList: {
    gap: 10,
    paddingVertical: 14,
  },

  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    overflow: "hidden",
  },

  selectedThumbnail: {
    borderWidth: 2,
    borderColor: THEME.colors.primary,
  },

  thumbnailImage: {
    width: "100%",
    height: "100%",
  },

  section: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  brand: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    marginBottom: 6,
  },

  productName: {
    fontSize: 25,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  priceRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
  },

  price: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  originalPrice: {
    fontSize: 14,
    textDecorationLine: "line-through",
    color: THEME.colors.textMuted,
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
  },

  ratingText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  secondaryText: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
  },

  stockText: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 12,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: THEME.colors.text,
    marginBottom: 16,
  },

  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  quantityButton: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  quantityText: {
    fontSize: 17,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  totalContainer: {
    flex: 1,
    alignItems: "flex-end",
  },

  totalPrice: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.primary,
    marginTop: 4,
  },

  description: {
    fontSize: 14,
    lineHeight: 23,
    color: THEME.colors.textSecondary,
  },

  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 10,
  },

  specValue: {
    flex: 1,
    textAlign: "right",
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: THEME.colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
  },

  sellerName: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.text,
    marginBottom: 4,
  },

  reviewRating: {
    fontSize: 32,
    fontWeight: "800",
    color: THEME.colors.text,
    marginBottom: 8,
  },

  reviewStars: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 10,
  },

  bottomBar: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    backgroundColor: THEME.colors.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },

  primaryButton: {
    flex: 1,
    minHeight: 46,
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  outlineButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 46,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
  },

  outlineButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  retryButton: {
    backgroundColor: THEME.colors.primary,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },

  disabled: {
    opacity: 0.5,
  },

  stateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },

  stateText: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  linkText: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.primary,
  },
});
