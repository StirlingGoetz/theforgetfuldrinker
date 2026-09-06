export async function probe(): Promise<Response> {
  return fetch("https://example.invalid/");
}
