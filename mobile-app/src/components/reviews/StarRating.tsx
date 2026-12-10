
import { Ionicons } from "@expo/vector-icons";

import {
  View,
  TouchableOpacity,
  StyleSheet,
} from "react-native";

interface StarRatingProps {
  rating: number;
  size?: number;
  editable?: boolean;
  onRatingChange?: (rating: number) => void;
}

export default function StarRating({
  rating,
  size = 24,
  editable = false,
  onRatingChange,
}: StarRatingProps) {
  const safeRating = Number.isFinite(rating)
    ? Math.max(0, Math.min(5, rating))
    : 0;

  return (
    <View style={styles.container}>
      {[1, 2, 3, 4, 5].map((star) => {
        const iconName =
          safeRating >= star
            ? "star"
            : safeRating >= star - 0.5
              ? "star-half"
              : "star-outline";

        const icon = (
          <Ionicons
            name={iconName}
            size={size}
            color="#EAB308"
          />
        );

        if (!editable) {
          return (
            <View key={star}>
              {icon}
            </View>
          );
        }

        return (
          <TouchableOpacity
            key={star}
            style={styles.button}
            activeOpacity={0.7}
            onPress={() => onRatingChange?.(star)}
            accessibilityRole="button"
            accessibilityLabel={`Rate ${star} out of 5 stars`}
            accessibilityState={{
              selected: safeRating === star,
            }}
          >
            {icon}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  button: {
    padding: 5,
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
