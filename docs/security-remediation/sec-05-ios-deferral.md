# SEC-05 — later iOS SecureStore correction

SEC-05 remains **MEDIUM**, deferred to the later iOS phase. It is not an Android blocker. R5 changes documentation only; no iOS runtime correction, build or native custody qualification is claimed.

The installed `expo-secure-store@57.0.1/build/SecureStore.d.ts:1` declares `KeychainAccessibilityConstant = number`. Its exported `WHEN_UNLOCKED_THIS_DEVICE_ONLY` at line 39 has that numeric type; `SecureStoreOptions.keychainAccessible` at line 75 accepts `KeychainAccessibilityConstant`. The runtime SDK export must supply the option; a string with the same spelling is not that constant.

Current `apps/mobile/src/data/key.ts` uses a loose `SecureStoreModule` seam accepting `options?: object`, then passes a string-valued `keychainAccessible` to both read and write. `apps/mobile/src/data/secure-store-options.render.test.tsx` is misleading: it expects `typeof options?.keychainAccessible` to be `"string"` and checks `endsWith("THIS_DEVICE_ONLY")`. That assertion proves the current string shape rather than SDK-correct accessibility. Its green result establishes no native iOS protection class.

The later correction must type both read/write seams using the installed `SecureStoreOptions`, consume the exported numeric `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, and replace string-suffix tests with constant-aware positive and migratable-default negative controls. Preserve key-first open, probe-before-persist, no remint over an unreadable existing database, and all key/export exclusions. Native iOS evidence must separately prove actual key accessibility, device-only custody and reinstall/backup behavior on the intended candidate. No Android or iOS security acceptance follows from this deferral.
