import { Text } from "react-native";

import {
  Button,
  ScreenContainer,
} from "../../components/common";

import { useAuthStore } from "../../store/authStore";
import { THEME } from "../../constants/theme";

export default function HomeScreen() {
  const user = useAuthStore(
    (state) => state.user
  );

  const logout = useAuthStore(
    (state) => state.logout
  );

  const isLoading = useAuthStore(
    (state) => state.isLoading
  );

  const error = useAuthStore(
    (state) => state.error
  );

  return (
    <ScreenContainer>
      <Text
        style={{
          fontSize: THEME.fontSize.xxl,
          fontWeight: THEME.fontWeight.bold,
          color: THEME.colors.text,
          marginBottom: THEME.spacing.xl,
        }}
      >
        Welcome, {user?.name || "Customer"}!
      </Text>

      <Button
        title="Logout"
        loading={isLoading}
        onPress={() => {
          void logout().catch(() => {});
        }}
      />

      {error && (
        <Text style={{ color: THEME.colors.error }}>
          {error}
        </Text>
      )}
    </ScreenContainer>
  );
}