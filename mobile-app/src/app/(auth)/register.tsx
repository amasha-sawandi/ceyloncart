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

export default function RegisterScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [errors, setErrors] = useState<
    Record<string, string>
  >({});

  const register = useAuthStore(
    (state) => state.register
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
  // CLEAR FIELD ERROR
  // =====================================

  const clearFieldError = (field: string) => {
    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));

    clearError();
  };

  // =====================================
  // FORM VALIDATION
  // =====================================

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      newErrors.name =
        "Enter your full name.";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email.trim()
      )
    ) {
      newErrors.email =
        "Enter a valid email address.";
    }

    if (!/^0[0-9]{9}$/.test(phone.trim())) {
      newErrors.phone =
        "Enter a valid 10-digit phone number.";
    }

    if (password.length < 8) {
      newErrors.password =
        "Password must contain at least 8 characters.";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword =
        "Please confirm your password.";
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword =
        "Passwords do not match.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // =====================================
  // REGISTER HANDLER
  // =====================================

  const handleRegister = async () => {
    if (isLoading) return;

    clearError();

    if (!validateForm()) return;

    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
      });

      // Auth layout automatically redirects
      // authenticated customers to Home.
    } catch {
      // Errors are handled by authStore.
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

            {/* BACK BUTTON */}

            <TouchableOpacity
              accessibilityRole="button"
              disabled={isLoading}
              style={styles.backButton}
              onPress={() => {
                clearError();
                router.replace("/(auth)/login");
              }}
            >
              <Text style={styles.link}>
                ← Back to Login
              </Text>
            </TouchableOpacity>

            {/* BRAND */}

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

            {/* HEADER */}

            <View style={styles.header}>
              <Text style={styles.title}>
                Create Account
              </Text>

              <Text style={styles.subtitle}>
                Join CeylonCart and start shopping.
              </Text>
            </View>

            {/* FULL NAME */}

            <Input
              label="Full Name"
              placeholder="Enter your full name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                clearFieldError("name");
              }}
              autoCapitalize="words"
              autoComplete="name"
              editable={!isLoading}
              error={errors.name}
            />

            {/* EMAIL */}

            <Input
              label="Email Address"
              placeholder="Enter your email"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearFieldError("email");
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              editable={!isLoading}
              error={errors.email}
            />

            {/* PHONE */}

            <Input
              label="Phone Number"
              placeholder="07XXXXXXXX"
              value={phone}
              onChangeText={(value) => {
                setPhone(value);
                clearFieldError("phone");
              }}
              keyboardType="phone-pad"
              autoComplete="tel"
              maxLength={10}
              editable={!isLoading}
              error={errors.phone}
            />

            {/* PASSWORD */}

            <Input
              label="Password"
              placeholder="Create a password"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearFieldError("password");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              editable={!isLoading}
              error={errors.password}
            />

            {/* CONFIRM PASSWORD */}

            <Input
              label="Confirm Password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                clearFieldError("confirmPassword");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!isLoading}
              error={errors.confirmPassword}
              onSubmitEditing={handleRegister}
            />

            {/* SHOW / HIDE PASSWORDS */}

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.passwordToggle}
              onPress={() =>
                setShowPassword(
                  (previous) => !previous
                )
              }
            >
              <Text style={styles.link}>
                {showPassword
                  ? "Hide Passwords"
                  : "Show Passwords"}
              </Text>
            </TouchableOpacity>

            {/* API ERROR */}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {error}
                </Text>
              </View>
            ) : null}

            {/* REGISTER BUTTON */}

            <Button
              title="Create Account"
              onPress={handleRegister}
              loading={isLoading}
              disabled={isLoading}
            />

            {/* LOGIN LINK */}

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>
                Already have an account?
              </Text>

              <TouchableOpacity
                accessibilityRole="button"
                disabled={isLoading}
                onPress={() => {
                  clearError();
                  router.replace("/(auth)/login");
                }}
              >
                <Text style={styles.link}>
                  Sign In
                </Text>
              </TouchableOpacity>
            </View>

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

  backButton: {
    alignSelf: "flex-start",
    marginBottom: THEME.spacing.xl,
  },

  brand: {
    alignItems: "center",
    marginBottom: THEME.spacing.xxl,
  },

  logo: {
    width: 70,
    height: 70,
    borderRadius: THEME.radius.xl,
    backgroundColor: THEME.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: THEME.spacing.md,
  },

  logoIcon: {
    fontSize: 36,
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

  loginRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: THEME.spacing.xs,
    marginTop: THEME.spacing.xl,
  },

  loginText: {
    color: THEME.colors.textSecondary,
    fontSize: THEME.fontSize.md,
  },

  footer: {
    textAlign: "center",
    color: THEME.colors.textMuted,
    fontSize: THEME.fontSize.sm,
    marginTop: THEME.spacing.xxl,
  },
});