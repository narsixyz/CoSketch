import { WebSocket } from "ws";
import { cursorMessageSchema } from "@repo/types";
import { broadcastCursor } from "../utils/roomManager";
import { getPerson } from "../utils/presence";

/** Passes a cursor on to everyone else on the board. Nothing is stored or logged. */
export const handleCursorEvent = (socket: WebSocket, message: unknown) => {
  const parsed = cursorMessageSchema.safeParse(message);
  if (!parsed.success) return;

  const person = getPerson(socket, parsed.data.room);
  if (!person) return;

  const { room, ...cursor } = parsed.data;
  broadcastCursor(room, { ...cursor, id: person.id }, socket);
};
