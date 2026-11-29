"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Pencil, Plus, Trash2, X } from "lucide-react";

const STATUS_META = {
  want_to_read: { label: "Want to Read", dotClass: "", next: "reading" },
  reading: { label: "Reading", dotClass: "status-dot--reading", next: "completed" },
  completed: { label: "Completed", dotClass: "status-dot--completed", next: "want_to_read" },
};

const FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "want_to_read", label: "Want to Read" },
  { value: "reading", label: "Reading" },
  { value: "completed", label: "Completed" },
];

export function BookShelf({ initialBooks, userEmail, userName }) {
  const router = useRouter();
  const [books, setBooks] = useState(initialBooks);
  const [statusFilter, setStatusFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [status, setStatus] = useState("want_to_read");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set();
    for (const b of books) {
      for (const t of b.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [books]);

  const counts = useMemo(() => {
    let reading = 0;
    let completed = 0;
    for (const b of books) {
      if (b.status === "reading") reading++;
      else if (b.status === "completed") completed++;
    }
    return { total: books.length, reading, completed };
  }, [books]);

  const visibleBooks = useMemo(() => {
    return books.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (tagFilter && !b.tags.includes(tagFilter)) return false;
      return true;
    });
  }, [books, statusFilter, tagFilter]);

  function openNewForm() {
    setEditingId(null);
    setTitle("");
    setAuthor("");
    setTagsInput("");
    setStatus("want_to_read");
    setFormError("");
    setFormOpen(true);
  }

  function openEditForm(book) {
    setEditingId(book._id);
    setTitle(book.title);
    setAuthor(book.author);
    setTagsInput(book.tags.join(", "));
    setStatus(book.status);
    setFormError("");
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      const payload = { title, author, tags: tagsInput, status };
      const url = editingId ? `/api/books/${editingId}` : "/api/books";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not save book");
        return;
      }

      if (editingId) {
        setBooks((prev) => prev.map((b) => (b._id === editingId ? data.book : b)));
      } else {
        setBooks((prev) => [data.book, ...prev]);
      }
      setFormOpen(false);
    } catch {
      setFormError("Network error, please try again");
    } finally {
      setSaving(false);
    }
  }

  async function cycleStatus(book) {
    const nextStatus = STATUS_META[book.status].next;
    setBooks((prev) => prev.map((b) => (b._id === book._id ? { ...b, status: nextStatus } : b)));

    const res = await fetch(`/api/books/${book._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (!res.ok) {
      setBooks((prev) => prev.map((b) => (b._id === book._id ? { ...b, status: book.status } : b)));
    }
  }

  async function handleDelete(id) {
    const previous = books;
    setBooks((prev) => prev.filter((b) => b._id !== id));
    const res = await fetch(`/api/books/${id}`, { method: "DELETE" });
    if (!res.ok) setBooks(previous);
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <main className="shelf-shell">
      <div className="shelf-header">
        <div>
          <h1 className="page-title">{userName ? `${userName}'s books` : "Your books"}</h1>
          <p className="shelf-email">{userEmail}</p>
        </div>
        <button type="button" onClick={handleSignOut} className="text-link-btn">
          Sign out
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-cell">
          <div className="stat-label">Total books</div>
          <div className="stat-value">{counts.total}</div>
        </div>
        <div className="stat-cell">
          <div className="stat-label">Reading</div>
          <div className="stat-value stat-value--reading">{counts.reading}</div>
        </div>
        <div className="stat-cell">
          <div className="stat-label">Completed</div>
          <div className="stat-value stat-value--completed">{counts.completed}</div>
        </div>
      </div>

      <div className="controls-bar">
        <div className="filter-tabs">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`filter-tab ${statusFilter === opt.value ? "filter-tab--active" : ""}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={openNewForm} className="btn-primary">
          <Plus size={16} strokeWidth={1.5} />
          Add book
        </button>
      </div>

      {allTags.length > 0 && (
        <div className="tag-bar">
          <span className="tag-bar-label">Tags</span>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
              className={`tag-pill ${tagFilter === tag ? "tag-pill--active" : ""}`}
            >
              {tag}
            </button>
          ))}
          {tagFilter && (
            <button type="button" onClick={() => setTagFilter(null)} className="tag-clear-btn">
              Clear
            </button>
          )}
        </div>
      )}

      {formOpen && (
        <form onSubmit={handleSave} className="book-form">
          <div className="book-form-header">
            <h2 className="book-form-title">{editingId ? "Edit book" : "Add a book"}</h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close form"
              className="icon-btn icon-btn--close"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>

          <div className="book-form-grid">
            <div>
              <label htmlFor="book-title" className="field-label">
                Title
              </label>
              <input
                id="book-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="The Left Hand of Darkness"
                className="field-input field-input--compact"
              />
            </div>

            <div>
              <label htmlFor="book-author" className="field-label">
                Author
              </label>
              <input
                id="book-author"
                type="text"
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Ursula K. Le Guin"
                className="field-input field-input--compact"
              />
            </div>

            <div>
              <label htmlFor="book-tags" className="field-label">
                Tags
              </label>
              <input
                id="book-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="fiction, sci-fi"
                className="field-input field-input--compact"
              />
            </div>

            <div>
              <label htmlFor="book-status" className="field-label">
                Status
              </label>
              <select
                id="book-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="field-select field-select--compact"
              >
                <option value="want_to_read">Want to Read</option>
                <option value="reading">Reading</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {formError && (
            <p className="form-error form-error--compact" role="alert">
              {formError}
            </p>
          )}

          <div className="book-form-actions">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving" : editingId ? "Save changes" : "Save book"}
            </button>
          </div>
        </form>
      )}

      <div className="book-list">
        {visibleBooks.length === 0 ? (
          <div className="book-empty">
            <BookOpen size={20} strokeWidth={1.5} />
            <p>{books.length === 0 ? "No books logged yet" : "No books match this filter"}</p>
          </div>
        ) : (
          visibleBooks.map((book) => {
            const meta = STATUS_META[book.status];
            return (
              <div key={book._id} className="book-row">
                <div className="book-main">
                  <div className="book-title-line">
                    <span className="book-title">{book.title}</span>
                    <span className="book-author">by {book.author}</span>
                  </div>

                  <div className="book-meta">
                    <button
                      type="button"
                      onClick={() => cycleStatus(book)}
                      title="Click to cycle reading status"
                      className="status-pill"
                    >
                      <span className={`status-dot ${meta.dotClass}`} />
                      {meta.label}
                    </button>

                    {book.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
                        className="book-tag"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="book-actions">
                  <button
                    type="button"
                    onClick={() => openEditForm(book)}
                    aria-label={`Edit ${book.title}`}
                    className="icon-btn"
                  >
                    <Pencil size={16} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(book._id)}
                    aria-label={`Delete ${book.title}`}
                    className="icon-btn icon-btn--danger"
                  >
                    <Trash2 size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
