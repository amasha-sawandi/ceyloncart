
import { Ionicons } from "@expo/vector-icons";

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";

import { useCheckoutStore } from "../../store/checkoutStore";

import type {
  PaymentMethodOption,
} from "../../types/checkout";

interface PaymentMethodSelectorProps {
  onContinue: () => void;
  onBack: () => void;
}

const PAYMENT_METHODS: PaymentMethodOption[] = [
  {
    id: "cod",
    title: "Cash on Delivery",
    description: "Pay when your order arrives.",
    enabled: true,
  },
  {
    id: "card",
    title: "Credit / Debit Card",
    description: "Online payment coming soon.",
    enabled: false,
  },
];

export default function PaymentMethodSelector({
  onContinue,
  onBack,
}: PaymentMethodSelectorProps) {
  const paymentMethod = useCheckoutStore(
    (state) => state.paymentMethod
  );

  const setPaymentMethod = useCheckoutStore(
    (state) => state.setPaymentMethod
  );

  const isPlacingOrder = useCheckoutStore(
    (state) => state.isPlacingOrder
  );

  const canContinue =
    PAYMENT_METHODS.some(
      (method) =>
        method.id === paymentMethod &&
        method.enabled
    ) && !isPlacingOrder;

  return (
    <View style={styles.container}>

      {/* Header */}

      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons
            name="wallet-outline"
            size={30}
            color={THEME.colors.primary}
          />
        </View>

        <View style={styles.flexContent}>
          <Text style={styles.title}>
            Payment Method
          </Text>

          <Text style={styles.subtitle}>
            Choose how you want to pay
          </Text>
        </View>
      </View>

      {/* Payment Options */}

      {PAYMENT_METHODS.map((method) => {
        const selected =
          paymentMethod === method.id;

        return (
          <TouchableOpacity
            key={method.id}
            disabled={
              !method.enabled ||
              isPlacingOrder
            }
            activeOpacity={0.8}
            accessibilityRole="radio"
            accessibilityState={{
              checked: selected,
              disabled:
                !method.enabled ||
                isPlacingOrder,
            }}
            style={[
              styles.paymentCard,
              selected && styles.selectedCard,
              !method.enabled && styles.disabled,
            ]}
            onPress={() =>
              setPaymentMethod(method.id)
            }
          >
            <View style={styles.paymentIcon}>
              <Ionicons
                name={
                  method.id === "cod"
                    ? "cash-outline"
                    : "card-outline"
                }
                size={30}
                color={
                  method.enabled
                    ? THEME.colors.primary
                    : THEME.colors.textMuted
                }
              />
            </View>

            <View style={styles.flexContent}>
              <Text style={styles.paymentTitle}>
                {method.title}
              </Text>

              <Text style={styles.description}>
                {method.description}
              </Text>

              {!method.enabled ? (
                <View style={styles.comingSoon}>
                  <Text style={styles.comingSoonText}>
                    Coming Soon
                  </Text>
                </View>
              ) : null}
            </View>

            <Ionicons
              name={
                !method.enabled
                  ? "lock-closed-outline"
                  : selected
                    ? "radio-button-on"
                    : "radio-button-off"
              }
              size={25}
              color={
                method.enabled
                  ? THEME.colors.primary
                  : THEME.colors.textMuted
              }
            />
          </TouchableOpacity>
        );
      })}

      {/* COD Information */}

      {paymentMethod === "cod" ? (
        <View style={styles.infoCard}>
          <Ionicons
            name="information-circle-outline"
            size={25}
            color={THEME.colors.primary}
          />

          <View style={styles.flexContent}>
            <Text style={styles.infoTitle}>
              Cash on Delivery
            </Text>

            <Text style={styles.description}>
              No advance payment is required.
              Please have the order amount
              ready when your package arrives.
            </Text>
          </View>
        </View>
      ) : null}

      {/* Payment Information */}

      <View style={styles.securityCard}>
        <Ionicons
          name="shield-checkmark-outline"
          size={28}
          color={THEME.colors.primary}
        />

        <View style={styles.flexContent}>
          <Text style={styles.infoTitle}>
            Payment Information
          </Text>

          <Text style={styles.description}>
            Review your payment method and
            order total before confirming
            your purchase.
          </Text>
        </View>
      </View>

      {/* Navigation Buttons */}

      <TouchableOpacity
        disabled={!canContinue}
        style={[
          styles.primaryButton,
          !canContinue && styles.disabled,
        ]}
        onPress={onContinue}
      >
        <Text style={styles.primaryButtonText}>
          Review Order
        </Text>

        <Ionicons
          name="arrow-forward"
          size={22}
          color="#ffffff"
        />
      </TouchableOpacity>

      <TouchableOpacity
        disabled={isPlacingOrder}
        style={styles.secondaryButton}
        onPress={onBack}
      >
        <Ionicons
          name="arrow-back"
          size={20}
          color={THEME.colors.primary}
        />

        <Text style={styles.secondaryButtonText}>
          Back to Shipping Address
        </Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    gap: 18,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 5,
  },

  headerIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  flexContent: {
    flex: 1,
    gap: 5,
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 20,
  },

  paymentCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 15,
    padding: 18,
  },

  selectedCard: {
    borderColor: THEME.colors.primary,
    borderWidth: 2,
  },

  paymentIcon: {
    width: 58,
    height: 58,
    borderRadius: 14,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  paymentTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  description: {
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.textMuted,
  },

  disabled: {
    opacity: 0.5,
  },

  comingSoon: {
    alignSelf: "flex-start",
    backgroundColor: THEME.colors.background,
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginTop: 4,
  },

  comingSoonText: {
    fontSize: 11,
    fontWeight: "700",
    color: THEME.colors.textMuted,
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 13,
    padding: 16,
    gap: 12,
  },

  infoTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  securityCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 13,
    padding: 16,
    gap: 12,
  },

  primaryButton: {
    minHeight: 54,
    backgroundColor: THEME.colors.primary,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    gap: 12,
  },

  primaryButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#ffffff",
  },

  secondaryButton: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: THEME.colors.primary,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 15,
  },

  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.colors.primary,
  },
});
