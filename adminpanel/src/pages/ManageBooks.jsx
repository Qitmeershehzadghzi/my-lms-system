import { useState } from "react";
import { Plus, BookmarkCheck, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { bookApi } from "@/services/bookApi";
import { studentApi } from "@/services/studentApi";
import { teacherApi } from "@/services/teacherApi";

const CATEGORIES = [
  "General",
  "Science",
  "Islamic Studies",
  "Mathematics",
  "English Literature",
  "Urdu Literature",
  "History & Pakistan Studies",
  "Computer Science",
];

export function ManageBooks() {
  const [activeTab, setActiveTab] = useState("catalog"); // "catalog" | "borrowings"
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const {
    data: booksData,
    loading: booksLoading,
    refetch: refetchBooks,
  } = useFetch(
    () =>
      bookApi.getBooks({
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        search: searchQuery || undefined,
      }),
    [selectedCategory, searchQuery],
  );

  const {
    data: borrowedData,
    loading: borrowedLoading,
    refetch: refetchBorrowed,
  } = useFetch(() => bookApi.getIssuedBooks(), []);

  const { data: studentsData } = useFetch(() => studentApi.getStudents(), []);
  const { data: teachersData } = useFetch(() => teacherApi.getTeachers(), []);

  const books = Array.isArray(booksData?.data)
    ? booksData.data
    : Array.isArray(booksData)
      ? booksData
      : [];
  const borrowings = Array.isArray(borrowedData?.data)
    ? borrowedData.data
    : Array.isArray(borrowedData)
      ? borrowedData
      : [];

  const studentsList = Array.isArray(studentsData?.data)
    ? studentsData.data
    : Array.isArray(studentsData)
      ? studentsData
      : [];
  const teachersList = Array.isArray(teachersData?.data)
    ? teachersData.data
    : Array.isArray(teachersData)
      ? teachersData
      : [];
  const allUsers = [
    ...studentsList.map((s) => ({ ...s, userType: "Student" })),
    ...teachersList.map((t) => ({ ...t, userType: "Teacher" })),
  ];

  // Add/Edit Book Modal State
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState(null);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [category, setCategory] = useState("General");
  const [quantity, setQuantity] = useState("1");
  const [rackNo, setRackNo] = useState("");
  const [busyBook, setBusyBook] = useState(false);

  // Issue Book Modal State
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  });
  const [busyIssue, setBusyIssue] = useState(false);

  const openAddBook = () => {
    setEditingBookId(null);
    setTitle("");
    setAuthor("");
    setIsbn("");
    setCategory("General");
    setQuantity("1");
    setRackNo("");
    setBookModalOpen(true);
  };

  const openEditBook = (b) => {
    setEditingBookId(b.id || b._id);
    setTitle(b.title || "");
    setAuthor(b.author || "");
    setIsbn(b.isbn || "");
    setCategory(b.category || "General");
    setQuantity(b.quantity || "1");
    setRackNo(b.rackNo || "");
    setBookModalOpen(true);
  };

  const handleSaveBook = async () => {
    if (!title || !author) {
      toast.error("Book title and author are required");
      return;
    }
    setBusyBook(true);
    const payload = {
      title,
      author,
      isbn,
      category,
      quantity: Number(quantity) || 1,
      rackNo,
    };

    let res;
    if (editingBookId) {
      res = await bookApi.updateBook(editingBookId, payload);
    } else {
      res = await bookApi.createBook(payload);
    }
    setBusyBook(false);

    if (!res.success) {
      toast.error(res.message || "Failed to save book");
      return;
    }

    toast.success(editingBookId ? "Book updated" : "Book added to library catalog");
    setBookModalOpen(false);
    void refetchBooks();
  };

  const openIssueModal = (bookId = "") => {
    setSelectedBookId(bookId);
    setSelectedUserId("");
    const d = new Date();
    d.setDate(d.getDate() + 14);
    setDueDate(d.toISOString().split("T")[0]);
    setIssueModalOpen(true);
  };

  const handleIssueBook = async () => {
    if (!selectedBookId || !selectedUserId || !dueDate) {
      toast.error("Please select a book, borrower, and return due date");
      return;
    }
    setBusyIssue(true);
    const res = await bookApi.issueBook({
      bookId: selectedBookId,
      userId: selectedUserId,
      dueDate,
    });
    setBusyIssue(false);

    if (!res.success) {
      toast.error(res.message || "Failed to issue book");
      return;
    }

    toast.success("Book issued successfully");
    setIssueModalOpen(false);
    void refetchBooks();
    void refetchBorrowed();
  };

  const handleReturnBook = async (borrowId) => {
    const res = await bookApi.returnBook(borrowId);
    if (!res.success) {
      toast.error(res.message || "Failed to return book");
      return;
    }
    toast.success("Book returned to catalog");
    void refetchBooks();
    void refetchBorrowed();
  };

  const catalogColumns = [
    {
      key: "title",
      header: "Title & Author",
      cell: (r) => (
        <div>
          <p className="font-semibold text-sm text-foreground">{r.title}</p>
          <p className="text-xs text-muted-foreground">by {r.author}</p>
          {r.isbn && (
            <span className="font-mono text-[10px] text-muted-foreground block">
              ISBN: {r.isbn}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "category",
      header: "Category",
      cell: (r) => <Badge variant="secondary">{r.category}</Badge>,
    },
    {
      key: "rack",
      header: "Rack / Shelf",
      cell: (r) => <span className="text-xs font-mono font-medium">{r.rackNo || "—"}</span>,
    },
    {
      key: "availability",
      header: "Availability",
      cell: (r) => {
        const avail = r.available !== undefined ? r.available : r.quantity;
        const isAvailable = avail > 0;
        return (
          <div>
            <Badge variant={isAvailable ? "default" : "destructive"}>
              {avail} / {r.quantity} Available
            </Badge>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => {
        const avail = r.available !== undefined ? r.available : r.quantity;
        return (
          <div className="flex items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-xs"
              disabled={avail <= 0}
              onClick={() => openIssueModal(r.id || r._id)}
            >
              <BookmarkCheck className="size-3.5 mr-1" /> Issue
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-xs"
              onClick={() => openEditBook(r)}
            >
              Edit
            </Button>
          </div>
        );
      },
    },
  ];

  const borrowColumns = [
    {
      key: "book",
      header: "Book",
      cell: (r) => (
        <div>
          <p className="font-semibold text-sm text-foreground">{r.bookId?.title || "Book"}</p>
          <p className="text-xs text-muted-foreground">{r.bookId?.author}</p>
        </div>
      ),
    },
    {
      key: "borrower",
      header: "Borrower",
      cell: (r) => (
        <div>
          <p className="font-medium text-sm text-foreground">{r.userId?.name || "User"}</p>
          <span className="text-[11px] font-mono text-muted-foreground">
            {r.userId?.role?.toUpperCase()} · GR: {r.userId?.grNumber || "N/A"}
          </span>
        </div>
      ),
    },
    {
      key: "issueDate",
      header: "Issue Date",
      cell: (r) => (
        <span className="text-xs text-muted-foreground">
          {new Date(r.issueDate).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "dueDate",
      header: "Due Date",
      cell: (r) => {
        const isOverdue = r.status === "issued" && new Date(r.dueDate) < new Date();
        return (
          <span
            className={`text-xs font-medium ${isOverdue ? "text-rose font-bold" : "text-foreground"}`}
          >
            {new Date(r.dueDate).toLocaleDateString()}
            {isOverdue && <span className="block text-[10px] text-rose">OVERDUE</span>}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={r.status === "returned" ? "default" : "secondary"}>
          {r.status?.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) =>
        r.status === "issued" ? (
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={() => void handleReturnBook(r.id || r._id)}
          >
            <RotateCcw className="size-3.5 mr-1 text-success" /> Mark Returned
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Returned</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Management"
        subtitle="Catalog school books, manage book issues, and track active student and teacher borrowings."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => openIssueModal()}>
              <BookmarkCheck className="size-4 mr-1.5" /> Issue Book
            </Button>
            <Button onClick={openAddBook}>
              <Plus className="size-4 mr-1.5" /> Add Book to Catalog
            </Button>
          </div>
        }
      />

      {/* Version 2.0 Staging Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded-md font-bold uppercase tracking-wider text-[10px] bg-amber-500 text-black">
            Version 2.0
          </span>
          <span className="text-amber-800 dark:text-amber-300 font-medium">
            Library Catalog & Circulation Desk is queued for <strong>Version 2.0</strong> release. Complete catalog and issue/return interface is live for staging preview.
          </span>
        </div>
        <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400 shrink-0">
          Coming Soon
        </Badge>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border gap-4">
        <button
          onClick={() => setActiveTab("catalog")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "catalog"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Book Catalog ({books.length})
        </button>
        <button
          onClick={() => setActiveTab("borrowings")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "borrowings"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Circulation & Issued Books ({borrowings.length})
        </button>
      </div>

      {activeTab === "catalog" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-muted/20 p-3 rounded-xl border border-border">
            <div className="sm:col-span-2">
              <Label className="text-xs text-muted-foreground mb-1 block">Search Catalog</Label>
              <Input
                placeholder="Search by title, author, or ISBN..."
                className="h-9 text-xs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground mb-1 block">Filter by Category</Label>
              <select
                className="field field-select h-9 text-xs"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            columns={catalogColumns}
            rows={books}
            loading={booksLoading}
            rowKey={(r) => r.id || r._id}
            searchPlaceholder="Filter catalog..."
            emptyTitle="No books in library catalog"
            emptyDescription="Click 'Add Book to Catalog' to register books."
          />
        </div>
      ) : (
        <DataTable
          columns={borrowColumns}
          rows={borrowings}
          loading={borrowedLoading}
          rowKey={(r) => r.id || r._id}
          searchPlaceholder="Search active borrowings by book title or borrower..."
          emptyTitle="No active borrowings"
          emptyDescription="Click 'Issue Book' to check out a book to a student or teacher."
        />
      )}

      {/* Add / Edit Book Modal */}
      <Modal
        open={bookModalOpen}
        onOpenChange={setBookModalOpen}
        title={editingBookId ? "Edit Book Details" : "Add Book to Library"}
        description="Register title, author, ISBN, and quantity for library inventory."
        footer={
          <Button disabled={!title || !author || busyBook} onClick={() => void handleSaveBook()}>
            {busyBook ? "Saving..." : editingBookId ? "Update Book" : "Add Book"}
          </Button>
        }
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Book Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Oxford Progressive English Book 8"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Author / Writer *</Label>
              <Input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Rachel Redford"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <select
                className="field field-select h-10 text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Total Copies</Label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="5"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Rack / Shelf #</Label>
              <Input
                value={rackNo}
                onChange={(e) => setRackNo(e.target.value)}
                placeholder="e.g. R-12B"
              />
            </div>

            <div className="space-y-1.5">
              <Label>ISBN (optional)</Label>
              <Input
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-019..."
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Issue Book Modal */}
      <Modal
        open={issueModalOpen}
        onOpenChange={setIssueModalOpen}
        title="Issue Book to Borrower"
        description="Check out a book to an active student or teacher."
        footer={
          <Button
            disabled={!selectedBookId || !selectedUserId || !dueDate || busyIssue}
            onClick={() => void handleIssueBook()}
          >
            {busyIssue ? "Issuing..." : "Confirm Issue"}
          </Button>
        }
      >
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Label>Select Book *</Label>
            <select
              className="field field-select h-10 text-sm"
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
            >
              <option value="">Choose Book</option>
              {books.map((b) => (
                <option
                  key={b.id || b._id}
                  value={b.id || b._id}
                  disabled={(b.available || b.quantity) <= 0}
                >
                  {b.title} (Available: {b.available !== undefined ? b.available : b.quantity})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Borrower (Student / Teacher) *</Label>
            <select
              className="field field-select h-10 text-sm"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
            >
              <option value="">Choose Borrower</option>
              {allUsers.map((u) => (
                <option key={u.id || u._id} value={u.id || u._id}>
                  {u.name} ({u.userType}) — {u.grNumber || u.email}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Return Due Date *</Label>
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
