import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";

import { prisma } from "./config/prisma.js";
import authRoutes from "./routes/auth.routes.js";
import messagesRoutes from "./routes/messages.routes.js";
import { registerSocketAuthentication } from "./socket/socket.auth.js";
import { registerMessageHandlers } from "./socket/socket.messages.js";
import { registerCallHandlers } from "./socket/socket.calls.js";
import notesRoutes from "./routes/notes.routes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Root endpoint
app.get("/", (_req, res) => {
  res.json({
    message: "MJ API is running",
  });
});

// Basic server health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "success",
    message: "MJ server is healthy",
  });
});

// Database connection health check
app.get("/api/health/database", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "success",
      message: "MJ database connection is successful",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/messages", messagesRoutes);
app.use("/api/notes", notesRoutes);

// Create the HTTP server using our Express app
const httpServer = createServer(app);

// Attach Socket.IO to the HTTP server
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

// Track active Socket.IO connections for each user.
const onlineUsers = new Map<string, Set<string>>();

// Authenticate Socket.IO connections
registerSocketAuthentication(io);

// Handle authenticated Socket.IO connections
io.on("connection", (socket) => {
  // Get the user ID verified by our authentication middleware
  const userId = socket.data.userId as string;

  // Create a private room for this user
  const userRoom = `user:${userId}`;

  // Join the authenticated user's room
  socket.join(userRoom);

  // Register this socket as an active connection for the user.
  const userConnections = onlineUsers.get(userId) ?? new Set<string>();

  const wasOffline = userConnections.size === 0;

  userConnections.add(socket.id);
  onlineUsers.set(userId, userConnections);

  // A newly connected user is now online.
  if (wasOffline) {
    io.emit("presence:update", {
      userId,
      isOnline: true,
      lastSeenAt: null,
    });
  }

  console.log(`Authenticated user ${userId} connected: ${socket.id}`);

  // Register the real-time message handlers
  registerMessageHandlers(io, socket as any);

  registerCallHandlers(io, socket);

  // Notify this client that its socket is ready
  socket.emit("socket:ready", {
    userId,
  });

  // Listen for the test event from the client
  socket.on("socket:test", (message: unknown) => {
    if (typeof message !== "string") {
      console.warn(`Invalid test event received from user ${userId}`);
      return;
    }

    console.log(`Test event from user ${userId}:`, message);

    socket.emit("socket:test:reply", {
      message: "Server received your test event successfully!",
    });

    // Send the current presence status of all users to this connection.
    void (async () => {
      try {
        const users = await prisma.user.findMany({
          select: {
            id: true,
            lastSeenAt: true,
          },
        });

        socket.emit("presence:initial", {
          users: users.map((user) => ({
            userId: user.id,
            isOnline: onlineUsers.has(user.id),
            lastSeenAt: onlineUsers.has(user.id)
              ? null
              : (user.lastSeenAt?.toISOString() ?? null),
          })),
        });
      } catch (error) {
        console.error("Failed to send initial presence:", error);
      }
    })();
  });

  // Listen for client disconnection
  socket.on("disconnect", async (reason) => {
    console.log(`User ${userId} disconnected:`, reason);

    const userConnections = onlineUsers.get(userId);

    if (!userConnections) return;

    // Remove this disconnected socket.
    userConnections.delete(socket.id);

    // Keep the user online if another device is still connected.
    if (userConnections.size > 0) return;

    // No active connections remain.
    onlineUsers.delete(userId);

    const lastSeenAt = new Date();

    try {
      await prisma.user.update({
        where: { id: userId },
        data: { lastSeenAt },
      });

      // Notify connected clients that this user is offline.
      io.emit("presence:update", {
        userId,
        isOnline: false,
        lastSeenAt: lastSeenAt.toISOString(),
      });
    } catch (error) {
      console.error(`Failed to update last seen for user ${userId}:`, error);
    }
  });
});

// Start server
httpServer.listen(Number(PORT), "0.0.0.0", () => {
  console.log(`MJ server running on port ${PORT}`);
});
