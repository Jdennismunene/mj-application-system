
import { Router } from "express";

import {
  getNotes,
  createNote,
  updateNote,
  deleteNote,
} from "../controllers/notes.controller.js";

import { authenticateToken } from "../middleware/auth.middleware.js";

const router = Router();

// All Notes endpoints require authentication.
router.use(authenticateToken);

// Retrieve notes
router.get("/", getNotes);

// Create a note
router.post("/", createNote);

// Update a note
router.patch("/:id", updateNote);

// Delete a note
router.delete("/:id", deleteNote);

export default router;
