import { cookies } from "next/headers";
import { AuthForm } from "@/components/AuthForm";
import { BookShelf } from "@/components/BookShelf";

export const dynamic = "force-dynamic";

const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";

async function fetchSessionAndBooks() {
  const cookieStore = await cookies();
  const token = cookieStore.get("pbm_token")?.value;
  if (!token) return null;

  const headers = { Cookie: `pbm_token=${encodeURIComponent(token)}` };
  const meRes = await fetch(`${backendUrl}/api/auth/me`, { headers, cache: "no-store" });
  if (!meRes.ok) return null;

  const { user } = await meRes.json();
  const booksRes = await fetch(`${backendUrl}/api/books`, { headers, cache: "no-store" });
  const booksData = booksRes.ok ? await booksRes.json() : { books: [] };

  return { user, books: booksData.books || [] };
}

export default async function HomePage() {
  const session = await fetchSessionAndBooks();
  if (!session) {
    return <AuthForm />;
  }

  return (
    <BookShelf
      initialBooks={session.books}
      userEmail={session.user.email}
      userName={session.user.name}
    />
  );
}
