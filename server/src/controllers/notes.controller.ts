import type { Request, Response } from "express";
import { z } from "zod";
import type { Server } from "socket.io";

import { prisma } from "../config/prisma.js";

// ==================================================
// SOCKET.IO NOTIFICATIONS
// ==================================================

function emitNoteEvent(
  req: Request,
  recipientId: string,
  event: "notes:created" | "notes:updated" | "notes:deleted",
  payload: Record<string, unknown>,
) {
  const io = req.app.get("io") as Server | undefined;

  io?.to(`user:${recipientId}`).emit(event, payload);
}

// ==================================================
// VALIDATION
// ==================================================

const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(100),
  content: z.string().trim().min(1).max(10000),
  visibility: z.enum(["SHARED", "PRIVATE"]).default("PRIVATE"),
});

const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    content: z.string().trim().min(1).max(10000).optional(),
  })
  .refine(
    (data) => data.title !== undefined || data.content !== undefined,
    "Provide a title or content to update.",
  );

// ==================================================
// GET ALL NOTES
// ==================================================

export const getNotes = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const notes = await prisma.note.findMany({
      where: {
        OR: [
          { authorId: userId },
          {
            recipientId: userId,
            visibility: "SHARED",
          },
        ],
      },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        recipient: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Notes retrieved successfully.",
      notes,
    });
  } catch (error) {
    console.error("Get notes error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve notes.",
    });
  }
};

// ==================================================
// CREATE NOTE
// ==================================================

export const createNote = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const validation = createNoteSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid note information.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const { title, content, visibility } = validation.data;

    const author = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        isActive: true,
      },
    });

    if (!author || !author.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account not found or inactive.",
      });
    }

    let recipientId: string | null = null;

    if (visibility === "SHARED") {
      const partner = await prisma.user.findFirst({
        where: {
          id: { not: userId },
          isActive: true,
        },
        select: {
          id: true,
        },
      });

      if (!partner) {
        return res.status(404).json({
          success: false,
          message: "No conversation partner was found.",
        });
      }

      recipientId = partner.id;
    }

    const note = await prisma.note.create({
      data: {
        title,
        content,
        visibility,
        authorId: userId,
        recipientId,
      },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        recipient: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    // Notify the recipient only for shared notes.
    if (note.visibility === "SHARED" && note.recipientId) {
      emitNoteEvent(req, note.recipientId, "notes:created", {
        note,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Note created successfully.",
      note,
    });
  } catch (error) {
    console.error("Create note error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create note.",
    });
  }
};

// ==================================================
// UPDATE NOTE
// ==================================================

export const updateNote = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    const noteId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!noteId) {
      return res.status(400).json({
        success: false,
        message: "Note ID is required.",
      });
    }

    const validation = updateNoteSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid note information.",
        errors: validation.error.flatten().fieldErrors,
      });
    }

    const existingNote = await prisma.note.findUnique({
      where: { id: noteId },
      select: {
        id: true,
        authorId: true,
        visibility: true,
        recipientId: true,
      },
    });

    if (!existingNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    if (existingNote.authorId !== userId) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to edit this note.",
      });
    }

    const note = await prisma.note.update({
      where: { id: noteId },
      data: {
        ...(validation.data.title !== undefined && {
          title: validation.data.title,
        }),
        ...(validation.data.content !== undefined && {
          content: validation.data.content,
        }),
      },
      include: {
        author: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
          },
        },
        recipient: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });

    // Notify the recipient after the update succeeds.
    if (note.visibility === "SHARED" && note.recipientId) {
      emitNoteEvent(req, note.recipientId, "notes:updated", {
        note,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Note updated successfully.",
      note,
    });
  } catch (error) {
    console.error("Update note error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update note.",
    });
  }
};

// ==================================================
// DELETE NOTE
// ==================================================

export const deleteNote = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    const noteId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!noteId) {
      return res.status(400).json({
        success: false,
        message: "Note ID is required.",
      });
    }

    const existingNote = await prisma.note.findUnique({
      where: { id: noteId },
      select: {
        id: true,
        authorId: true,
        visibility: true,
        recipientId: true,
      },
    });

    if (!existingNote) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    if (existingNote.authorId !== userId) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this note.",
      });
    }

    await prisma.note.delete({
      where: { id: noteId },
    });

    // Notify the recipient after deletion succeeds.
    if (existingNote.visibility === "SHARED" && existingNote.recipientId) {
      emitNoteEvent(req, existingNote.recipientId, "notes:deleted", {
        noteId: existingNote.id,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Note deleted successfully.",
    });
  } catch (error) {
    console.error("Delete note error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete note.",
    });
  }
};
