
import { Ionicons } from "@expo/vector-icons";

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";

interface CartFeedbackProps {
  message: string;
  success: boolean;
  onClose: () => void;
  onViewCart?: () => void;
}

export default function CartFeedback({
  message,
  success,
  onClose,
  onViewCart,
}: CartFeedbackProps) {
  if (!message) return null;

  const color = success
    ? "#16A34A"
    : THEME.colors.error;

  return (
    <View
      style={[
        styles.container,
        { borderColor: color },
      ]}
      accessibilityLiveRegion="polite"
    >
      <Ionicons
        name={
          success
            ? "checkmark-circle-outline"
            : "alert-circle-outline"
        }
        size={24}
        color={color}
      />

      <View style={styles.content}>
        <Text style={styles.message}>
          {message}
        </Text>

        {success && onViewCart ? (
          <TouchableOpacity onPress={onViewCart}>
            <Text style={styles.link}>
              View Cart
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        onPress={onClose}
        accessibilityLabel="Close message"
      >
        <Ionicons
          name="close"
          size={22}
          color={THEME.colors.textMuted}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    margin: 12,
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: THEME.colors.surface,
  },

  content: {
    flex: 1,
    gap: 6,
  },

  message: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  link: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },
});
