
import { StyleSheet, Text } from "react-native";

import { ScreenContainer } from "../../components/common";
import { THEME } from "../../constants/theme";

export default function CartScreen() {
  return (
    <ScreenContainer>
      <Text style={styles.title}>Shopping Cart</Text>

      <Text style={styles.subtitle}>
        Manage your selected products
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
