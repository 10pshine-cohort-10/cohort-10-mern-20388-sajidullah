import { AppError } from "../middlewares/errorHandler";

export const MAX_NOTES_PER_USER = 100;
export const DEFAULT_NOTES_PAGE_SIZE = 20;
export const MAX_NOTES_PAGE_SIZE = 100;
const MAX_MONGO_SKIP = 2_147_483_647;

export interface NotePagination {
  page: number;
  limit: number;
  skip: number;
}

export const findAvailableNoteSlot = (
  currentNotes: number,
  assignedSlots: readonly number[]
): number | undefined => {
  const usedSlots = new Set(
    assignedSlots.filter(
      (slot) =>
        Number.isInteger(slot) && slot >= 0 && slot < MAX_NOTES_PER_USER
    )
  );
  // Notes created before quota slots existed reserve the first unassigned slots.
  let legacyNotes = Math.max(0, currentNotes - usedSlots.size);

  for (let slot = 0; slot < MAX_NOTES_PER_USER; slot += 1) {
    if (usedSlots.has(slot)) {
      continue;
    }
    if (legacyNotes > 0) {
      legacyNotes -= 1;
      continue;
    }
    return slot;
  }

  return undefined;
};

export const isQuotaSlotDuplicate = (error: unknown): boolean => {
  if (
    typeof error !== "object" ||
    error === null ||
    !("code" in error) ||
    error.code !== 11000
  ) {
    return false;
  }

  if ("keyPattern" in error && typeof error.keyPattern === "object") {
    const keyPattern = error.keyPattern as Record<string, unknown>;
    return "user" in keyPattern && "quotaSlot" in keyPattern;
  }

  return "message" in error &&
    typeof error.message === "string" &&
    error.message.includes("user_quota_slot_unique");
};

const parsePositiveInteger = (value: unknown, name: string): number => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    throw new AppError(`${name} must be a positive integer`, 400);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw new AppError(`${name} must be a positive integer`, 400);
  }

  return parsed;
};

export const parseNotePagination = (
  pageValue: unknown,
  limitValue: unknown
): NotePagination => {
  const page =
    pageValue === undefined ? 1 : parsePositiveInteger(pageValue, "page");
  const limit =
    limitValue === undefined
      ? DEFAULT_NOTES_PAGE_SIZE
      : parsePositiveInteger(limitValue, "limit");

  if (limit > MAX_NOTES_PAGE_SIZE) {
    throw new AppError(`limit cannot exceed ${MAX_NOTES_PAGE_SIZE}`, 400);
  }

  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(skip) || skip > MAX_MONGO_SKIP) {
    throw new AppError("page is too large", 400);
  }

  return { page, limit, skip };
};

export const assertNoteQuotaAvailable = (currentNotes: number): void => {
  if (currentNotes >= MAX_NOTES_PER_USER) {
    throw new AppError(
      `Note limit reached (${MAX_NOTES_PER_USER} notes per account)`,
      409
    );
  }
};
