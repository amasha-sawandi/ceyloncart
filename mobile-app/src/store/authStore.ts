import { create } from "zustand";
import axios from "axios";

import { AuthState } from "../types/auth";
import { authService } from "../services/authService";
import { tokenStorage } from "../utils/tokenStorage";
import { useWishlistStore } from "./wishlistStore";
import { useCartStore } from "./cartStore";

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message ||
      error.message ||
      "Unable to connect to the server."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

export const useAuthStore = create<AuthState>(
  (set) => ({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: false,
    error: null,

    // =====================================
    // LOGIN
    // =====================================

    login: async (data) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const response =
          await authService.login(data);

        if (!response.success || !response.token) {
          throw new Error(
            response.message || "Login failed."
          );
        }

        if (response.user?.role !== "customer") {
          throw new Error(
            "Please use a customer account."
          );
        }

        await tokenStorage.saveToken(
          response.token
        );

        set({
          user: response.user,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
          error: null,
        });
      } catch (error) {
        await tokenStorage.removeToken();

        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          error: getErrorMessage(error),
        });

        throw error;
      }
    },

    // =====================================
    // REGISTER
    // =====================================

    register: async (data) => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const response =
          await authService.register(data);

        if (!response.success) {
          throw new Error(
            response.message ||
              "Registration failed."
          );
        }

        // Automatically login after registration.

        const loginResponse =
          await authService.login({
            email: data.email,
            password: data.password,
          });

        if (
          !loginResponse.success ||
          !loginResponse.token
        ) {
          throw new Error(
            "Account created. Please log in."
          );
        }

        if (
          loginResponse.user?.role !== "customer"
        ) {
          throw new Error(
            "Please use a customer account."
          );
        }

        await tokenStorage.saveToken(
          loginResponse.token
        );

        set({
          user: loginResponse.user,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
          error: null,
        });
      } catch (error) {
        await tokenStorage.removeToken();

        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          error: getErrorMessage(error),
        });

        throw error;
      }
    },

    // =====================================
    // LOGOUT
    // =====================================

    logout: async () => {
      const { useCheckoutStore } = await import("./checkoutStore");
      if (useCheckoutStore.getState().isPlacingOrder) {
        set({ error: "Please wait until your order finishes processing." });
        return;
      }

      set({
        isLoading: true,
        error: null,
      });

      try {
        await tokenStorage.removeToken();
        useCartStore.getState().resetCart();
        useWishlistStore.getState().resetWishlist();
        useCheckoutStore.getState().resetCheckoutForSession();

        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          isInitialized: true,
          error: null,
        });
      } catch (error) {
        set({
          isLoading: false,
          error: getErrorMessage(error),
        });

        throw error;
      }
    },

    // =====================================
    // RESTORE EXISTING SESSION
    // =====================================

    initialize: async () => {
      set({
        isLoading: true,
        error: null,
      });

      try {
        const token =
          await tokenStorage.getToken();

        if (!token) {
          set({
            user: null,
            isAuthenticated: false,
            isLoading: false,
            isInitialized: true,
          });

          return;
        }

        const response =
          await authService.getCurrentUser();

        if (
          !response.success ||
          response.user?.role !== "customer"
        ) {
          throw new Error("Invalid session.");
        }

        set({
          user: response.user,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
          error: null,
        });
      } catch (error) {
        const invalidSession =
          axios.isAxiosError(error) &&
          [401, 403].includes(
            error.response?.status ?? 0
          );

        if (
          invalidSession ||
          (error instanceof Error &&
            error.message === "Invalid session.")
        ) {
          await tokenStorage.removeToken();
        }

        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          isInitialized: true,
          error: getErrorMessage(error),
        });
      }
    },

    // =====================================
    // CLEAR ERROR
    // =====================================

    clearError: () => {
      set({ error: null });
    },
  })
);

export default useAuthStore;
