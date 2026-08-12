// Second-file lastIndex regression (BH-1/EC-4): after plants.ts matched,
// a /g detector would leave lastIndex mid-file and miss this one. The gate
// must name THIS file too.

// A deliberately long block of prose pushes the offence far into the masked
// text so an off-by-lastIndex implementation loses it: lorem ipsum dolor sit
// amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore
// et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation
// ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure
// dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat
// nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa.

export function second(): Promise<Response> {
	return fetch("https://example.invalid/second");
}
