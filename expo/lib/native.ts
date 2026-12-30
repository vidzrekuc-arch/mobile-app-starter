import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

// These packages need the app's rebuilt shell. Until that build is installed the module is missing,
// and a plain import would close the app at launch, so each one loads only when the phone has it.
const has = (name: string) => Platform.OS === "web" || requireOptionalNativeModule(name) !== null;

export const Camera = has("ExpoCamera") ? (require("expo-camera") as typeof import("expo-camera")) : null;
export const Location = has("ExpoLocation") ? (require("expo-location") as typeof import("expo-location")) : null;
export const Print = has("ExpoPrint") ? (require("expo-print") as typeof import("expo-print")) : null;
export const Sharing = has("ExpoSharing") ? (require("expo-sharing") as typeof import("expo-sharing")) : null;
