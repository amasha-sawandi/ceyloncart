
import { Ionicons } from "@expo/vector-icons";

import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";

interface WishlistFeedbackProps {
  message: string;
  success: boolean;
  onClose: () => void;
  onViewWishlist?: () => void;
}

export default function WishlistFeedback({
  message,
  success,
  onClose,
  onViewWishlist,
}: WishlistFeedbackProps) {
  const feedbackColor = success
    ? "#16a34a"
    : THEME.colors.error;

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        {
          borderColor: feedbackColor,
        },
      ]}
    >
      <Ionicons
        name={
          success
            ? "checkmark-circle"
            : "alert-circle"
        }
        size={24}
        color={feedbackColor}
      />

      <View style={styles.content}>
        <Text style={styles.message}>
          {message}
        </Text>

        {success && onViewWishlist ? (
          <TouchableOpacity
            onPress={onViewWishlist}
          >
            <Text style={styles.link}>
              View Wishlist
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <TouchableOpacity
        onPress={onClose}
        accessibilityLabel="Close message"
        style={styles.closeButton}
      >
        <Ionicons
          name="close"
          size={20}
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
    gap: 10,
    padding: 14,
    margin: 12,
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: THEME.colors.surface,
  },

  content: {
    flex: 1,
    gap: 5,
  },

  message: {
    fontSize: 13,
    fontWeight: "600",
    color: THEME.colors.text,
    lineHeight: 20,
  },

  link: {
    fontSize: 13,
    fontWeight: "700",
    color: THEME.colors.primary,
  },

  closeButton: {
    padding: 4,
  },
});
