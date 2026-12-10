
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";

import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import ScreenContainer from "../../components/common/ScreenContainer";

import { THEME } from "../../constants/theme";

import { useAuthStore } from "../../store/authStore";
import { useCheckoutStore } from "../../store/checkoutStore";

import { formatPrice } from "../../utils/productUtils";

import {
  formatOrderDate,
  getPaymentMethodLabel,
  getOrderTotalQuantity,
} from "../../utils/orderUtils";

export default function OrderSuccessScreen() {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  const order = useCheckoutStore(
    (state) => state.order
  );

  const resetCheckout = useCheckoutStore(
    (state) => state.resetCheckout
  );

  const isPlacingOrder = useCheckoutStore(
    (state) => state.isPlacingOrder
  );

  const handleViewOrders = () => {
    if (isPlacingOrder) return;

    resetCheckout();

    router.replace("/orders");
  };

  const handleContinueShopping = () => {
    if (isPlacingOrder) return;

    resetCheckout();

    router.replace("/(tabs)/home");
  };

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!order) {
    return <Redirect href="/orders" />;
  }

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
      >
        <View style={styles.successIcon}>
          <Ionicons
            name="checkmark-circle"
            size={90}
            color="#16A34A"
          />
        </View>

        <Text style={styles.title}>
          Order Placed Successfully!
        </Text>

        <Text style={styles.subtitle}>
          Thank you for shopping with CeylonCart.
          Your order has been received.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            Order Confirmation
          </Text>

          <View style={styles.orderNumberBox}>
            <Text style={styles.label}>
              Order Number
            </Text>

            <Text style={styles.orderNumber}>
              {order.orderNumber}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Text style={styles.label}>
              Order Date
            </Text>

            <Text style={styles.value}>
              {formatOrderDate(order.createdAt)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>
              Total Items
            </Text>

            <Text style={styles.value}>
              {getOrderTotalQuantity(order)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>
              Payment Method
            </Text>

            <Text style={styles.value}>
              {getPaymentMethodLabel(
                order.paymentMethod
              )}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <Text style={styles.totalLabel}>
              Order Total
            </Text>

            <Text style={styles.total}>
              {formatPrice(order.total)}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="location-outline"
              size={24}
              color={THEME.colors.primary}
            />

            <Text style={styles.cardTitle}>
              Delivery Address
            </Text>
          </View>

          <Text style={styles.value}>
            {order.shippingAddress.fullName}
          </Text>

          <Text style={styles.address}>
            {order.shippingAddress.phone}
          </Text>

          <Text style={styles.address}>
            {[
              order.shippingAddress.addressLine1,
              order.shippingAddress.addressLine2,
              order.shippingAddress.city,
              order.shippingAddress.district,
              order.shippingAddress.province,
              order.shippingAddress.postalCode,
              order.shippingAddress.country,
            ]
              .filter(Boolean)
              .join(", ")}
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Ionicons
            name="information-circle-outline"
            size={26}
            color={THEME.colors.primary}
          />

          <Text style={styles.infoText}>
            You can check your order status
            and delivery updates from the
            My Orders section.
          </Text>
        </View>

        <TouchableOpacity
          disabled={isPlacingOrder}
          style={[
            styles.primaryButton,
            isPlacingOrder && styles.disabled,
          ]}
          onPress={handleViewOrders}
        >
          <Ionicons
            name="receipt-outline"
            size={22}
            color="#FFFFFF"
          />

          <Text style={styles.primaryButtonText}>
            View My Orders
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={isPlacingOrder}
          style={[
            styles.secondaryButton,
            isPlacingOrder && styles.disabled,
          ]}
          onPress={handleContinueShopping}
        >
          <Ionicons
            name="bag-handle-outline"
            size={22}
            color={THEME.colors.primary}
          />

          <Text style={styles.secondaryButtonText}>
            Continue Shopping
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Thank you for choosing CeylonCart
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    maxWidth: 550,
    alignSelf: "center",
    alignItems: "center",
    padding: 20,
    gap: 20,
  },

  successIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
  },

  title: {
    fontSize: 27,
    fontWeight: "900",
    textAlign: "center",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 14,
    lineHeight: 23,
    textAlign: "center",
    color: THEME.colors.textMuted,
  },

  card: {
    width: "100%",
    padding: 20,
    borderRadius: 16,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    gap: 15,
  },

  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  orderNumberBox: {
    backgroundColor: THEME.colors.background,
    borderRadius: 12,
    padding: 16,
    gap: 7,
  },

  orderNumber: {
    fontSize: 21,
    fontWeight: "800",
    color: THEME.colors.primary,
  },

  label: {
    fontSize: 13,
    color: THEME.colors.textMuted,
  },

  value: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.text,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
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

  total: {
    fontSize: 22,
    fontWeight: "900",
    color: THEME.colors.primary,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  address: {
    fontSize: 14,
    lineHeight: 22,
    color: THEME.colors.textMuted,
  },

  infoCard: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    backgroundColor: THEME.colors.surface,
    padding: 16,
  },

  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 21,
    color: THEME.colors.textMuted,
  },

  primaryButton: {
    width: "100%",
    minHeight: 54,
    borderRadius: 12,
    backgroundColor: THEME.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  primaryButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  secondaryButton: {
    width: "100%",
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  disabled: {
    opacity: 0.5,
  },

  footer: {
    fontSize: 12,
    color: THEME.colors.textMuted,
    textAlign: "center",
  },
});
