import assert from "node:assert/strict";
import { mock, test } from "node:test";
import jwt from "jsonwebtoken";
import { authenticate } from "../src/middlewares/auth.middleware.ts";
import { TokenRevocation } from "../src/models/token-revocation.model.ts";
import { hashToken } from "../src/services/token-revocation.service.ts";

const secret = "test-secret-with-at-least-thirty-two-characters";

const authenticateToken = async (token) => {
  const request = {
    headers: { authorization: `Bearer ${token}` },
  };
  let nextError;
  await authenticate(request, {}, (error) => {
    nextError = error;
  });
  return { request, nextError };
};

test("authentication rejects a revoked token", async (t) => {
  const token = jwt.sign(
    { id: "user-1", email: "user@example.com" },
    secret,
    { expiresIn: "5m" }
  );
  const exists = mock.method(TokenRevocation, "exists", async (filter) => {
    assert.equal(filter.tokenHash, hashToken(token));
    return { _id: "revoked-token" };
  });
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  t.after(() => {
    exists.mock.restore();
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const { nextError } = await authenticateToken(token);
  assert.equal(nextError.statusCode, 401);
  assert.equal(nextError.message, "Authentication token has been revoked");
});

test("authentication accepts a token that is not revoked", async (t) => {
  const token = jwt.sign(
    { id: "user-2", email: "user@example.com" },
    secret,
    { expiresIn: "5m" }
  );
  const exists = mock.method(TokenRevocation, "exists", async () => null);
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  t.after(() => {
    exists.mock.restore();
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });

  const { request, nextError } = await authenticateToken(token);
  assert.equal(nextError, undefined);
  assert.equal(request.user.id, "user-2");
});
