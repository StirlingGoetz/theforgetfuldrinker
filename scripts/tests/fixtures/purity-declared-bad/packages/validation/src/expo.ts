// PLANTED VIOLATION (fixture): Expo import in a plain-Node package — banned even
// though "zod" is declared in this package's dependencies (declaration does not
// excuse the Expo/RN class).
import { SymbolView } from "expo-symbols";

export const icon = SymbolView;
