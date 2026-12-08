import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertNoteQuotaAvailable,
  DEFAULT_NOTES_PAGE_SIZE,
  findAvailableNoteSlot,
  isQuotaSlotDuplicate,
  MAX_NOTES_PAGE_SIZE,
  MAX_NOTES_PER_USER,
  parseNotePagination,
} from "./note-policy";
import { Note } from "../models/note.model";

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

test("note slots reserve capacity for legacy notes and concurrent creates", () => {
  assert.equal(findAvailableNoteSlot(99, []), 99);
  assert.equal(findAvailableNoteSlot(99, [99]), 98);
  assert.equal(findAvailableNoteSlot(1, [0]), 1);
  assert.equal(findAvailableNoteSlot(100, []), undefined);
});

test("only duplicate errors for the quota slot index are retried", () => {
  assert.equal(
    isQuotaSlotDuplicate({
      code: 11000,
      keyPattern: { user: 1, quotaSlot: 1 },
    }),
    true
  );
  assert.equal(
    isQuotaSlotDuplicate({
      code: 11000,
      keyPattern: { email: 1 },
    }),
    false
  );
  assert.equal(isQuotaSlotDuplicate(new Error("database failure")), false);
});

test("note quota slots have a unique per-user database index", () => {
  const quotaIndex = Note.schema
    .indexes()
    .find(([keys]) => "quotaSlot" in keys);

  assert.ok(quotaIndex);
  assert.deepEqual(quotaIndex[0], { user: 1, quotaSlot: 1 });
  assert.equal(quotaIndex[1].unique, true);
  assert.deepEqual(quotaIndex[1].partialFilterExpression, {
    quotaSlot: { $type: "number" },
  });
});
