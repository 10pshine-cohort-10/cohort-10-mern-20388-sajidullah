import {
  extractNotePreview,
  MAX_NOTE_TITLE_LENGTH,
  validateNoteTitle,
} from "../utils/noteHelpers";
import {
  validateLoginForm,
  validatePasswordUpdateForm,
  validateSignupForm,
} from "../utils/validation";

describe("Auth & Profile Validation", () => {
  it("validates login credentials and rejects invalid email formats", () => {
    expect(validateLoginForm("user@example.com", "secret123")).toEqual({});

    for (const invalidEmail of ["bad-email", "user@domain", "user@domain.1", "user@domain.c"]) {
      const errors = validateLoginForm(invalidEmail, "");
      expect(errors.email).toBe("Please enter a valid email address");
      expect(errors.password).toBe("Password is required");
    }
  });

  it("enforces 72-byte UTF-8 password limit on signup", () => {
    const emojiPassword = "\u{1F600}".repeat(19);
    const errors = validateSignupForm("Sajid", "user@example.com", emojiPassword);
    expect(errors.password).toBe("Password cannot exceed 72 bytes");
  });

  it("validates password update confirmation and uniqueness", () => {
    const sameErrors = validatePasswordUpdateForm(
      "password123",
      "password123",
      "password123"
    );
    expect(sameErrors.newPassword).toBe(
      "New password must be different from current password"
    );

    const mismatchErrors = validatePasswordUpdateForm(
      "oldpass123",
      "newpass123",
      "different123"
    );
    expect(mismatchErrors.confirmPassword).toBe("Passwords do not match");

    expect(
      validatePasswordUpdateForm("oldpass123", "newpass123", "newpass123")
    ).toEqual({});
  });
});

describe("Note Helpers", () => {
  it("validates note title presence and max length", () => {
    expect(validateNoteTitle("   ")).toBe("Note title is required");
    expect(validateNoteTitle("a".repeat(MAX_NOTE_TITLE_LENGTH + 1))).toBe(
      `Note title cannot exceed ${MAX_NOTE_TITLE_LENGTH} characters`
    );
    expect(validateNoteTitle("Valid Note")).toBeUndefined();
  });

  it("strips dangerous HTML and preserves block boundaries in previews", () => {
    const preview = extractNotePreview(
      '<p>alpha</p><p>beta</p><script>alert("xss")</script>'
    );
    expect(preview).toBe("alpha beta");
  });
});
