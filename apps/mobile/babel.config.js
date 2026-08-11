// Expo Router Babel preset (SDK 57). See https://docs.expo.dev/router/installation/
module.exports = (api) => {
	api.cache(true);
	return {
		presets: ["babel-preset-expo"],
	};
};
