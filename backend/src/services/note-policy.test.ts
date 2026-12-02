import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertNoteQuotaAvailable,
  DEFAULT_NOTES_PAGE_SIZE,
  MAX_NOTES_PAGE_SIZE,
  MAX_NOTES_PER_USER,
  parseNotePagination,
} from "./note-policy";

test("note pagination uses bounded defaults", () => {
  assert.deepEqual(parseNotePagination(undefined, undefined), {
    page: 1,
    limit: DEFAULT_NOTES_PAGE_SIZE,
    skip: 0,
  });
  assert.deepEqual(parseNotePagination("3", "10"), {
    page: 3,
    limit: 10,
    skip: 20,
  });
});

test("note pagination rejects invalid or unbounded values", () => {
  for (const [page, limit] of [
    ["0", "10"],
    ["1.5", "10"],
    ["1", "0"],
    ["1", String(MAX_NOTES_PAGE_SIZE + 1)],
    ["9007199254740991", "100"],
    [["1"], "10"],
  ]) {
    assert.throws(() => parseNotePagination(page, limit), { statusCode: 400 });
  }
});

test("note quota allows the final available note and rejects further writes", () => {
  assert.doesNotThrow(() => assertNoteQuotaAvailable(MAX_NOTES_PER_USER - 1));
  assert.throws(
    () => assertNoteQuotaAvailable(MAX_NOTES_PER_USER),
    { statusCode: 409 }
  );
});
