// Story 3.6 ATDD RED scaffold. Replace these deliberate numeric defaults and
// placeholder projection during implementation; this is not completed behavior.
export interface IntensityState {
	sweetDry: number | null;
	lightFull: number | null;
	smoothPunchy: number | null;
}

export function createIntensityState(): IntensityState {
	return { sweetDry: 0.5, lightFull: 0.5, smoothPunchy: 0.5 };
}

export function projectIntensity(_state: IntensityState) {
	return { sliderSweetDry: 0.5, sliderLightFull: 0.5, sliderSmoothPunchy: 0.5 };
}
