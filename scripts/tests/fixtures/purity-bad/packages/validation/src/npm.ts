// PLANTED VIOLATION (fixture): npm dependency imported inside packages/validation.
import { sqliteTable } from "drizzle-orm/sqlite-core";

export const table = sqliteTable;
