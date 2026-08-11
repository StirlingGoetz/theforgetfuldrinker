// PLANTED VIOLATION (fixture): relative escape out of the package root.
import { leaked } from "../../domain/src/index";

export const value = leaked;
