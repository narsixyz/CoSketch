import { WebSocket, WebSocketServer } from "ws";
import { authenticateWebSocket } from "../services/auth";
import { getToken } from "../services/getToken";
import {
  handleRoomEvent,
  // removeUserFromRoom,
  handleUserDisconnect,
} from "./roomHandler";
import { handleCanvasEvent } from "./canvasHandler";
import { handleCursorEvent } from "./cursorHandler";
import { logger } from "../utils/logger";
import { PORT } from "../config";
// import { rooms, isUserInRoom } from "../utils/roomManager";

/** How often each connection is checked, in milliseconds. */
const HEARTBEAT = Number(process.env.HEARTBEAT_MS) || 30_000;

export const setupWebSocketServer = (wss: WebSocketServer) => {
  // A laptop that sleeps or loses its network never says goodbye. Anyone who
  // misses a whole beat is dropped, so they don't stay on the board as a ghost.
  const answered = new WeakSet<WebSocket>();
  const heartbeat = setInterval(() => {
    wss.clients.forEach((socket) => {
      if (!answered.has(socket)) {
        socket.terminate();
        return;
      }
      answered.delete(socket);
      socket.ping();
    });
  }, HEARTBEAT);
  wss.on("close", () => clearInterval(heartbeat));

  wss.on("connection", (socket, request) => {
    const url = request.url;
    if (!url) {
      logger.error("Connection request missing URL");
      socket.close();
      return;
    }

    const token = getToken(url);
    const userAuthenticated = authenticateWebSocket(token);

    if (!userAuthenticated) {
      logger.warn("Unauthorized WebSocket connection attempt");
      socket.close();
      return;
    }

    const userId = userAuthenticated.id;
    logger.info(`User ${userId} connected`);

    answered.add(socket);
    socket.on("pong", () => answered.add(socket));

    // Handle incoming messages
    socket.on("message", (data) => {
      try {
        const message = JSON.parse(data.toString());

        switch (message.type) {
          case "room:join":
          case "room:leave":
            handleRoomEvent(socket, message, userId);
            break;

          case "canvas:draw":
          case "canvas:clear":
          case "canvas:erase":
          case "canvas:update":
            handleCanvasEvent(socket, message, userId);
            break;

          case "cursor:move":
          case "cursor:leave":
            handleCursorEvent(socket, message);
            break;

          default:
            logger.warn(`Unknown message type received: ${message.type}`);
        }
      } catch (error) {
        logger.error("Invalid message format", error);
      }
    });

    // Handle disconnection
    socket.on("close", () => {
      logger.info(`User ${userId} disconnected`);
      handleUserDisconnect(socket, userId); // uses userId to fully clean up rooms
    });
  });

  wss.on("listening", () => {
    logger.info(`WebSocket server is running on ws://localhost:${PORT}`);
  });
};
