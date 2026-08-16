// Exclusion discipline proof: *.test.* files are never scanned (design §B).
// The raw JSX text below would be a violation in app code; here it must not fire.
describe("strings-clean fixture", () => {
	it("excludes test files from the scanned corpus", () => {
		const tree = <Text>test-scoped prose exempt from the scaffold gate</Text>;
		expect(tree).toBeTruthy();
	});
});
