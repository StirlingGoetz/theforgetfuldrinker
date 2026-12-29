// Keep forge first while retaining one authoritative Node test counter set.
await import('../dependency-high-dec09-forge.test.mjs');
await import('../dependency-high-dec09-graph.test.mjs');
await import('../dependency-high-dec09-data.test.mjs');
await import('../dependency-high-dec09-network.test.mjs');
await import('../dependency-high-dec09-evidence.test.mjs');
await import('../dependency-high-dec09-cleanup.test.mjs');
await import('../image-size-metro-compatibility.test.cjs');
await import('../build26-compatibility.test.mjs');
await import('../build26-graph.test.mjs');
await import('../bmad7-graph.test.mjs');
