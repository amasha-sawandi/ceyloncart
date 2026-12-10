import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";

import {
  useCallback,
  useState,
} from "react";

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
import CartFeedback from "../../components/common/CartFeedback";

import { THEME } from "../../constants/theme";
import { useCheckoutStore } from "../../store/checkoutStore";
import { useCartStore } from "../../store/cartStore";

import {
  formatPrice,
  getProductImage,
  getProductPrice,
} from "../../utils/productUtils";

import {
  isCartItemAvailable,
  canIncreaseQuantity,
} from "../../utils/cartUtils";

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

export default function CartScreen() {
  // Shopping Cart Store
  const items = useCartStore(
    (state) => state.items
  );

  const summary = useCartStore(
    (state) => state.summary
  );

  const isLoading = useCartStore(
    (state) => state.isLoading
  );

  const isUpdating = useCartStore(
    (state) => state.isUpdating
  );

  const isInitialized = useCartStore(
    (state) => state.isInitialized
  );

  const error = useCartStore(
    (state) => state.error
  );

  const fetchCart = useCartStore(
    (state) => state.fetchCart
  );

  const updateQuantity = useCartStore(
    (state) => state.updateQuantity
  );

  const removeFromCart = useCartStore(
    (state) => state.removeFromCart
  );

  const clearCart = useCartStore(
    (state) => state.clearCart
  );

  // Local States
  const [refreshing, setRefreshing] =
    useState(false);

  const [confirmation, setConfirmation] =
    useState<ConfirmationAction>(null);

  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const [activeProductId, setActiveProductId] =
    useState<string | null>(null);

  const busy = isLoading || isUpdating;

  // Load Cart Whenever Screen Opens
  useFocusEffect(
    useCallback(() => {
      void fetchCart();
    }, [fetchCart])
  );

  // Refresh Shopping Cart
  const handleRefresh = async () => {
    if (busy) return;

    setRefreshing(true);
    setFeedback(null);

    try {
      await fetchCart();
    } finally {
      setRefreshing(false);
    }
  };

  // Update Product Quantity
  const handleUpdateQuantity = async (
    productId: string,
    quantity: number
  ) => {
    const state = useCartStore.getState();

    if (
      state.isLoading ||
      state.isUpdating ||
      quantity < 1 ||
      !Number.isInteger(quantity)
    ) {
      return;
    }

    const item = state.items.find(
      (entry) => entry.product._id === productId
    );

    if (!item) return;

    if (
      quantity > item.quantity &&
      (!canIncreaseQuantity(item) ||
        quantity > item.product.stock)
    ) {
      return;
    }

    setFeedback(null);
    setActiveProductId(productId);

    try {
      const success = await updateQuantity(
        productId,
        quantity
      );

      if (!success) {
        setFeedback({
          success: false,
          message:
            useCartStore.getState().error ||
            "Unable to update quantity.",
        });
      }
    } finally {
      setActiveProductId(null);
    }
  };

  // Open Remove Product Confirmation
  const handleRemovePress = (
    productId: string,
    productName: string
  ) => {
    if (busy) return;

    setConfirmation({
      type: "remove",
      productId,
      productName,
    });
  };

  // Open Clear Cart Confirmation
  const handleClearPress = () => {
    if (busy || items.length === 0) return;

    setConfirmation({
      type: "clear",
    });
  };

  // Execute Confirmed Action
  const handleConfirmAction = async () => {
    const state = useCartStore.getState();

    if (
      !confirmation ||
      state.isLoading ||
      state.isUpdating
    ) {
      return;
    }

    const action = confirmation;

    setConfirmation(null);
    setFeedback(null);

    let success = false;

    if (action.type === "remove") {
      setActiveProductId(action.productId);

      try {
        success = await removeFromCart(
          action.productId
        );
      } finally {
        setActiveProductId(null);
      }
    } else {
      success = await clearCart();
    }

    setFeedback({
      success,
      message: success
        ? action.type === "remove"
          ? "Product removed from your cart."
          : "Your shopping cart has been cleared."
        : useCartStore.getState().error ||
          "Unable to update your cart.",
    });
  };

  // Check Product Availability
  const hasUnavailableItems = items.some(
    (item) => !isCartItemAvailable(item)
  );

  const canCheckout = isInitialized && !busy && !error && items.length > 0 && !hasUnavailableItems;

  const handleCheckout = () => {
    const cart = useCartStore.getState();
    const checkout = useCheckoutStore.getState();
    if (checkout.isPlacingOrder) return;
    if (checkout.requiresOrderVerification) {
      router.push("/orders");
      return;
    }
    if (!cart.isInitialized || cart.isLoading || cart.isUpdating || cart.error || !cart.items.length || cart.items.some(item => !isCartItemAvailable(item))) return;
    checkout.resetCheckout();
    router.push("/checkout");
  };

  return (
    <ScreenContainer padded={false}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.title}>
            My Cart
          </Text>

          <Text style={styles.subtitle}>
            {summary.totalQuantity} items in your cart
          </Text>
        </View>

        {items.length > 0 ? (
          <TouchableOpacity
            style={[
              styles.clearButton,
              busy && styles.disabled,
            ]}
            disabled={busy}
            onPress={handleClearPress}
            accessibilityLabel="Clear shopping cart"
          >
            <Ionicons
              name="trash-outline"
              size={22}
              color={THEME.colors.error}
            />

            <Text style={styles.clearButtonText}>
              Clear
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Cart Feedback */}
      {feedback ? (
        <CartFeedback
          message={feedback.message}
          success={feedback.success}
          onClose={() => setFeedback(null)}
        />
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={THEME.colors.primary}
            colors={[THEME.colors.primary]}
          />
        }
      >
        <View style={styles.page}>

          {/* API Error */}
          {error && !feedback ? (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={24}
                color={THEME.colors.error}
              />

              <Text style={styles.errorText}>
                {error}
              </Text>

              <TouchableOpacity
                disabled={busy}
                onPress={() => void handleRefresh()}
              >
                <Text style={styles.linkText}>
                  Retry
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Loading State */}
          {isLoading && !isInitialized ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator
                size="large"
                color={THEME.colors.primary}
              />

              <Text style={styles.stateText}>
                Loading your shopping cart...
              </Text>
            </View>
          ) : !isInitialized ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateText}>
                Unable to load your cart.
              </Text>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => void handleRefresh()}
                disabled={busy}
              >
                <Text style={styles.primaryButtonText}>
                  Try Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : items.length === 0 ? (

            /* Empty Shopping Cart */
            <View style={styles.stateContainer}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="cart-outline"
                  size={65}
                  color={THEME.colors.primary}
                />
              </View>

              <Text style={styles.emptyTitle}>
                Your cart is empty
              </Text>

              <Text style={styles.stateText}>
                Discover amazing products and add
                your favourites to your cart.
              </Text>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push("/home")}
              >
                <Text style={styles.primaryButtonText}>
                  Start Shopping
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            </View>
          ) : (
            <>

              {/* Cart Products */}
              <Text style={styles.sectionTitle}>
                Shopping Bag ({summary.totalItems})
              </Text>

              {items.map((item) => {
                const product = item.product;
                const image = getProductImage(product);
                const price = getProductPrice(product);

                const available =
                  isCartItemAvailable(item);

                const updatingThisItem =
                  isUpdating &&
                  activeProductId === product._id;

                return (
                  <View
                    key={item._id || product._id}
                    style={styles.cartCard}
                  >

                    {/* Product Image */}
                    <TouchableOpacity
                      style={styles.imageContainer}
                      onPress={() =>
                        router.push({
                          pathname:
                            "/product/[id]" as never,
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
                          size={35}
                          color={THEME.colors.textMuted}
                        />
                      )}
                    </TouchableOpacity>

                    {/* Product Information */}
                    <View style={styles.productContent}>
                      <View style={styles.productHeader}>
                        <Text
                          style={styles.productName}
                          numberOfLines={2}
                        >
                          {product.name}
                        </Text>

                        <TouchableOpacity
                          disabled={busy}
                          onPress={() =>
                            handleRemovePress(
                              product._id,
                              product.name
                            )
                          }
                          accessibilityLabel={
                            `Remove ${product.name}`
                          }
                        >
                          <Ionicons
                            name="trash-outline"
                            size={20}
                            color={THEME.colors.error}
                          />
                        </TouchableOpacity>
                      </View>

                      {product.brand ? (
                        <Text style={styles.brand}>
                          {product.brand}
                        </Text>
                      ) : null}

                      <Text style={styles.productPrice}>
                        {formatPrice(price)}
                      </Text>

                      <Text
                        style={[
                          styles.stockText,
                          {
                            color: available
                              ? "#16A34A"
                              : THEME.colors.error,
                          },
                        ]}
                      >
                        {available
                          ? "In Stock"
                          : "Unavailable or insufficient stock"}
                      </Text>

                      {/* Quantity Controls */}
                      <View style={styles.quantityRow}>
                        <View style={styles.quantityControl}>

                          {/* Decrease Quantity */}
                          <TouchableOpacity
                            style={[
                              styles.quantityButton,
                              (busy ||
                                item.quantity <= 1) &&
                                styles.disabled,
                            ]}
                            disabled={
                              busy ||
                              item.quantity <= 1
                            }
                            onPress={() =>
                              void handleUpdateQuantity(
                                product._id,
                                item.quantity - 1
                              )
                            }
                            accessibilityLabel="Decrease quantity"
                          >
                            <Ionicons
                              name="remove"
                              size={20}
                              color={THEME.colors.text}
                            />
                          </TouchableOpacity>

                          {updatingThisItem ? (
                            <ActivityIndicator
                              size="small"
                              color={THEME.colors.primary}
                            />
                          ) : (
                            <Text style={styles.quantityText}>
                              {item.quantity}
                            </Text>
                          )}

                          {/* Increase Quantity */}
                          <TouchableOpacity
                            style={[
                              styles.quantityButton,
                              (busy ||
                                !canIncreaseQuantity(item)) &&
                                styles.disabled,
                            ]}
                            disabled={
                              busy ||
                              !canIncreaseQuantity(item)
                            }
                            onPress={() =>
                              void handleUpdateQuantity(
                                product._id,
                                item.quantity + 1
                              )
                            }
                            accessibilityLabel="Increase quantity"
                          >
                            <Ionicons
                              name="add"
                              size={20}
                              color={THEME.colors.text}
                            />
                          </TouchableOpacity>
                        </View>

                        {/* Item Total */}
                        <Text style={styles.itemTotal}>
                          {formatPrice(
                            price * item.quantity
                          )}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}

              {/* Stock Availability Warning */}
              {hasUnavailableItems ? (
                <View style={styles.warningContainer}>
                  <Ionicons
                    name="warning-outline"
                    size={24}
                    color="#B45309"
                  />

                  <Text style={styles.warningText}>
                    Some products are unavailable or
                    exceed the available stock.
                    Please update or remove them
                    before checkout.
                  </Text>
                </View>
              ) : null}

              {/* Order Summary */}
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>
                  Order Summary
                </Text>

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Total Products
                  </Text>

                  <Text style={styles.summaryValue}>
                    {summary.totalItems}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Total Quantity
                  </Text>

                  <Text style={styles.summaryValue}>
                    {summary.totalQuantity}
                  </Text>
                </View>

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Subtotal
                  </Text>

                  <Text style={styles.summaryValue}>
                    {formatPrice(summary.subtotal)}
                  </Text>
                </View>

                {summary.totalDiscount > 0 ? (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      You Save
                    </Text>

                    <Text style={styles.savingsText}>
                      {formatPrice(
                        summary.totalDiscount
                      )}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Delivery Fee
                  </Text>

                  <Text style={styles.summaryValue}>
                    At checkout
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.summaryRow}>
                  <Text style={styles.totalLabel}>
                    Estimated Total
                  </Text>

                  <Text style={styles.totalPrice}>
                    {formatPrice(summary.subtotal)}
                  </Text>
                </View>

                <Text style={styles.summaryNote}>
                  Delivery charges will be calculated
                  during checkout.
                </Text>
              </View>

              {/* Continue Shopping */}
              <TouchableOpacity
                style={styles.continueButton}
                onPress={() => router.push("/home")}
              >
                <Ionicons
                  name="arrow-back"
                  size={18}
                  color={THEME.colors.primary}
                />

                <Text style={styles.linkText}>
                  Continue Shopping
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>

      {/* Checkout Bottom Bar */}
      {items.length > 0 ? (
        <View style={styles.bottomBar}>
          <View style={styles.bottomTotal}>
            <Text style={styles.summaryLabel}>
              Subtotal
            </Text>

            <Text style={styles.totalPrice}>
              {formatPrice(summary.subtotal)}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.checkoutButton,
              !canCheckout && styles.disabled,
            ]}
            disabled={!canCheckout}
            onPress={handleCheckout}
          >
            <Text style={styles.primaryButtonText}>
              Checkout
            </Text>

            <Ionicons
              name="arrow-forward"
              size={20}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Confirmation Modal */}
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
                size={35}
                color={THEME.colors.error}
              />
            </View>

            <Text style={styles.modalTitle}>
              {confirmation?.type === "clear"
                ? "Clear Shopping Cart?"
                : "Remove Product?"}
            </Text>

            <Text style={styles.modalDescription}>
              {confirmation?.type === "clear"
                ? "Are you sure you want to remove all products from your shopping cart?"
                : confirmation?.type === "remove"
                  ? `Are you sure you want to remove ${confirmation.productName} from your cart?`
                  : ""}
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setConfirmation(null)}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dangerButton}
                disabled={busy}
                onPress={() =>
                  void handleConfirmAction()
                }
              >
                <Text style={styles.primaryButtonText}>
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
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },

  headerContent: {
    flex: 1,
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
    marginTop: 5,
  },

  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 10,
  },

  clearButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.error,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },

  page: {
    width: "100%",
    maxWidth: 900,
    alignSelf: "center",
    padding: 16,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
    marginBottom: 18,
  },

  cartCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },

  imageContainer: {
    width: 95,
    height: 110,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  productImage: {
    width: "100%",
    height: "100%",
  },

  productContent: {
    flex: 1,
    minWidth: 0,
    gap: 7,
  },

  productHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },

  productName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  brand: {
    fontSize: 12,
    color: THEME.colors.textMuted,
  },

  productPrice: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  stockText: {
    fontSize: 11,
    fontWeight: "600",
  },

  quantityRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 6,
  },

  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  quantityButton: {
    width: 30,
    height: 30,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },

  quantityText: {
    minWidth: 20,
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  itemTotal: {
    fontSize: 14,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  summaryCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 18,
    marginTop: 12,
  },

  summaryTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
    marginBottom: 20,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 15,
  },

  summaryLabel: {
    fontSize: 13,
    color: THEME.colors.textSecondary,
  },

  summaryValue: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  savingsText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#16A34A",
  },

  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
    marginBottom: 18,
  },

  totalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  totalPrice: {
    fontSize: 19,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  summaryNote: {
    fontSize: 12,
    lineHeight: 18,
    color: THEME.colors.textMuted,
  },

  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 22,
  },

  linkText: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    backgroundColor: THEME.colors.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.border,
  },

  bottomTotal: {
    flex: 1,
    gap: 5,
  },

  checkoutButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 10,
    backgroundColor: THEME.colors.primary,
  },

  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: THEME.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 10,
  },

  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  disabled: {
    opacity: 0.45,
  },

  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingVertical: 80,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: THEME.colors.text,
    textAlign: "center",
  },

  stateText: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.textSecondary,
    textAlign: "center",
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    borderRadius: 10,
    padding: 14,
    marginBottom: 18,
  },

  errorText: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.error,
  },

  warningContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FCD34D",
    borderRadius: 10,
    padding: 14,
    marginBottom: 14,
  },

  warningText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 19,
    color: "#92400E",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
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
    width: 75,
    height: 75,
    borderRadius: 38,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  modalTitle: {
    fontSize: 21,
    fontWeight: "800",
    color: THEME.colors.text,
    textAlign: "center",
  },

  modalDescription: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.textSecondary,
    textAlign: "center",
    marginTop: 12,
    marginBottom: 24,
  },

  modalActions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },

  cancelButton: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  cancelButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  dangerButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    backgroundColor: THEME.colors.error,
    alignItems: "center",
    justifyContent: "center",
  },
});
