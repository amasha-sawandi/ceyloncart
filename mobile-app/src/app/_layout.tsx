import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useAuthStore } from "../store/authStore";
import { THEME } from "../constants/theme";
import Loading from "../components/common/Loading";

export default function RootLayout() {
  const initialize = useAuthStore(
    (state) => state.initialize
  );

  const isInitialized = useAuthStore(
    (state) => state.isInitialized
  );

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (
      Platform.OS === "web" &&
      typeof document !== "undefined"
    ) {
      document.title =
        "CeylonCart | Shop Smart. Live Better.";
    }
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      {!isInitialized ? (
        <Loading message="Starting CeylonCart..." />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            title: "CeylonCart | Shop Smart. Live Better.",
            contentStyle: {
              backgroundColor: THEME.colors.background,
            },
          }}
        />
      )}
    </SafeAreaProvider>
  );
}
