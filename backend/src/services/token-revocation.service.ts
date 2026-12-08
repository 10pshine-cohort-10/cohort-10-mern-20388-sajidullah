import { createHash } from "node:crypto";
import { TokenRevocation } from "../models/token-revocation.model";

export const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

export const isTokenRevoked = async (token: string): Promise<boolean> => {
  const tokenHash = hashToken(token);
  return Boolean(await TokenRevocation.exists({ tokenHash }));
};

export const revokeToken = async (
  token: string,
  expiresAt?: number
): Promise<void> => {
  try {
    await TokenRevocation.create({
      tokenHash: hashToken(token),
      ...(expiresAt !== undefined && {
        expiresAt: new Date(expiresAt * 1000),
      }),
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return;
    }
    throw error;
  }
};
