import assert from "node:assert/strict";
import { mock, test, TestContext } from "node:test";
import jwt from "jsonwebtoken";
import { NextFunction, Request, Response } from "express";
import { authenticate } from "../src/middlewares/auth.middleware.ts";
import { TokenRevocation } from "../src/models/token-revocation.model.ts";
import {
  hashToken,
  revokeToken,
} from "../src/services/token-revocation.service.ts";

const secret = "test-secret-with-at-least-thirty-two-characters";

interface AuthenticationRequest extends Request {
  user?: Express.Request["user"];
}

const authenticateToken = async (
  token: string
): Promise<{ request: AuthenticationRequest; nextError: unknown }> => {
  const request = {
    headers: { authorization: `Bearer ${token}` },
  } as AuthenticationRequest;
  let nextError: unknown;
  const next: NextFunction = (error?: unknown): void => {
    nextError = error;
  };
  await authenticate(request, {} as Response, next);
  return { request, nextError };
};

const withJwtSecret = (
  t: TestContext,
  jwtSecret: string
): void => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = jwtSecret;
  t.after(() => {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  });
};

test("authentication rejects a revoked token", async (t: TestContext) => {
  const token = jwt.sign(
    { id: "user-1", email: "user@example.com" },
    secret,
    { expiresIn: "5m" }
  );
  const exists = mock.method(
    TokenRevocation,
    "exists",
    async (filter: { tokenHash?: string }) => {
      assert.equal(filter.tokenHash, hashToken(token));
      return { _id: "revoked-token" };
    }
  );
  t.after(() => exists.mock.restore());
  withJwtSecret(t, secret);

  const { nextError } = await authenticateToken(token);
  assert.ok(nextError instanceof Error);
  assert.equal(nextError.message, "Authentication token has been revoked");
});

test("authentication accepts a token that is not revoked", async (t: TestContext) => {
  const token = jwt.sign(
    { id: "user-2", email: "user@example.com" },
    secret,
    { expiresIn: "5m" }
  );
  const exists = mock.method(TokenRevocation, "exists", async () => null);
  t.after(() => exists.mock.restore());
  withJwtSecret(t, secret);

  const { request, nextError } = await authenticateToken(token);
  assert.equal(nextError, undefined);
  assert.equal(request.user?.id, "user-2");
});

test("repeated token revocation is idempotent", async (t: TestContext) => {
  const duplicateKeyError = Object.assign(new Error("Duplicate key"), {
    code: 11000,
  });
  const create = mock.method(TokenRevocation, "create", async () => {
    throw duplicateKeyError;
  });
  t.after(() => create.mock.restore());

  await assert.doesNotReject(revokeToken("already-revoked-token"));
});
