// Stand-in for server/db.ts in the tests: the same query shape, backed by the in-memory database.
import { db } from "../helpers/state.mjs";
export { db };
