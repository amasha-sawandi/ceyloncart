import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useEffect } from "react";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";

import ScreenContainer from "../components/common/ScreenContainer";

import PaymentMethodSelector from "../components/checkout/PaymentMethodSelector";
import ShippingAddressForm from "../components/checkout/ShippingAddressForm";

import { THEME } from "../constants/theme";

import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import { useCheckoutStore } from "../store/checkoutStore";

import { formatPrice } from "../utils/productUtils";

const SHIPPING_FEE_PER_SELLER = 350;
// Enable only after backend verification.
const ORDER_SUBMISSION_ENABLED: boolean = true;
const STEPS = [
  { id: "address", label: "Address" },
  { id: "payment", label: "Payment" },
  { id: "review", label: "Review" },
];

export default function CheckoutScreen() {
  const { width } = useWindowDimensions();

  const isDesktop = width >= 900;

  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const items = useCartStore(
    (state) => state.items
  );

  const summary = useCartStore(
    (state) => state.summary
  );

  const isCartLoading = useCartStore(
    (state) => state.isLoading
  );

  const isCartInitialized = useCartStore(
    (state) => state.isInitialized
  );

  const cartError = useCartStore(
    (state) => state.error
  );

  const fetchCart = useCartStore(
    (state) => state.fetchCart
  );

  const shippingAddress = useCheckoutStore(
    (state) => state.shippingAddress
  );

  const paymentMethod = useCheckoutStore(
    (state) => state.paymentMethod
  );

  const notes = useCheckoutStore(
    (state) => state.notes
  );

  const currentStep = useCheckoutStore(
    (state) => state.currentStep
  );

  const order = useCheckoutStore(
    (state) => state.order
  );

  const isPlacingOrder = useCheckoutStore(
    (state) => state.isPlacingOrder
  );

  const requiresOrderVerification =
    useCheckoutStore(
      (state) =>
        state.requiresOrderVerification
    );

  const error = useCheckoutStore(
    (state) => state.error
  );

  const setCurrentStep = useCheckoutStore(
    (state) => state.setCurrentStep
  );


  const placeOrder = useCheckoutStore(
    (state) => state.placeOrder
  );

  const clearError = useCheckoutStore(
    (state) => state.clearError
  );


  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, fetchCart]);

  // Calculate Seller Groups

  const sellerIds = new Set<string>();

  items.forEach((item) => {
    const seller = item.product?.seller;

    if (typeof seller === "string") {
      sellerIds.add(seller);
    } else if (seller?._id) {
      sellerIds.add(seller._id);
    }
  });

  const totalSellers = sellerIds.size;

  const hasUnknownSeller = items.some(
    (item) => {
      const seller = item.product?.seller;

      return typeof seller === "string"
        ? !seller
        : !seller?._id;
    }
  );

  const shippingFee =
    totalSellers * SHIPPING_FEE_PER_SELLER;

  const grandTotal =
    summary.subtotal + shippingFee;

  const currentStepIndex = STEPS.findIndex(
    (step) => step.id === currentStep
  );

  // Handle Back Navigation

  const handleBack = () => {
    if (isPlacingOrder) return;

    clearError();

    if (currentStep === "review") {
      setCurrentStep("payment");
      return;
    }

    if (currentStep === "payment") {
      setCurrentStep("address");
      return;
    }

    router.replace("/(tabs)/cart");
  };

  // Continue to Payment

  const handleContinueToPayment = () => {
    clearError();
    setCurrentStep("payment");
  };

  // Continue to Review

  const handleContinueToReview = () => {
    if (paymentMethod !== "cod") return;

    clearError();
    setCurrentStep("review");
  };

  // Place Order

  const handlePlaceOrder = async () => {
    if (
      !ORDER_SUBMISSION_ENABLED ||
      isPlacingOrder ||
      requiresOrderVerification ||
      hasUnknownSeller
    ) {
      return;
    }

    await placeOrder();
  };

  // Authentication Guard

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  // Order Success

  if (order && currentStep === "success") {
    return <Redirect href="/orders/success" />;
  }

  // Loading State

  if (
    isCartLoading ||
    !isCartInitialized
  ) {
    return (
      <ScreenContainer>
        <View style={styles.centerContainer}>
          <ActivityIndicator
            size="large"
            color={THEME.colors.primary}
          />

          <Text style={styles.centerText}>
            Preparing your checkout...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  // Cart Error

  if (cartError) {
    return (
      <ScreenContainer>
        <View style={styles.centerContainer}>
          <Ionicons
            name="alert-circle-outline"
            size={65}
            color={THEME.colors.error}
          />

          <Text style={styles.emptyTitle}>
            Unable to Load Checkout
          </Text>

          <Text style={styles.centerText}>
            {cartError}
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => fetchCart()}
          >
            <Text style={styles.primaryButtonText}>
              Try Again
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              router.replace("/(tabs)/cart")
            }
          >
            <Text style={styles.linkText}>
              Back to Cart
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  // Empty Cart

  if (
    items.length === 0 &&
    !requiresOrderVerification
  ) {
    return (
      <ScreenContainer>
        <View style={styles.centerContainer}>
          <Ionicons
            name="cart-outline"
            size={75}
            color={THEME.colors.textMuted}
          />

          <Text style={styles.emptyTitle}>
            Your Cart is Empty
          </Text>

          <Text style={styles.centerText}>
            Add products before proceeding
            to checkout.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() =>
              router.replace("/(tabs)/home")
            }
          >
            <Text style={styles.primaryButtonText}>
              Explore Products
            </Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer padded={false}>

      {/* Checkout Header */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          disabled={isPlacingOrder}
          accessibilityLabel="Go back"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={THEME.colors.text}
          />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>
            Checkout
          </Text>

          <Text style={styles.headerSubtitle}>
            Complete your purchase
          </Text>
        </View>

        <Ionicons
          name="lock-closed-outline"
          size={25}
          color={THEME.colors.primary}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >

        {/* Checkout Progress */}

        <View style={styles.stepContainer}>
          {STEPS.map((step, index) => {
            const active =
              index === currentStepIndex;

            const completed =
              index < currentStepIndex;

            return (
              <View
                key={step.id}
                style={styles.stepItem}
              >
                <View
                  style={[
                    styles.stepCircle,
                    (active || completed) &&
                      styles.stepCircleActive,
                  ]}
                >
                  {completed ? (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color="#ffffff"
                    />
                  ) : (
                    <Text
                      style={[
                        styles.stepNumber,
                        active &&
                          styles.stepNumberActive,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>

                <Text
                  style={[
                    styles.stepLabel,
                    active &&
                      styles.stepLabelActive,
                  ]}
                >
                  {step.label}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Checkout Error */}

        {error ? (
          <View style={styles.errorCard}>
            <Ionicons
              name="alert-circle-outline"
              size={24}
              color={THEME.colors.error}
            />

            <Text style={styles.errorText}>
              {error}
            </Text>
          </View>
        ) : null}

        {requiresOrderVerification ? (
          <View style={styles.errorCard}>
            <Ionicons
              name="information-circle-outline"
              size={24}
              color={THEME.colors.error}
            />

            <Text style={styles.errorText}>
              Your previous order request could
              not be confirmed. Check your order
              history before submitting another
              order.
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.checkoutLayout,
            isDesktop &&
              styles.desktopLayout,
          ]}
        >

          {/* Main Checkout Content */}

          <View style={styles.mainContent}>

            {/* Step 1 - Shipping Address */}

            {currentStep === "address" ? (
              <ShippingAddressForm
                onContinue={
                  handleContinueToPayment
                }
              />
            ) : null}

            {/* Step 2 - Payment Method */}

            {currentStep === "payment" ? (
              <PaymentMethodSelector onContinue={handleContinueToReview} onBack={handleBack} />
            ) : null}

            {/* Step 3 - Order Review */}

            {currentStep === "review" ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Review Your Order
                </Text>

                <Text style={styles.mutedText}>
                  Confirm your details before
                  placing the order.
                </Text>

                {/* Shipping Address Review */}

                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Ionicons
                      name="location-outline"
                      size={23}
                      color={THEME.colors.primary}
                    />

                    <Text style={styles.cardTitle}>
                      Shipping Address
                    </Text>

                    <TouchableOpacity
                      disabled={isPlacingOrder}
                      onPress={() =>
                        setCurrentStep("address")
                      }
                    >
                      <Text style={styles.linkText}>
                        Edit
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.customerName}>
                    {shippingAddress.fullName}
                  </Text>

                  <Text style={styles.addressText}>
                    {shippingAddress.phone}
                  </Text>

                  <Text style={styles.addressText}>
                    {[
                      shippingAddress.addressLine1,
                      shippingAddress.addressLine2,
                      shippingAddress.city,
                      shippingAddress.district,
                      shippingAddress.province,
                      shippingAddress.postalCode,
                      shippingAddress.country,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>
                </View>

                {/* Payment Review */}

                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Ionicons
                      name="wallet-outline"
                      size={23}
                      color={THEME.colors.primary}
                    />

                    <Text style={styles.cardTitle}>
                      Payment Method
                    </Text>

                    <TouchableOpacity
                      disabled={isPlacingOrder}
                      onPress={() =>
                        setCurrentStep("payment")
                      }
                    >
                      <Text style={styles.linkText}>
                        Edit
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.addressText}>
                    Cash on Delivery
                  </Text>
                </View>

                {/* Products Review */}

                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Ionicons
                      name="bag-handle-outline"
                      size={23}
                      color={THEME.colors.primary}
                    />

                    <Text style={styles.cardTitle}>
                      Order Items
                    </Text>
                  </View>

                  {items.map((item) => {
                    const product = item.product;

                    if (!product) return null;

                    const price =
                      product.discountPrice &&
                      product.discountPrice > 0 &&
                      product.discountPrice <
                        product.price
                        ? product.discountPrice
                        : product.price;

                    return (
                      <View
                        key={product._id}
                        style={styles.productRow}
                      >
                        <View
                          style={
                            styles.flexContent
                          }
                        >
                          <Text
                            style={
                              styles.productName
                            }
                          >
                            {product.name}
                          </Text>

                          <Text
                            style={
                              styles.mutedText
                            }
                          >
                            Quantity: {item.quantity}
                          </Text>
                        </View>

                        <Text
                          style={
                            styles.summaryValue
                          }
                        >
                          {formatPrice(
                            price * item.quantity
                          )}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                {/* Delivery Notes Review */}

                {notes.trim() ? (
                  <View style={styles.card}>
                    <Text style={styles.cardTitle}>
                      Delivery Notes
                    </Text>

                    <Text style={styles.addressText}>
                      {notes}
                    </Text>
                  </View>
                ) : null}

                {/* Place Order */}
                {!ORDER_SUBMISSION_ENABLED && <Text style={styles.mutedText}>Order submission is awaiting API verification.</Text>}

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    (
                      !ORDER_SUBMISSION_ENABLED ||
                      isPlacingOrder ||
                      requiresOrderVerification ||
                      hasUnknownSeller
                    ) && styles.disabled,
                  ]}
                  disabled={
                    !ORDER_SUBMISSION_ENABLED ||
                    isPlacingOrder ||
                    requiresOrderVerification ||
                    hasUnknownSeller
                  }
                  onPress={handlePlaceOrder}
                >
                  {isPlacingOrder ? (
                    <ActivityIndicator
                      color="#ffffff"
                    />
                  ) : (
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={23}
                      color="#ffffff"
                    />
                  )}

                  <Text
                    style={
                      styles.primaryButtonText
                    }
                  >
                    {isPlacingOrder
                      ? "Placing Order..."
                      : "Place Order"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          {/* Order Summary */}

          <View
            style={[
              styles.summaryContainer,
              isDesktop &&
                styles.desktopSummary,
            ]}
          >
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons
                  name="receipt-outline"
                  size={24}
                  color={THEME.colors.primary}
                />

                <Text style={styles.cardTitle}>
                  Order Summary
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.mutedText}>
                  Products
                </Text>

                <Text style={styles.summaryValue}>
                  {summary.totalItems}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.mutedText}>
                  Total Quantity
                </Text>

                <Text style={styles.summaryValue}>
                  {summary.totalQuantity}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.mutedText}>
                  Sellers
                </Text>

                <Text style={styles.summaryValue}>
                  {totalSellers}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.mutedText}>
                  Subtotal
                </Text>

                <Text style={styles.summaryValue}>
                  {formatPrice(summary.subtotal)}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.mutedText}>
                  Estimated Delivery Fee
                </Text>

                <Text style={styles.summaryValue}>
                  {hasUnknownSeller
                    ? "Unavailable"
                    : formatPrice(shippingFee)}
                </Text>
              </View>

              {summary.totalDiscount > 0 ? (
                <View style={styles.summaryRow}>
                  <Text style={styles.mutedText}>
                    Total Savings
                  </Text>

                  <Text style={styles.savingsText}>
                    {formatPrice(
                      summary.totalDiscount
                    )}
                  </Text>
                </View>
              ) : null}

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.totalLabel}>
                  Estimated Total
                </Text>

                <Text style={styles.grandTotal}>
                  {hasUnknownSeller
                    ? "Unavailable"
                    : formatPrice(grandTotal)}
                </Text>
              </View>

              <Text style={styles.smallText}>
                Final prices and delivery charges
                are confirmed by the server.
              </Text>

              {hasUnknownSeller ? (
                <Text style={styles.errorText}>
                  Seller information is missing.
                  Please refresh your cart.
                </Text>
              ) : null}
            </View>

            <View style={styles.securityCard}>
              <Ionicons
                name="shield-checkmark-outline"
                size={30}
                color={THEME.colors.primary}
              />

              <View style={styles.flexContent}>
                <Text style={styles.cardTitle}>
                  Checkout Information
                </Text>

                <Text style={styles.mutedText}>
                  Review your delivery details
                  and order total before confirming.
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Text style={styles.footerText}>
          CeylonCart • Checkout
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 14,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: THEME.colors.background,
  },

  headerContent: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  headerSubtitle: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    marginTop: 3,
  },

  scrollContent: {
    padding: 18,
    gap: 20,
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
  },

  stepContainer: {
    flexDirection: "row",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 16,
    padding: 20,
  },

  stepItem: {
    flex: 1,
    alignItems: "center",
    gap: 9,
  },

  stepCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  stepCircleActive: {
    backgroundColor: THEME.colors.primary,
    borderColor: THEME.colors.primary,
  },

  stepNumber: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.textMuted,
  },

  stepNumberActive: {
    color: "#ffffff",
  },

  stepLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: THEME.colors.textMuted,
  },

  stepLabelActive: {
    color: THEME.colors.primary,
    fontWeight: "800",
  },

  checkoutLayout: {
    gap: 20,
  },

  desktopLayout: {
    flexDirection: "row",
    alignItems: "flex-start",
  },

  mainContent: {
    flex: 1,
    minWidth: 0,
  },

  section: {
    gap: 16,
  },

  sectionTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  card: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 15,
    padding: 18,
    gap: 15,
  },

  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  mutedText: {
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.textMuted,
  },

  paymentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 14,
    padding: 18,
  },

  selectedCard: {
    borderColor: THEME.colors.primary,
    borderWidth: 2,
  },

  paymentIcon: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  flexContent: {
    flex: 1,
    gap: 5,
  },

  primaryButton: {
    minHeight: 54,
    borderRadius: 11,
    backgroundColor: THEME.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 10,
  },

  primaryButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#ffffff",
  },

  disabled: {
    opacity: 0.5,
  },

  customerName: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  addressText: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.text,
  },

  linkText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  productRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
    paddingVertical: 12,
    gap: 12,
  },

  productName: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  summaryContainer: {
    gap: 16,
  },

  desktopSummary: {
    width: 340,
  },

  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },

  summaryValue: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  divider: {
    height: 1,
    backgroundColor: THEME.colors.border,
  },

  totalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  grandTotal: {
    fontSize: 20,
    fontWeight: "900",
    color: THEME.colors.primary,
  },

  savingsText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#16a34a",
  },

  smallText: {
    fontSize: 11,
    lineHeight: 17,
    color: THEME.colors.textMuted,
  },

  securityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 17,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
  },

  errorCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: THEME.colors.error,
    backgroundColor: THEME.colors.surface,
    borderRadius: 12,
    padding: 15,
    gap: 12,
  },

  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.error,
  },

  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 18,
  },

  centerText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    color: THEME.colors.textMuted,
  },

  emptyTitle: {
    fontSize: 23,
    fontWeight: "800",
    textAlign: "center",
    color: THEME.colors.text,
  },

  successIcon: {
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },

  successTitle: {
    fontSize: 25,
    fontWeight: "900",
    textAlign: "center",
    color: THEME.colors.text,
  },

  successCard: {
    width: "100%",
    maxWidth: 450,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 15,
    padding: 20,
    gap: 15,
  },

  orderNumber: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  footerText: {
    textAlign: "center",
    fontSize: 12,
    color: THEME.colors.textMuted,
    paddingVertical: 15,
  },
});
