import { useState } from "react";
import { BookOpen, BookmarkCheck } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { Input } from "@/components/ui/input";
import { useFetch } from "@/hooks/useFetch";
import { bookApi } from "@/services/bookApi";

export default function StudentLibrary() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");

  const { data: booksData, loading: booksLoading } = useFetch(
    () =>
      bookApi.getBooks({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        search: search || undefined,
      }),
    [selectedCategory, search],
  );

  const { data: borrowedData } = useFetch(() => bookApi.getBorrowed(), []);

  const books = Array.isArray(booksData?.data)
    ? booksData.data
    : Array.isArray(booksData)
      ? booksData
      : [];
  const borrowed = Array.isArray(borrowedData?.data)
    ? borrowedData.data
    : Array.isArray(borrowedData)
      ? borrowedData
      : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Library Catalog"
        subtitle="Browse available books, track your borrowed items, and check due dates."
      />

      {/* Borrowed Books Section */}
      {borrowed.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold font-display flex items-center gap-2">
            <BookmarkCheck className="size-4 text-primary" /> Currently Borrowed ({borrowed.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {borrowed.map((b) => {
              const isOverdue = b.status === "issued" && new Date(b.dueDate) < new Date();
              return (
                <Card key={b.id || b._id} className="p-4 space-y-2 border border-border">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm leading-tight text-foreground">
                        {b.bookId?.title}
                      </p>
                      <p className="text-xs text-muted-foreground">by {b.bookId?.author}</p>
                    </div>
                    <Badge variant={isOverdue ? "danger" : "primary"}>
                      {isOverdue ? "OVERDUE" : "ISSUED"}
                    </Badge>
                  </div>
                  <div className="pt-2 border-t border-border/50 text-xs text-muted-foreground flex items-center justify-between">
                    <span>
                      Due: <strong>{new Date(b.dueDate).toLocaleDateString()}</strong>
                    </span>
                    <span className="font-mono text-[11px]">
                      Issued: {new Date(b.issueDate).toLocaleDateString()}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Catalog Search & Filters */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search books by title, author, or keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 text-sm"
            />
          </div>
          <div>
            <select
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus:ring-1 focus:ring-ring cursor-pointer"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="all">All Categories</option>
              {[
                "General",
                "Science",
                "Islamic Studies",
                "Mathematics",
                "English Literature",
                "Urdu Literature",
                "History & Pakistan Studies",
                "Computer Science",
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Books Grid */}
        {booksLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-32 rounded-xl bg-muted/40 animate-pulse border border-border"
              />
            ))}
          </div>
        ) : books.length === 0 ? (
          <Card className="p-8 text-center text-muted-foreground">
            <BookOpen className="size-8 mx-auto mb-2 text-muted-foreground/60" />
            <p className="text-sm font-medium">No books match your search query.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => {
              const avail = book.available !== undefined ? book.available : book.quantity;
              const isAvailable = avail > 0;
              return (
                <Card
                  key={book.id || book._id}
                  className="p-4 space-y-3 border border-border flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant="secondary" className="text-[10px]">
                        {book.category}
                      </Badge>
                      <Badge variant={isAvailable ? "success" : "danger"}>
                        {isAvailable ? `${avail} in Library` : "Checked Out"}
                      </Badge>
                    </div>
                    <p className="font-semibold text-sm text-foreground line-clamp-2">
                      {book.title}
                    </p>
                    <p className="text-xs text-muted-foreground">Author: {book.author}</p>
                  </div>

                  <div className="pt-2 border-t border-border/50 text-[11px] text-muted-foreground flex items-center justify-between">
                    <span>
                      Rack: <strong>{book.rackNo || "General"}</strong>
                    </span>
                    {book.isbn && <span className="font-mono">ISBN: {book.isbn}</span>}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
