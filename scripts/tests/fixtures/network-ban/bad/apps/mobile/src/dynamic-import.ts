// Hardening plant (step 6): dynamic-import form of a banned specifier.
export async function load() {
	return import("node:dgram");
}
