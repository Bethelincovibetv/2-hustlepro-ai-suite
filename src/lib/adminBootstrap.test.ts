import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../../drizzle/migrations/0000_repair_signup_and_bootstrap_admin.sql", import.meta.url),
  "utf8"
);

test("only the verified bethelgoodgift3@gmail.com account receives bootstrap admin", () => {
  assert.match(migration, /lower\(COALESCE\(NEW\.email, ''\)\) = 'bethelgoodgift3@gmail\.com'/);
  assert.match(migration, /NEW\.email_confirmed_at IS NOT NULL/);
  assert.match(migration, /INSERT INTO public\.user_roles \(user_id, role\)/);
});