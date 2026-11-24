import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { prisma } from "./config/prisma.js";
import authRoutes from "./routes/auth.routes.js";

dotenv.config();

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

// Start server
app.listen(Number(PORT), "0.0.0.0", () => {
  console.log(`MJ server running on port ${PORT}`);
});
