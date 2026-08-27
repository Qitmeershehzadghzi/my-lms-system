const Book = require("../models/Book");
const BookBorrow = require("../models/BookBorrow");
const User = require("../models/User.model");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");
const { success } = require("../utils/apiResponse");
const { resolveTenantTarget } = require("../services/tenant.service");
const escapeRegex = require("../utils/escapeRegex");

const getBooks = asyncHandler(async (req, res) => {
  const { category, search, campusId } = req.query;
  const filter = { ...req.tenantFilter };
  if (campusId) filter.campusId = campusId;
  if (category) filter.category = category;
  if (search) {
    filter.$or = [
      { title: { $regex: escapeRegex(search), $options: "i" } },
      { author: { $regex: escapeRegex(search), $options: "i" } },
      { isbn: { $regex: escapeRegex(search), $options: "i" } },
    ];
  }

  const books = await Book.find(filter).sort({ title: 1 });
  return success(res, books, "Books fetched");
});

const createBook = asyncHandler(async (req, res) => {
  const { title, author, isbn, category, quantity, rackNo, campusId } = req.body;
  if (!title || !author) {
    throw new ApiError(400, "title and author are required");
  }

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  const qty = Number(quantity) || 1;

  const book = await Book.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    title,
    author,
    isbn: isbn || "",
    category: category || "General",
    quantity: qty,
    available: qty,
    rackNo: rackNo || "",
  });

  return success(res, book, "Book added to library", 201);
});

const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!book) throw new ApiError(404, "Book not found");

  const fields = ["title", "author", "isbn", "category", "quantity", "available", "rackNo"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) book[f] = req.body[f];
  });

  await book.save();
  return success(res, book, "Book updated successfully");
});

const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findOne({ _id: req.params.id, ...req.tenantFilter });
  if (!book) throw new ApiError(404, "Book not found");

  await Book.deleteOne({ _id: book._id });
  return success(res, { id: req.params.id }, "Book deleted");
});

const issueBook = asyncHandler(async (req, res) => {
  const { bookId, userId, dueDate, campusId } = req.body;
  if (!bookId || !userId || !dueDate) {
    throw new ApiError(400, "bookId, userId, and dueDate are required");
  }

  const book = await Book.findOne({ _id: bookId, ...req.tenantFilter });
  if (!book) throw new ApiError(404, "Book not found");
  if (book.available <= 0) throw new ApiError(400, "No copies available for issue");

  const { schoolId: targetSchoolId, campusId: targetCampusId } = resolveTenantTarget(req, campusId);

  // The borrower must belong to the SAME school the record is written to —
  // otherwise an admin could issue books to users of any other tenant.
  const borrower = await User.findById(userId);
  if (!borrower) throw new ApiError(404, "User not found");
  if (!borrower.schoolId || borrower.schoolId.toString() !== targetSchoolId) {
    throw new ApiError(403, "Borrower is outside your school");
  }

  const borrow = await BookBorrow.create({
    schoolId: targetSchoolId,
    campusId: targetCampusId,
    bookId,
    userId,
    dueDate: new Date(dueDate),
    status: "issued",
  });

  book.available -= 1;
  await book.save();

  return success(res, borrow, "Book issued successfully", 201);
});

const returnBook = asyncHandler(async (req, res) => {
  const { borrowId } = req.params;
  const borrow = await BookBorrow.findOne({ _id: borrowId, ...req.tenantFilter });
  if (!borrow) throw new ApiError(404, "Borrow record not found");

  if (borrow.status === "returned") {
    throw new ApiError(400, "Book has already been returned");
  }

  borrow.status = "returned";
  borrow.returnDate = new Date();
  await borrow.save();

  const book = await Book.findById(borrow.bookId);
  if (book) {
    book.available += 1;
    await book.save();
  }

  return success(res, borrow, "Book returned successfully");
});

const getIssuedBooks = asyncHandler(async (req, res) => {
  const { userId, status, campusId } = req.query;
  const filter = { ...req.tenantFilter };

  if (userId) filter.userId = userId;
  if (status) filter.status = status;
  if (campusId) filter.campusId = campusId;

  if (["student", "teacher"].includes(req.user.role)) {
    filter.userId = req.user.id;
  }

  const records = await BookBorrow.find(filter)
    .populate("bookId", "title author isbn category")
    .populate("userId", "name role grNumber email")
    .sort({ issueDate: -1 });

  return success(res, records, "Issued books fetched");
});

module.exports = {
  getBooks,
  createBook,
  updateBook,
  deleteBook,
  issueBook,
  returnBook,
  getIssuedBooks,
};
