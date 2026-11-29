import mongoose from "mongoose";

export const BOOK_STATUSES = ["want_to_read", "reading", "completed"];

export function normalizeTags(input) {
  const list = Array.isArray(input)
    ? input
    : typeof input === "string"
      ? input.split(",")
      : [];
  const seen = new Set();
  for (const raw of list) {
    if (typeof raw !== "string") continue;
    const tag = raw.trim().toLowerCase();
    if (tag && tag.length <= 32) seen.add(tag);
  }
  return Array.from(seen).slice(0, 10);
}

const bookSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    author: { type: String, required: true, trim: true, maxlength: 140 },
    tags: { type: [String], default: [] },
    status: { type: String, enum: BOOK_STATUSES, default: "want_to_read" },
  },
  { timestamps: true }
);

export const Book = mongoose.models.Book || mongoose.model("Book", bookSchema);
