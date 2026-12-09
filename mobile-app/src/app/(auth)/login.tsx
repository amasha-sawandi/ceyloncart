import { useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";

import { router } from "expo-router";

import {
  Button,
  Input,
  ScreenContainer,
} from "../../components/common";

import { THEME } from "../../constants/theme";
import { useAuthStore } from "../../store/authStore";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [emailError, setEmailError] =
    useState("");

  const [passwordError, setPasswordError] =
    useState("");

  const login = useAuthStore(
    (state) => state.login
  );

  const isLoading = useAuthStore(
    (state) => state.isLoading
  );

  const error = useAuthStore(
    (state) => state.error
  );

  const clearError = useAuthStore(
    (state) => state.clearError
  );

  // =====================================
  // FORM VALIDATION
  // =====================================

  const validateForm = () => {
    let valid = true;

    setEmailError("");
    setPasswordError("");

    if (!email.trim()) {
      setEmailError("Email is required.");
      valid = false;
    } else if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email.trim()
      )
    ) {
      setEmailError(
        "Enter a valid email address."
      );

      valid = false;
    }

    if (!password) {
      setPasswordError(
        "Password is required."
      );

      valid = false;
    }

    return valid;
  };

  // =====================================
  // LOGIN HANDLER
  // =====================================

  const handleLogin = async () => {
    if (isLoading) return;

    clearError();

    if (!validateForm()) return;

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      });
    } catch {
      // Authentication errors are handled
      // by the Zustand auth store.
    }
  };

  // =====================================
  // SCREEN
  // =====================================

  return (
    <ScreenContainer padded={false}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            styles.scrollContent
          }
        >
          <View style={styles.container}>
            {/* BRAND SECTION */}

            <View style={styles.brand}>
              <View style={styles.logo}>
                <Text style={styles.logoIcon}>
                  🛍️
                </Text>
              </View>

              <Text style={styles.brandName}>
                CeylonCart
              </Text>

              <Text style={styles.tagline}>
                Shop Smart. Live Better.
              </Text>
            </View>

            {/* LOGIN HEADER */}

            <View style={styles.header}>
              <Text style={styles.title}>
                Welcome back!
              </Text>

              <Text style={styles.subtitle}>
                Sign in to continue shopping.
              </Text>
            </View>

            {/* EMAIL INPUT */}

            <Input
              label="Email Address"
              placeholder="Enter your email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setEmailError("");
                clearError();
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!isLoading}
              error={emailError}
            />

            {/* PASSWORD INPUT */}

            <Input
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setPasswordError("");
                clearError();
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              editable={!isLoading}
              error={passwordError}
              onSubmitEditing={handleLogin}
            />

            {/* SHOW / HIDE PASSWORD */}

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() =>
                setShowPassword(
                  (previous) => !previous
                )
              }
              style={styles.passwordToggle}
            >
              <Text style={styles.link}>
                {showPassword
                  ? "Hide Password"
                  : "Show Password"}
              </Text>
            </TouchableOpacity>

            {/* API ERROR MESSAGE */}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {error}
                </Text>
              </View>
            ) : null}

            {/* LOGIN BUTTON */}

            <Button
              title="Sign In"
              onPress={handleLogin}
              loading={isLoading}
              disabled={isLoading}
            />

            {/* REGISTRATION LINK */}

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>
                Don't have an account?
              </Text>

              <TouchableOpacity
                accessibilityRole="button"
                disabled={isLoading}
                onPress={() => {
                  clearError();

                  router.push(
                    "/(auth)/register"
                  );
                }}
              >
                <Text style={styles.link}>
                  Sign Up
                </Text>
              </TouchableOpacity>
            </View>

            {/* FOOTER */}

            <Text style={styles.footer}>
              © CeylonCart
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: THEME.spacing.base,
  },

  container: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    paddingVertical: THEME.spacing.xxl,
  },

  brand: {
    alignItems: "center",
    marginBottom: THEME.spacing.xxxl,
  },

  logo: {
    width: 76,
    height: 76,
    borderRadius: THEME.radius.xl,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: THEME.spacing.md,
  },

  logoIcon: {
    fontSize: 38,
  },

  brandName: {
    fontSize: THEME.fontSize.xxxl,
    fontWeight: THEME.fontWeight.extraBold,
    color: THEME.colors.primary,
  },

  tagline: {
    fontSize: THEME.fontSize.sm,
    color: THEME.colors.textMuted,
    marginTop: THEME.spacing.xs,
  },

  header: {
    marginBottom: THEME.spacing.xl,
  },

  title: {
    fontSize: THEME.fontSize.xxl,
    fontWeight: THEME.fontWeight.bold,
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: THEME.fontSize.md,
    color: THEME.colors.textSecondary,
    marginTop: THEME.spacing.sm,
  },

  passwordToggle: {
    alignSelf: "flex-end",
    marginBottom: THEME.spacing.lg,
  },

  link: {
    color: THEME.colors.primaryDark,
    fontSize: THEME.fontSize.md,
    fontWeight: THEME.fontWeight.semibold,
  },

  errorBox: {
    borderWidth: 1,
    borderColor: THEME.colors.error,
    borderRadius: THEME.radius.md,
    padding: THEME.spacing.md,
    marginBottom: THEME.spacing.base,
  },

  errorText: {
    color: THEME.colors.error,
    fontSize: THEME.fontSize.md,
  },

  registerRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: THEME.spacing.xs,
    marginTop: THEME.spacing.xl,
  },

  registerText: {
    color: THEME.colors.textSecondary,
    fontSize: THEME.fontSize.md,
  },

  footer: {
    textAlign: "center",
    color: THEME.colors.textMuted,
    fontSize: THEME.fontSize.sm,
    marginTop: THEME.spacing.xxxl,
  },
});