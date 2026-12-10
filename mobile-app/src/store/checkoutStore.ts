import { create } from "zustand";

import { orderService } from "../services/orderService";
import { useCartStore } from "./cartStore";
import { useAuthStore } from "./authStore";

import type {
  Order,
  PaymentMethod,
  ShippingAddress,
} from "../types/order";

import type {
  CheckoutStep,
  CheckoutActionResult,
  ShippingAddressErrors,
  CheckoutValidationResult,
} from "../types/checkout";

interface CheckoutState {
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethod;
  notes: string;

  currentStep: CheckoutStep;

  order: Order | null;

  isPlacingOrder: boolean;
  requiresOrderVerification: boolean;

  error: string | null;

  validationErrors: ShippingAddressErrors;

  setShippingAddress: (
    address: ShippingAddress
  ) => void;

  updateShippingAddress: (
    field: keyof ShippingAddress,
    value: string
  ) => void;

  setPaymentMethod: (
    method: PaymentMethod
  ) => void;

  setNotes: (notes: string) => void;

  setCurrentStep: (
    step: CheckoutStep
  ) => void;

  validateShippingAddress:
    () => CheckoutValidationResult;

  placeOrder:
    () => Promise<CheckoutActionResult>;

  clearError: () => void;

  resetCheckout: () => void;
  resetCheckoutForSession: () => void;
}

const createEmptyAddress =
  (): ShippingAddress => ({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    district: "",
    province: "",
    postalCode: "",
    country: "Sri Lanka",
  });

function getErrorMessage(
  error: unknown
): string {
  const apiError = error as {
    response?: {
      data?: {
        message?: string;
      };
    };
    message?: string;
  };

  return (
    apiError?.response?.data?.message ||
    apiError?.message ||
    "Unable to complete your order."
  );
}

let requestVersion = 0;
const unresolvedCustomers = new Set<string>();

function normalizePhone(phone: string): string {
  return phone.replace(/[\s-]/g, "").replace(/^(?:\+94|94)/, "0");
}

export const useCheckoutStore =
  create<CheckoutState>((set, get) => ({

    // Initial State

    shippingAddress: createEmptyAddress(),

    paymentMethod: "cod",

    notes: "",

    currentStep: "address",

    order: null,

    isPlacingOrder: false,

    requiresOrderVerification: false,

    error: null,

    validationErrors: {},

    // Set Complete Shipping Address

    setShippingAddress: (address) => {
      if (get().isPlacingOrder || get().requiresOrderVerification) return;
      set({
        shippingAddress: address,
        validationErrors: {},
        error: null,
      });
    },

    // Update Individual Address Field

    updateShippingAddress: (field, value) => {
      if (get().isPlacingOrder || get().requiresOrderVerification) return;
      set((state) => ({
        shippingAddress: {
          ...state.shippingAddress,
          [field]: value,
        },

        validationErrors: {
          ...state.validationErrors,
          [field]: undefined,
        },

        error: null,
      }));
    },

    // Select Payment Method

    setPaymentMethod: (method) => {
      if (get().isPlacingOrder || get().requiresOrderVerification) return;
      set({
        paymentMethod: method,
        error: null,
      });
    },

    // Set Order Notes

    setNotes: (notes) => {
      if (get().isPlacingOrder || get().requiresOrderVerification) return;
      set({
        notes,
        error: null,
      });
    },

    // Navigate Checkout Steps

    setCurrentStep: (step) => {
      if (get().isPlacingOrder) return;

      set({
        currentStep: step,
        error: null,
      });
    },

    // Validate Shipping Address

    validateShippingAddress: () => {
      const address = get().shippingAddress;

      const errors: ShippingAddressErrors = {};

      if (address.fullName.trim().length < 2) {
        errors.fullName =
          "Please enter your full name.";
      }

      const normalizedPhone =
        normalizePhone(address.phone);

      const phonePattern =
        /^07\d{8}$/;

      if (!phonePattern.test(normalizedPhone)) {
        errors.phone =
          "Please enter a valid Sri Lankan mobile number.";
      }

      if (address.addressLine1.trim().length < 5) {
        errors.addressLine1 =
          "Please enter your street address.";
      }

      if (!address.city.trim()) {
        errors.city =
          "Please enter your city.";
      }

      if (!address.district.trim()) {
        errors.district =
          "Please select your district.";
      }

      if (!address.province.trim()) {
        errors.province =
          "Please select your province.";
      }

      if (
        !/^\d{5}$/.test(
          address.postalCode.trim()
        )
      ) {
        errors.postalCode =
          "Please enter a valid 5-digit postal code.";
      }

      const isValid =
        Object.keys(errors).length === 0;

      set({
        validationErrors: errors,
      });

      return {
        isValid,
        errors,
        message: isValid
          ? undefined
          : "Please check your shipping address.",
      };
    },

    // Place Customer Order

    placeOrder: async () => {
      // Submission remains disabled in the checkout screen until API verification.
      const state = get();

      const auth = useAuthStore.getState();

      if (!auth.isAuthenticated || !auth.user) {
        return {
          success: false,
          message: "Please log in to place an order.",
        };
      }

      if (state.isPlacingOrder) {
        return {
          success: false,
          message: "Your order is being processed.",
        };
      }

      if (state.order) {
        return {
          success: false,
          message: "An order has already been created.",
          order: state.order,
        };
      }

      if (state.requiresOrderVerification || unresolvedCustomers.has(auth.user.email)) {
        return {
          success: false,
          message:
            "Please check My Orders before attempting another checkout.",
        };
      }

      // Validate Shipping Address

      const validation =
        get().validateShippingAddress();

      if (!validation.isValid) {
        const message =
          validation.message ||
          "Invalid shipping address.";

        set({
          error: message,
          currentStep: "address",
        });

        return {
          success: false,
          message,
        };
      }

      // Check Shopping Cart

      const cart = useCartStore.getState();

      if (
        !cart.isInitialized ||
        cart.isLoading ||
        cart.isUpdating ||
        cart.error
      ) {
        const message =
          "Please refresh your shopping cart before checkout.";

        set({ error: message });

        return {
          success: false,
          message,
        };
      }

      if (cart.items.length === 0) {
        const message =
          "Your shopping cart is empty.";

        set({ error: message });

        return {
          success: false,
          message,
        };
      }

      // Check Product Availability

      const unavailableItem = cart.items.find(
        (item) =>
          !item.product ||
          !item.product.isActive ||
          item.product.status !== "approved" ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.product.stock < item.quantity
      );

      if (unavailableItem) {
        const message =
          "Some products are unavailable. Please update your cart.";

        set({ error: message });

        return {
          success: false,
          message,
        };
      }

      // Online Payment Integration Pending

      if (state.paymentMethod !== "cod") {
        const message =
          "Online payment is not available yet. Please select Cash on Delivery.";

        set({
          error: message,
          currentStep: "payment",
        });

        return {
          success: false,
          message,
        };
      }

      // Prepare Order Request

      const address = state.shippingAddress;

      const shippingAddress: ShippingAddress = {
        fullName: address.fullName.trim(),

        phone: normalizePhone(address.phone),

        addressLine1:
          address.addressLine1.trim(),

        addressLine2:
          address.addressLine2?.trim() || "",

        city: address.city.trim(),

        district: address.district.trim(),

        province: address.province.trim(),

        postalCode: address.postalCode.trim(),

        country: "Sri Lanka",
      };

      const version = ++requestVersion;

      const customerEmail = auth.user.email;
      unresolvedCustomers.add(customerEmail);

      const isCurrentRequest = () => {
        const currentAuth =
          useAuthStore.getState();

        return (
          version === requestVersion &&
          currentAuth.isAuthenticated &&
          currentAuth.user?.email === customerEmail
        );
      };

      set({
        isPlacingOrder: true,
        error: null,
      });

      try {
        // Send Order to Backend

        const order =
          await orderService.createOrder({
            shippingAddress,

            paymentMethod:
              state.paymentMethod,

            notes:
              state.notes.trim() || undefined,
          });

        unresolvedCustomers.delete(customerEmail);
        if (!isCurrentRequest()) {
          return {
            success: false,
            message:
              "Your session changed. Please check My Orders.",
          };
        }

        // Order Created Successfully

        set({
          order,
          currentStep: "success",
          error: null,
          requiresOrderVerification: false,
        });

        // Refresh Cart After Checkout

        try {
          useCartStore.getState().resetCart();

          await useCartStore
            .getState()
            .fetchCart();
        } catch {
          // Order is already created.
          // Cart can be refreshed separately.
        }

        if (!isCurrentRequest()) {
          return {
            success: false,
            message:
              "Your session changed. Please check My Orders.",
          };
        }

        return {
          success: true,
          message:
            "Your order has been placed successfully!",
          order,
        };

      } catch (error) {
        const message =
          getErrorMessage(error);

        if (isCurrentRequest()) {
          set({
            error: message,
            requiresOrderVerification: true,
          });
        }

        return {
          success: false,
          message,
        };

      } finally {
        if (version === requestVersion) {
          set({
            isPlacingOrder: false,
          });
        }
      }
    },

    // Clear Error

    clearError: () => {
      set({
        error: null,
      });
    },

    // Reset Checkout State

    resetCheckout: () => {
      if (get().isPlacingOrder || get().requiresOrderVerification) return;
      get().resetCheckoutForSession();
    },

    resetCheckoutForSession: () => {

      requestVersion += 1;

      set({
        shippingAddress: createEmptyAddress(),

        paymentMethod: "cod",

        notes: "",

        currentStep: "address",

        order: null,

        isPlacingOrder: false,

        requiresOrderVerification: unresolvedCustomers.has(useAuthStore.getState().user?.email ?? ""),

        error: null,

        validationErrors: {},
      });
    },
  }));

// Clear checkout data when the authenticated identity changes.
useAuthStore.subscribe((state, previous) => {
  if (state.isAuthenticated !== previous.isAuthenticated ||
      state.user?.email !== previous.user?.email) {
    useCheckoutStore.getState().resetCheckoutForSession();
  }
});
