import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import {
  SafeAreaProvider,
} from "react-native-safe-area-context";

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

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      {!isInitialized ? (
        <Loading message="Starting CeylonCart..." />
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: {
              backgroundColor:
                THEME.colors.background,
            },
          }}
        />
      )}
    </SafeAreaProvider>
  );
}