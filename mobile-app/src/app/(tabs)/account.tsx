
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  Button,
  ScreenContainer,
} from "../../components/common";

import { THEME } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";

export default function AccountScreen() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <ScreenContainer>
      <Text style={styles.title}>My Account</Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Ionicons
            name="person"
            size={36}
            color={THEME.colors.primary}
          />
        </View>

        <Text style={styles.name}>
          {user?.name || "Customer"}
        </Text>

        <Text style={styles.email}>
          {user?.email || ""}
        </Text>
      </View>

      <Button
        title="Logout"
        onPress={async () => {
          await logout();
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: THEME.colors.text,
  },
  profileCard: {
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    padding: 24,
    marginTop: 20,
    marginBottom: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: THEME.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  name: {
    fontSize: 20,
    fontWeight: "700",
    color: THEME.colors.text,
  },
  email: {
    fontSize: 14,
    color: THEME.colors.textSecondary,
    marginTop: 6,
  },
});
