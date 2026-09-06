export interface IntensityState {
	sweetDry: number | null;
	lightFull: number | null;
	smoothPunchy: number | null;
}

export function createIntensityState(): IntensityState {
	return { sweetDry: null, lightFull: null, smoothPunchy: null };
}

// Keep every nullable column explicit for the later draft/save consumers.
export function projectIntensity(state: IntensityState) {
	return {
		sliderSweetDry: state.sweetDry,
		sliderLightFull: state.lightFull,
		sliderSmoothPunchy: state.smoothPunchy,
	};
}
