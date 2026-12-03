import { Schema, model, Document } from "mongoose";

interface ITokenRevocation extends Document {
  tokenHash: string;
  expiresAt?: Date;
}

const tokenRevocationSchema = new Schema<ITokenRevocation>({
  tokenHash: {
    type: String,
    required: true,
    unique: true,
  },
  expiresAt: {
    type: Date,
    expires: 0,
  },
});

export const TokenRevocation = model<ITokenRevocation>(
  "TokenRevocation",
  tokenRevocationSchema
);
