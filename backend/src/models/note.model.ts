import { Schema, model, Document, Types } from "mongoose";

export interface INote extends Document {
  title: string;
  content: string;
  user: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<INote>(
  {
    title: {
      type: String,
      required: [true, "Note title is required"],
      trim: true,
      minlength: [1, "Note title cannot be empty"],
      maxlength: [120, "Note title cannot exceed 120 characters"],
    },
    content: {
      type: String,
      default: "",
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Note must belong to a user"],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

noteSchema.index({ user: 1, createdAt: -1 });

export const Note = model<INote>("Note", noteSchema);
