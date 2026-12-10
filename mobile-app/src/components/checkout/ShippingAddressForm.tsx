
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";

import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { THEME } from "../../constants/theme";

import { useCheckoutStore } from "../../store/checkoutStore";

import type { ShippingAddress } from "../../types/order";

const PROVINCES: Record<string, string[]> = {
  Western: [
    "Colombo",
    "Gampaha",
    "Kalutara",
  ],

  Central: [
    "Kandy",
    "Matale",
    "Nuwara Eliya",
  ],

  Southern: [
    "Galle",
    "Matara",
    "Hambantota",
  ],

  Northern: [
    "Jaffna",
    "Kilinochchi",
    "Mannar",
    "Mullaitivu",
    "Vavuniya",
  ],

  Eastern: [
    "Trincomalee",
    "Batticaloa",
    "Ampara",
  ],

  "North Western": [
    "Kurunegala",
    "Puttalam",
  ],

  "North Central": [
    "Anuradhapura",
    "Polonnaruwa",
  ],

  Uva: [
    "Badulla",
    "Monaragala",
  ],

  Sabaragamuwa: [
    "Ratnapura",
    "Kegalle",
  ],
};

type SelectorType =
  | "province"
  | "district"
  | null;

interface ShippingAddressFormProps {
  onContinue: () => void;
}

interface AddressInputProps {
  label: string;
  value: string;
  placeholder: string;
  error?: string;
  required?: boolean;
  multiline?: boolean;
  keyboardType?:
    | "default"
    | "phone-pad"
    | "number-pad";
  onChangeText: (value: string) => void;
}

function AddressInput({
  label,
  value,
  placeholder,
  error,
  required = false,
  multiline = false,
  keyboardType = "default",
  onChangeText,
}: AddressInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}

        {required ? (
          <Text style={styles.required}>
            {" "}*
          </Text>
        ) : null}
      </Text>

      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
          error && styles.inputError,
        ]}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={
          THEME.colors.textMuted
        }
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        accessibilityLabel={label}
      />

      {error ? (
        <Text style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export default function ShippingAddressForm({
  onContinue,
}: ShippingAddressFormProps) {

  const shippingAddress = useCheckoutStore(
    (state) => state.shippingAddress
  );

  const validationErrors = useCheckoutStore(
    (state) => state.validationErrors
  );

  const updateShippingAddress = useCheckoutStore(
    (state) => state.updateShippingAddress
  );

  const validateShippingAddress = useCheckoutStore(
    (state) => state.validateShippingAddress
  );

  const notes = useCheckoutStore(
    (state) => state.notes
  );

  const setNotes = useCheckoutStore(
    (state) => state.setNotes
  );

  const [selector, setSelector] =
    useState<SelectorType>(null);

  const [formError, setFormError] =
    useState<string | null>(null);

  const provinces = Object.keys(PROVINCES);

  const districts =
    PROVINCES[shippingAddress.province] || [];

  const selectorOptions =
    selector === "province"
      ? provinces
      : districts;

  // Update Address Field

  const updateField = (
    field: keyof ShippingAddress,
    value: string
  ) => {
    setFormError(null);

    updateShippingAddress(field, value);
  };

  // Select Province or District

  const handleSelectOption = (
    value: string
  ) => {
    if (selector === "province") {
      if (value !== shippingAddress.province) {
        updateField("province", value);
        updateField("district", "");
      }
    }

    if (selector === "district") {
      updateField("district", value);
    }

    setSelector(null);
  };

  // Validate and Continue

  const handleContinue = () => {
    setFormError(null);

    const validation =
      validateShippingAddress();

    if (!validation.isValid) {
      setFormError(
        validation.message ||
          "Please complete all required fields."
      );

      return;
    }

    if (
      !districts.includes(
        shippingAddress.district
      )
    ) {
      setFormError(
        "Please select a valid province and district."
      );

      return;
    }

    onContinue();
  };

  return (
    <View style={styles.container}>

      {/* Form Header */}

      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons
            name="location-outline"
            size={30}
            color={THEME.colors.primary}
          />
        </View>

        <View style={styles.headerContent}>
          <Text style={styles.title}>
            Shipping Address
          </Text>

          <Text style={styles.subtitle}>
            Enter your delivery information
          </Text>
        </View>
      </View>

      {/* Contact Information */}

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="person-outline"
            size={22}
            color={THEME.colors.primary}
          />

          <Text style={styles.sectionTitle}>
            Contact Information
          </Text>
        </View>

        <AddressInput
          label="Full Name"
          value={shippingAddress.fullName}
          placeholder="Enter your full name"
          required
          error={validationErrors.fullName}
          onChangeText={(value) =>
            updateField("fullName", value)
          }
        />

        <AddressInput
          label="Phone Number"
          value={shippingAddress.phone}
          placeholder="07X XXX XXXX"
          required
          keyboardType="phone-pad"
          error={validationErrors.phone}
          onChangeText={(value) =>
            updateField("phone", value)
          }
        />

        <View style={styles.infoRow}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color={THEME.colors.primary}
          />

          <Text style={styles.infoText}>
            Your phone number will be used
            for delivery-related communication.
          </Text>
        </View>
      </View>

      {/* Delivery Address */}

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="home-outline"
            size={22}
            color={THEME.colors.primary}
          />

          <Text style={styles.sectionTitle}>
            Delivery Address
          </Text>
        </View>

        <AddressInput
          label="Address Line 1"
          value={shippingAddress.addressLine1}
          placeholder="House number and street name"
          required
          error={validationErrors.addressLine1}
          onChangeText={(value) =>
            updateField("addressLine1", value)
          }
        />

        <AddressInput
          label="Address Line 2 (Optional)"
          value={shippingAddress.addressLine2 || ""}
          placeholder="Apartment, building or landmark"
          onChangeText={(value) =>
            updateField("addressLine2", value)
          }
        />

        {/* Province Selector */}

        <View style={styles.field}>
          <Text style={styles.label}>
            Province
            <Text style={styles.required}>
              {" "}*
            </Text>
          </Text>

          <TouchableOpacity
            style={[
              styles.selector,
              validationErrors.province &&
                styles.inputError,
            ]}
            onPress={() =>
              setSelector("province")
            }
            accessibilityLabel="Select province"
          >
            <Text
              style={[
                styles.selectorText,
                !shippingAddress.province &&
                  styles.placeholder,
              ]}
            >
              {shippingAddress.province ||
                "Select your province"}
            </Text>

            <Ionicons
              name="chevron-down"
              size={20}
              color={THEME.colors.textMuted}
            />
          </TouchableOpacity>

          {validationErrors.province ? (
            <Text style={styles.errorText}>
              {validationErrors.province}
            </Text>
          ) : null}
        </View>

        {/* District Selector */}

        <View style={styles.field}>
          <Text style={styles.label}>
            District
            <Text style={styles.required}>
              {" "}*
            </Text>
          </Text>

          <TouchableOpacity
            disabled={!shippingAddress.province}
            style={[
              styles.selector,
              !shippingAddress.province &&
                styles.disabled,
              validationErrors.district &&
                styles.inputError,
            ]}
            onPress={() =>
              setSelector("district")
            }
            accessibilityLabel="Select district"
          >
            <Text
              style={[
                styles.selectorText,
                !shippingAddress.district &&
                  styles.placeholder,
              ]}
            >
              {shippingAddress.district ||
                (shippingAddress.province
                  ? "Select your district"
                  : "Select province first")}
            </Text>

            <Ionicons
              name="chevron-down"
              size={20}
              color={THEME.colors.textMuted}
            />
          </TouchableOpacity>

          {validationErrors.district ? (
            <Text style={styles.errorText}>
              {validationErrors.district}
            </Text>
          ) : null}
        </View>

        <AddressInput
          label="City"
          value={shippingAddress.city}
          placeholder="Enter your city"
          required
          error={validationErrors.city}
          onChangeText={(value) =>
            updateField("city", value)
          }
        />

        <AddressInput
          label="Postal Code"
          value={shippingAddress.postalCode}
          placeholder="Enter 5-digit postal code"
          required
          keyboardType="number-pad"
          error={validationErrors.postalCode}
          onChangeText={(value) =>
            updateField(
              "postalCode",
              value.replace(/\D/g, "").slice(0, 5)
            )
          }
        />

        {/* Country */}

        <View style={styles.field}>
          <Text style={styles.label}>
            Country
          </Text>

          <View style={styles.countryField}>
            <Text style={styles.countryFlag}>
              🇱🇰
            </Text>

            <Text style={styles.countryText}>
              Sri Lanka
            </Text>

            <Ionicons
              name="lock-closed-outline"
              size={18}
              color={THEME.colors.textMuted}
            />
          </View>
        </View>
      </View>

      {/* Delivery Notes */}

      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Ionicons
            name="document-text-outline"
            size={22}
            color={THEME.colors.primary}
          />

          <Text style={styles.sectionTitle}>
            Delivery Notes
          </Text>
        </View>

        <Text style={styles.subtitle}>
          Add any special delivery instructions
          for your order.
        </Text>

        <TextInput
          style={[
            styles.input,
            styles.multilineInput,
          ]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Example: Call before delivery..."
          placeholderTextColor={
            THEME.colors.textMuted
          }
          multiline
          maxLength={500}
          accessibilityLabel="Delivery notes"
        />

        <Text style={styles.characterCount}>
          {notes.length}/500
        </Text>
      </View>

      {/* Validation Error */}

      {formError ? (
        <View
          style={styles.errorContainer}
          accessibilityLiveRegion="polite"
        >
          <Ionicons
            name="alert-circle-outline"
            size={22}
            color={THEME.colors.error}
          />

          <Text style={styles.formErrorText}>
            {formError}
          </Text>
        </View>
      ) : null}

      {/* Continue Button */}

      <TouchableOpacity
        style={styles.continueButton}
        onPress={handleContinue}
        activeOpacity={0.8}
      >
        <Text style={styles.continueButtonText}>
          Continue to Payment
        </Text>

        <Ionicons
          name="arrow-forward"
          size={22}
          color="#ffffff"
        />
      </TouchableOpacity>

      {/* Province and District Modal */}

      <Modal
        visible={selector !== null}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setSelector(null)
        }
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selector === "province"
                  ? "Select Province"
                  : "Select District"}
              </Text>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() =>
                  setSelector(null)
                }
                accessibilityLabel="Close selector"
              >
                <Ionicons
                  name="close"
                  size={25}
                  color={THEME.colors.text}
                />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {selectorOptions.map((option) => {
                const selected =
                  selector === "province"
                    ? shippingAddress.province === option
                    : shippingAddress.district === option;

                return (
                  <TouchableOpacity
                    key={option}
                    style={[
                      styles.modalOption,
                      selected &&
                        styles.modalOptionActive,
                    ]}
                    onPress={() =>
                      handleSelectOption(option)
                    }
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        selected &&
                          styles.modalOptionTextActive,
                      ]}
                    >
                      {option}
                    </Text>

                    {selected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={23}
                        color={THEME.colors.primary}
                      />
                    ) : (
                      <Ionicons
                        name="ellipse-outline"
                        size={22}
                        color={THEME.colors.textMuted}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
    width: "100%",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 4,
  },

  headerIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },

  headerContent: {
    flex: 1,
  },

  title: {
    fontSize: 24,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  subtitle: {
    fontSize: 13,
    color: THEME.colors.textMuted,
    lineHeight: 20,
    marginTop: 4,
  },

  card: {
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 15,
    padding: 18,
    gap: 17,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 3,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  field: {
    gap: 8,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  required: {
    color: THEME.colors.error,
    fontWeight: "700",
  },

  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: THEME.colors.text,
  },

  multilineInput: {
    minHeight: 100,
    textAlignVertical: "top",
  },

  inputError: {
    borderColor: THEME.colors.error,
  },

  errorText: {
    fontSize: 12,
    color: THEME.colors.error,
    lineHeight: 18,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },

  infoText: {
    flex: 1,
    fontSize: 12,
    color: THEME.colors.textMuted,
    lineHeight: 18,
  },

  selector: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    backgroundColor: THEME.colors.background,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    gap: 10,
  },

  selectorText: {
    flex: 1,
    fontSize: 14,
    color: THEME.colors.text,
  },

  placeholder: {
    color: THEME.colors.textMuted,
  },

  disabled: {
    opacity: 0.5,
  },

  countryField: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 50,
    backgroundColor: THEME.colors.background,
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    gap: 12,
  },

  countryFlag: {
    fontSize: 24,
  },

  countryText: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  characterCount: {
    textAlign: "right",
    fontSize: 12,
    color: THEME.colors.textMuted,
  },

  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: THEME.colors.surface,
    borderWidth: 1,
    borderColor: THEME.colors.error,
    borderRadius: 10,
    padding: 14,
    gap: 10,
  },

  formErrorText: {
    flex: 1,
    fontSize: 13,
    color: THEME.colors.error,
    lineHeight: 20,
  },

  continueButton: {
    minHeight: 54,
    backgroundColor: THEME.colors.primary,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingHorizontal: 18,
  },

  continueButtonText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#ffffff",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  modalContent: {
    width: "100%",
    maxWidth: 450,
    maxHeight: "80%",
    backgroundColor: THEME.colors.surface,
    borderRadius: 18,
    padding: 20,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: THEME.colors.text,
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: THEME.colors.border,
    borderRadius: 10,
    padding: 15,
    marginBottom: 8,
  },

  modalOptionActive: {
    borderColor: THEME.colors.primary,
    backgroundColor: THEME.colors.background,
  },

  modalOptionText: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.colors.text,
  },

  modalOptionTextActive: {
    color: THEME.colors.primary,
    fontWeight: "800",
  },
});
