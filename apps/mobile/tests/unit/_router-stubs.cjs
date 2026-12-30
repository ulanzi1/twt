// For `_router-match.cjs`: stands in for `react-native`, `expo-constants` and `expo-modules-core`, which do not load under
// plain `node`. Only the names expo-router's matching path IMPORTS are here; matching a URL calls none of them. A newer
// expo-router that imports another name fails with "does not provide an export named …": add it.
exports.Platform = { OS: 'android', select: (options) => options.android ?? options.native ?? options.default }
exports.I18nManager = {}
exports.Linking = {}
exports.Text = {}
exports.requireNativeModule = () => ({})
exports.UnavailabilityError = class UnavailabilityError extends Error {}
exports.ExecutionEnvironment = {}
exports.default = {}
