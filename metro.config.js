const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const path = require("path");

const config = getDefaultConfig(__dirname);

// Add resolver configuration for path aliases
config.resolver.alias = {
  "@": path.resolve(__dirname, "."),
  "@/components": path.resolve(__dirname, "components"),
  "@/utils": path.resolve(__dirname, "utils"),
  "@/hooks": path.resolve(__dirname, "hooks"),
  "@/providers": path.resolve(__dirname, "providers"),
};

module.exports = withNativeWind(config, { input: "./global.css" });