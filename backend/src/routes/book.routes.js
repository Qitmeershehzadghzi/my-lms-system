const express = require("express");
const router = express.Router();
const bookController = require("../controllers/book.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", bookController.getBooks);
router.post("/", allowRoles("superadmin", "admin", "principal"), bookController.createBook);
router.put("/:id", allowRoles("superadmin", "admin", "principal"), bookController.updateBook);
router.delete("/:id", allowRoles("superadmin", "admin", "principal"), bookController.deleteBook);

router.get("/borrowed", bookController.getIssuedBooks);
router.post("/issue", allowRoles("superadmin", "admin", "principal"), bookController.issueBook);
router.put("/return/:borrowId", allowRoles("superadmin", "admin", "principal"), bookController.returnBook);

module.exports = router;
