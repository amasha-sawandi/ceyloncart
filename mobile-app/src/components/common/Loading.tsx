import React from "react";
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
} from "react-native";

import { THEME } from "../../constants/theme";

interface LoadingProps {
  message?: string;
  fullScreen?: boolean;
}

export default function Loading({
  message = "Loading...",
  fullScreen = true,
}: LoadingProps) {
  return (
    <View
      style={[
        styles.container,
        fullScreen && styles.fullScreen,
      ]}
    >
      <ActivityIndicator
        size="large"
        color={THEME.colors.primary}
      />

      <Text style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: THEME.spacing.xl,
  },

  fullScreen: {
    flex: 1,
    backgroundColor: THEME.colors.background,
  },

  message: {
    marginTop: THEME.spacing.md,
    color: THEME.colors.textSecondary,
    fontSize: THEME.fontSize.md,
  },
});