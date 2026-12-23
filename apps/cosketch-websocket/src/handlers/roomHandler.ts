import { WebSocket } from "ws";
import { logger } from "../utils/logger";
import { deleteUserCanvasInRoom, getUserById } from "@repo/database";
import { addPerson, getPeople, removePerson } from "../utils/presence";
import {
  addUserToRoom,
  isUserInRoom,
  rooms,
  removeUser,
  broadcastToRoom,
} from "../utils/roomManager";

export const handleRoomEvent = async (
  socket: WebSocket,
  message: { type: string; room: string },
  userId: string
) => {
  const { type, room } = message;

  switch (type) {
    case "room:join":
      if (!isUserInRoom(socket, room)) {
        addUserToRoom(socket, room);
        logger.info(`User ${userId} joined room ${room}`);
        await announce(socket, room, userId);
      }
      break;

    case "room:leave":
      if (rooms[room] && isUserInRoom(socket, room)) {
        // Set this to true if you want to remove the user's canvas design when they leave, otherwise set to false.
        await removeUserFromRoom(socket, room, userId, true);
      }
      break;
  }
};

/** Tells the board who has joined, and tells them who is already there. */
const announce = async (socket: WebSocket, room: string, userId: string) => {
  let name = "";
  try {
    name = (await getUserById(userId))?.name?.trim() ?? "";
  } catch (error) {
    logger.error(`Could not look up the name of user ${userId}:`, error);
  }

  // They may have closed the board while their name was being looked up.
  if (!isUserInRoom(socket, room) || socket.readyState !== WebSocket.OPEN) {
    return;
  }

  const person = addPerson(socket, room, { userId, name: name || "Someone" });
  socket.send(
    JSON.stringify({
      type: "presence:sync",
      self: person.id,
      people: getPeople(room),
    })
  );
  broadcastToRoom(
    room,
    { type: "user:connected", message: `${person.name} joined`, person },
    socket
  );
};

// Handle Disconnect (Keep Canvas)
export const handleUserDisconnect = (socket: WebSocket, userId: string) => {
  for (const room in rooms) {
    if (rooms[room] && isUserInRoom(socket, room)) {
      removeUserFromRoom(socket, room, userId, false);
    }
  }
};

// Full Leave (Remove User + Canvas)
export const handleUserLeaveCompletely = async (
  socket: WebSocket,
  userId: string
) => {
  for (const room in rooms) {
    if (rooms[room] && isUserInRoom(socket, room)) {
      await removeUserFromRoom(socket, room, userId, true);
    }
  }
};

// Remove User from Room (Optional Canvas Removal)
export const removeUserFromRoom = async (
  socket: WebSocket,
  room: string,
  userId: string,
  removeCanvas: boolean
) => {
  if (!rooms[room] || !isUserInRoom(socket, room)) {
    logger.warn(
      `User ${userId} tried to leave room ${room}, but either room does not exist or user not in room.`
    );
    return;
  }

  try {
    removeUser(socket, room);
    const person = removePerson(socket, room);
    // Before the slower clean up below, so nobody is left looking at their cursor
    if (person) {
      broadcastToRoom(
        room,
        {
          type: "user:disconnected",
          message: `${person.name} left`,
          id: person.id,
        },
        socket
      );
    }

    const roomSize = rooms[room]?.size || 0;
    logger.info(
      `User ${userId} left room ${room}. Remaining users: ${roomSize}`
    );

    if (removeCanvas) {
      try {
        const response = await deleteUserCanvasInRoom(room, userId);
        if (response) {
          logger.info(`User ${userId}'s canvas removed from room ${room}`);
        } else {
          logger.warn(`No canvas found for user ${userId} in room ${room}`);
        }
      } catch (error) {
        logger.error(`Failed to remove canvas for user ${userId}:`, error);
      }
    }
  } catch (err) {
    logger.error(`Error while removing user ${userId} from room ${room}:`, err);
  } finally {
    if (rooms[room]) {
      cleanupRoom(room);
    }
  }
};

// Remove Room if Empty
const cleanupRoom = (room: string) => {
  const userCount = rooms[room]?.size || 0;

  if (userCount === 0) {
    delete rooms[room];
    logger.info(`Room ${room} deleted (no users left).`);
  }
};
