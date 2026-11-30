import jwt from "jsonwebtoken";
import type { Server, Socket } from "socket.io";

/**
 * Extend Socket.IO's socket data with the authenticated user ID.
 */
interface AuthenticatedSocket extends Socket {
  data: {
    userId: string;
  };
}

/**
 * Register authentication middleware for Socket.IO.
 */
export const registerSocketAuthentication = (io: Server): void => {
  io.use((socket, next) => {
    try {
      // Get the token sent by the mobile app
      const token = socket.handshake.auth.token;

      // Check whether the token exists
      if (typeof token !== "string" || !token) {
        return next(new Error("Authentication required. Please log in."));
      }

      // Get the same JWT secret used by Express authentication
      const jwtSecret = process.env.JWT_SECRET;

      if (!jwtSecret) {
        console.error("JWT_SECRET is missing from environment variables.");

        return next(new Error("Authentication service is not configured."));
      }

      // Verify the token
      const decoded = jwt.verify(token, jwtSecret);

      // Ensure the token contains a valid user ID
      if (typeof decoded === "string" || typeof decoded.sub !== "string") {
        return next(new Error("Invalid authentication token."));
      }

      // Attach the authenticated user ID to the socket
      (socket as AuthenticatedSocket).data.userId = decoded.sub;

      // Allow the connection to continue
      next();
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        return next(
          new Error("Your session has expired. Please log in again."),
        );
      }

      return next(new Error("Invalid authentication token."));
    }
  });
};
