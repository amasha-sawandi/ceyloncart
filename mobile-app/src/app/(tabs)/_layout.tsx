import { Tabs, Redirect } from "expo-router";

import { useAuthStore } from "../../store/authStore";
import { THEME } from "../../constants/theme";

export default function TabsLayout() {
  const isAuthenticated = useAuthStore(
    (state) => state.isAuthenticated
  );

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor:
          THEME.colors.primary,

        tabBarInactiveTintColor:
          THEME.colors.textMuted,

        tabBarStyle: {
          backgroundColor:
            THEME.colors.surface,

          borderTopColor:
            THEME.colors.border,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
        }}
      />
    </Tabs>
  );
}