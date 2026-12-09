
import { StyleSheet, Text } from "react-native";

import { ScreenContainer } from "../../components/common";
import { THEME } from "../../constants/theme";

export default function WishlistScreen() {
  return (
    <ScreenContainer>
      <Text style={styles.title}>My Wishlist</Text>

      <Text style={styles.subtitle}>
        Save your favorite products here
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: THEME.colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    marginTop: 8,
  },
});
