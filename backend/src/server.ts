import "dotenv/config";
import jwt, { SignOptions } from "jsonwebtoken";
import app from "./app";
import { connectDB } from "./config/db";
import { logger } from "./config/logger";
import { User } from "./models/user.model";
import { Note } from "./models/note.model";
import { TokenRevocation } from "./models/token-revocation.model";

const PORT =
  process.env.PORT !== undefined &&
  process.env.PORT.trim() !== "" &&
  !Number.isNaN(Number(process.env.PORT))
    ? Number(process.env.PORT)
    : 5000;

const PLACEHOLDER_SECRETS = new Set([
  "your_jwt_secret_key_here",
  "yourjwtsecretkeyhere",
  "replace-with-a-strong-random-secret-min-32-chars",
  "changeme",
  "secret",
]);

const validateAuthConfig = (): void => {
  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret || jwtSecret.length < 32 || PLACEHOLDER_SECRETS.has(jwtSecret)) {
    logger.error(
      "Configuration error: JWT_SECRET must be set to a strong non-placeholder secret (at least 32 characters)"
    );
    process.exit(1);
  }

  const expiresIn = (process.env.JWT_EXPIRES_IN || "1d") as SignOptions["expiresIn"];
  try {
    jwt.sign({ id: "startup-check" }, jwtSecret, { expiresIn });
  } catch (error: unknown) {
    logger.error({ err: error }, "Configuration error: JWT_EXPIRES_IN is invalid");
    process.exit(1);
  }
};

const startServer = async (): Promise<void> => {
  try {
    validateAuthConfig();

    await connectDB();
    await Promise.all([User.init(), Note.init(), TokenRevocation.init()]);

    const server = app.listen(PORT, (err?: Error) => {
      if (err) {
        logger.error({ err }, `Failed to bind server to port ${PORT}`);
        process.exit(1);
      }

      const address = server.address();
      const actualPort =
        typeof address === "object" && address !== null ? address.port : PORT;

      logger.info(
        `Server running on port ${actualPort} in ${process.env.NODE_ENV || "development"} mode`
      );
    });
  } catch (error: unknown) {
    logger.error({ err: error }, "Failed to start server");
    process.exit(1);
  }
};

startServer();
