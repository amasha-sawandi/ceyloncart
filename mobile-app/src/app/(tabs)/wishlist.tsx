
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { ScreenContainer } from "../../components/common";
import { THEME } from "../../constants/theme";
import { useWishlistStore } from "../../store/wishlistStore";

import {
  formatPrice,
  getProductImage,
  getProductPrice,
  getDiscountPercentage,
  isProductInStock,
} from "../../utils/productUtils";

type ConfirmationAction =
  | {
      type: "remove";
      productId: string;
      productName: string;
    }
  | {
      type: "clear";
    }
  | null;

export default function WishlistScreen() {
  const items = useWishlistStore(
    (state) => state.items
  );

  const summary = useWishlistStore(
    (state) => state.summary
  );

  const isLoading = useWishlistStore(
    (state) => state.isLoading
  );

  const isUpdating = useWishlistStore(
    (state) => state.isUpdating
  );

  const isInitialized = useWishlistStore(
    (state) => state.isInitialized
  );

  const error = useWishlistStore(
    (state) => state.error
  );

  const fetchWishlist = useWishlistStore(
    (state) => state.fetchWishlist
  );

  const removeFromWishlist = useWishlistStore(
    (state) => state.removeFromWishlist
  );

  const moveToCart = useWishlistStore(
    (state) => state.moveToCart
  );

  const clearWishlist = useWishlistStore(
    (state) => state.clearWishlist
  );

  const [refreshing, setRefreshing] =
    useState(false);

  const [activeProductId, setActiveProductId] =
    useState<string | null>(null);

  const [confirmation, setConfirmation] =
    useState<ConfirmationAction>(null);

  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const isBusy = isLoading || isUpdating;

  useFocusEffect(
    useCallback(() => {
      void fetchWishlist();
    }, [fetchWishlist])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    setFeedback(null);

    try {
      await fetchWishlist();
    } finally {
      setRefreshing(false);
    }
  };

  const handleMoveToCart = async (
    productId: string
  ) => {
    if (isBusy) return;

    setActiveProductId(productId);
    setFeedback(null);

    try {
      const success = await moveToCart(productId);

      setFeedback({
        success,
        message: success
          ? "Product moved to your cart."
          : useWishlistStore.getState().error ||
            "Unable to move product to cart.",
      });
    } finally {
      setActiveProductId(null);
    }
  };

  const handleConfirm = async () => {
    if (!confirmation || isBusy) return;

    const action = confirmation;

    setConfirmation(null);
    setFeedback(null);

    let success = false;

    if (action.type === "remove") {
      success = await removeFromWishlist(
        action.productId
      );
    } else {
      success = await clearWishlist();
    }

    setFeedback({
      success,
      message: success
        ? action.type === "remove"
          ? "Product removed from wishlist."
          : "Wishlist cleared successfully."
        : useWishlistStore.getState().error ||
          "Something went wrong.",
    });
  };

  return (
    <ScreenContainer padded={false}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            My Wishlist
          </Text>

          <Text style={styles.subtitle}>
            {summary.totalItems} saved products
          </Text>
        </View>

        {items.length > 0 ? (
          <TouchableOpacity
            disabled={isBusy}
            onPress={() =>
              setConfirmation({
                type: "clear",
              })
            }
            style={styles.clearButton}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={THEME.colors.error}
            />

            <Text style={styles.clearText}>
              Clear All
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {feedback ? (
        <View
          style={[
            styles.feedback,
            {
              borderColor: feedback.success
                ? "#16a34a"
                : THEME.colors.error,
            },
          ]}
        >
          <Ionicons
            name={
              feedback.success
                ? "checkmark-circle"
                : "alert-circle"
            }
            size={22}
            color={
              feedback.success
                ? "#16a34a"
                : THEME.colors.error
            }
          />

          <Text style={styles.feedbackText}>
            {feedback.message}
          </Text>

          <TouchableOpacity
            onPress={() => setFeedback(null)}
          >
            <Ionicons
              name="close"
              size={20}
              color={THEME.colors.textMuted}
            />
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={THEME.colors.primary}
          />
        }
      >
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons
              name="alert-circle-outline"
              size={30}
              color={THEME.colors.error}
            />

            <Text style={styles.errorText}>
              {error}
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              disabled={isBusy}
              onPress={() => void fetchWishlist()}
            >
              <Text style={styles.buttonText}>
                Try Again
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isLoading && !isInitialized ? (
          <View style={styles.center}>
            <ActivityIndicator
              size="large"
              color={THEME.colors.primary}
            />

            <Text style={styles.subtitle}>
              Loading your wishlist...
            </Text>
          </View>
        ) : !isInitialized ? (
          <View style={styles.center}>
            <ActivityIndicator
              color={THEME.colors.primary}
            />
          </View>
        ) : items.length === 0 && !error ? (
          <View style={styles.center}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="heart-outline"
                size={64}
                color={THEME.colors.primary}
              />
            </View>

            <Text style={styles.emptyTitle}>
              Your wishlist is empty
            </Text>

            <Text style={styles.emptyDescription}>
              Save your favorite products here
              and shop whenever you are ready.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push("/home")}
            >
              <Text style={styles.buttonText}>
                Explore Products
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {items.length > 0 ? (
              <View style={styles.summaryCard}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryNumber}>
                    {summary.totalItems}
                  </Text>

                  <Text style={styles.summaryLabel}>
                    Saved
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryItem}>
                  <Text
                    style={[
                      styles.summaryNumber,
                      { color: "#16a34a" },
                    ]}
                  >
                    {summary.availableItems}
                  </Text>

                  <Text style={styles.summaryLabel}>
                    Available
                  </Text>
                </View>

                <View style={styles.summaryDivider} />

                <View style={styles.summaryItem}>
                  <Text
                    style={[
                      styles.summaryNumber,
                      { color: THEME.colors.error },
                    ]}
                  >
                    {summary.unavailableItems}
                  </Text>

                  <Text style={styles.summaryLabel}>
                    Unavailable
                  </Text>
                </View>
              </View>
            ) : null}

            {items.map((item) => {
              const product = item.product;
              const image = getProductImage(product);
              const price = getProductPrice(product);

              const discount =
                getDiscountPercentage(product);

              const available =
                isProductInStock(product);

              const itemLoading =
                isUpdating &&
                activeProductId === product._id;

              return (
                <View
                  key={product._id}
                  style={styles.productCard}
                >
                  <View style={styles.productRow}>
                    <TouchableOpacity
                      style={styles.imageContainer}
                      onPress={() =>
                        router.push({
                          pathname: "/product/[id]",
                          params: {
                            id: product._id,
                          },
                        })
                      }
                    >
                      {image ? (
                        <Image
                          source={{ uri: image }}
                          style={styles.productImage}
                          resizeMode="contain"
                        />
                      ) : (
                        <Ionicons
                          name="image-outline"
                          size={36}
                          color={THEME.colors.textMuted}
                        />
                      )}

                      {discount > 0 ? (
                        <View style={styles.discountBadge}>
                          <Text style={styles.discountText}>
                            -{discount}%
                          </Text>
                        </View>
                      ) : null}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.productInfo}
                      onPress={() =>
                        router.push({
                          pathname: "/product/[id]",
                          params: {
                            id: product._id,
                          },
                        })
                      }
                    >
                      {product.brand ? (
                        <Text style={styles.brand}>
                          {product.brand}
                        </Text>
                      ) : null}

                      <Text
                        style={styles.productName}
                        numberOfLines={2}
                      >
                        {product.name}
                      </Text>

                      <Text style={styles.price}>
                        {formatPrice(price)}
                      </Text>

                      {discount > 0 ? (
                        <Text style={styles.originalPrice}>
                          {formatPrice(product.price)}
                        </Text>
                      ) : null}

                      <View style={styles.ratingRow}>
                        <Ionicons
                          name="star"
                          size={14}
                          color="#eab308"
                        />

                        <Text style={styles.ratingText}>
                          {(product.rating || 0).toFixed(1)}
                          {" "}
                          ({product.numReviews || 0})
                        </Text>
                      </View>

                      <Text
                        style={[
                          styles.stockText,
                          {
                            color: available
                              ? "#16a34a"
                              : THEME.colors.error,
                          },
                        ]}
                      >
                        {available
                          ? "In Stock"
                          : "Unavailable"}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={isBusy}
                      style={styles.heartButton}
                      onPress={() =>
                        setConfirmation({
                          type: "remove",
                          productId: product._id,
                          productName: product.name,
                        })
                      }
                    >
                      <Ionicons
                        name="heart"
                        size={24}
                        color={THEME.colors.error}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.removeButton}
                      disabled={isBusy}
                      onPress={() =>
                        setConfirmation({
                          type: "remove",
                          productId: product._id,
                          productName: product.name,
                        })
                      }
                    >
                      <Ionicons
                        name="trash-outline"
                        size={17}
                        color={THEME.colors.textMuted}
                      />

                      <Text style={styles.removeText}>
                        Remove
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={!available || isBusy}
                      style={[
                        styles.moveButton,
                        (!available || isBusy) &&
                          styles.disabledButton,
                      ]}
                      onPress={() =>
                        void handleMoveToCart(
                          product._id
                        )
                      }
                    >
                      {itemLoading ? (
                        <ActivityIndicator
                          color="#ffffff"
                        />
                      ) : (
                        <>
                          <Ionicons
                            name="cart-outline"
                            size={20}
                            color="#ffffff"
                          />

                          <Text style={styles.buttonText}>
                            Move to Cart
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            {items.length > 0 ? (
              <TouchableOpacity
                style={styles.continueButton}
                onPress={() => router.push("/home")}
              >
                <Ionicons
                  name="arrow-back"
                  size={18}
                  color={THEME.colors.primary}
                />

                <Text style={styles.continueText}>
                  Continue Shopping
                </Text>
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>

      <Modal
        visible={confirmation !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmation(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIcon}>
              <Ionicons
                name="trash-outline"
                size={30}
                color={THEME.colors.error}
              />
            </View>

            <Text style={styles.modalTitle}>
              {confirmation?.type === "clear"
                ? "Clear Wishlist?"
                : "Remove Product?"}
            </Text>

            <Text style={styles.modalDescription}>
              {confirmation?.type === "clear"
                ? "Are you sure you want to remove all saved products?"
                : confirmation?.type === "remove"
                  ? `Remove ${confirmation.productName} from your wishlist?`
                  : ""}
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setConfirmation(null)}
              >
                <Text style={styles.cancelText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmButton}
                disabled={isBusy}
                onPress={() => void handleConfirm()}
              >
                <Text style={styles.buttonText}>
                  {confirmation?.type === "clear"
                    ? "Clear All"
                    : "Remove"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  title: {
    fontSize: 25,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 14,
    color: THEME.colors.textMuted,
    marginTop: 5,
  },

  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
  },

  clearText: {
    color: THEME.colors.error,
    fontSize: 13,
    fontWeight: "600",
  },

  scroll: {
    flex: 1,
  },

  content: {
    padding: 16,
    paddingBottom: 40,
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    flexGrow: 1,
  },

  center: {
    flex: 1,
    minHeight: 350,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },

  emptyIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: THEME.colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  emptyTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: THEME.colors.text,
    textAlign: "center",
  },

  emptyDescription: {
    color: THEME.colors.textMuted,
    fontSize: 14,
    textAlign: "center",
    lineHeight: 22,
    maxWidth: 300,
    marginBottom: 12,
  },

  primaryButton: {
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },

  summaryCard: {
    flexDirection: "row",
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    paddingVertical: 20,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    marginBottom: 18,
  },

  summaryItem: {
    flex: 1,
    alignItems: "center",
    gap: 5,
  },

  summaryNumber: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  summaryLabel: {
    fontSize: 12,
    color: THEME.colors.textMuted,
  },

  summaryDivider: {
    width: 1,
    backgroundColor: THEME.colors.border,
  },

  productCard: {
    backgroundColor: THEME.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    padding: 14,
    marginBottom: 14,
  },

  productRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },

  imageContainer: {
    width: 105,
    height: 120,
    backgroundColor: THEME.colors.background,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  productImage: {
    width: "100%",
    height: "100%",
  },

  discountBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: THEME.colors.error,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },

  discountText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },

  productInfo: {
    flex: 1,
    gap: 5,
  },

  brand: {
    color: THEME.colors.textMuted,
    fontSize: 12,
  },

  productName: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  price: {
    color: THEME.colors.primary,
    fontSize: 18,
    fontWeight: "800",
  },

  originalPrice: {
    color: THEME.colors.textMuted,
    fontSize: 12,
    textDecorationLine: "line-through",
  },

  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  ratingText: {
    fontSize: 12,
    color: THEME.colors.textMuted,
  },

  stockText: {
    fontSize: 12,
    fontWeight: "600",
  },

  heartButton: {
    padding: 4,
  },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
    marginTop: 14,
    paddingTop: 14,
  },

  removeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    padding: 10,
  },

  removeText: {
    fontSize: 13,
    color: THEME.colors.textMuted,
  },

  moveButton: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: THEME.colors.primary,
    borderRadius: 9,
    paddingVertical: 12,
  },

  disabledButton: {
    opacity: 0.5,
  },

  feedback: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    backgroundColor: THEME.colors.surface,
    borderRadius: 10,
    padding: 12,
    margin: 12,
  },

  feedbackText: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.text,
    fontWeight: "600",
  },

  errorBox: {
    alignItems: "center",
    gap: 12,
    padding: 20,
    backgroundColor: THEME.colors.surface,
    borderRadius: 12,
    marginBottom: 14,
  },

  errorText: {
    color: THEME.colors.error,
    textAlign: "center",
    fontSize: 14,
  },

  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 18,
  },

  continueText: {
    color: THEME.colors.primary,
    fontWeight: "700",
    fontSize: 14,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  modalCard: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: THEME.colors.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },

  modalIcon: {
    width: 65,
    height: 65,
    borderRadius: 33,
    backgroundColor: THEME.colors.background,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: THEME.colors.text,
    textAlign: "center",
  },

  modalDescription: {
    fontSize: 14,
    color: THEME.colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 24,
  },

  modalActions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },

  cancelButton: {
    flex: 1,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    alignItems: "center",
  },

  cancelText: {
    color: THEME.colors.text,
    fontWeight: "600",
  },

  confirmButton: {
    flex: 1,
    backgroundColor: THEME.colors.error,
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
});
