import mongoose from "mongoose";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { Book, BOOK_STATUSES, normalizeTags } from "../models/Book.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const tag = typeof req.query.tag === "string" ? req.query.tag.trim().toLowerCase() : "";

  const filter = { userId: req.user.userId };
  if (status && BOOK_STATUSES.includes(status)) {
    filter.status = status;
  }
  if (tag) {
    filter.tags = tag;
  }

  const books = await Book.find(filter).sort({ updatedAt: -1 }).lean();
  return res.json({ books });
});

router.post("/", async (req, res) => {
  try {
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const author = typeof req.body.author === "string" ? req.body.author.trim() : "";
    const status = BOOK_STATUSES.includes(req.body.status) ? req.body.status : "want_to_read";
    const tags = normalizeTags(req.body.tags);

    if (!title || !author) {
      return res.status(400).json({ error: "Title and author are required" });
    }

    const book = await Book.create({
      userId: req.user.userId,
      title,
      author,
      tags,
      status,
    });

    return res.status(201).json({ book });
  } catch {
    return res.status(500).json({ error: "Could not add book" });
  }
});

router.patch("/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  try {
    const update = {};

    if (typeof req.body.title === "string") {
      const title = req.body.title.trim();
      if (!title) return res.status(400).json({ error: "Title cannot be empty" });
      update.title = title;
    }
    if (typeof req.body.author === "string") {
      const author = req.body.author.trim();
      if (!author) return res.status(400).json({ error: "Author cannot be empty" });
      update.author = author;
    }
    if (req.body.tags !== undefined) {
      update.tags = normalizeTags(req.body.tags);
    }
    if (req.body.status !== undefined) {
      if (!BOOK_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      update.status = req.body.status;
    }

    const book = await Book.findOneAndUpdate(
      { _id: id, userId: req.user.userId },
      { $set: update },
      { new: true, runValidators: true }
    ).lean();

    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }

    return res.json({ book });
  } catch {
    return res.status(500).json({ error: "Could not update book" });
  }
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ error: "Invalid book ID" });
  }

  const deleted = await Book.findOneAndDelete({ _id: id, userId: req.user.userId }).lean();
  if (!deleted) {
    return res.status(404).json({ error: "Book not found" });
  }

  return res.json({ ok: true });
});

export default router;
