import type { Person } from "@repo/types";
import { WebSocket } from "ws";

/** Who is on each board, by the socket they are on it with. */
const boards = new Map<string, Map<WebSocket, Person>>();

export const getPeople = (room: string): Person[] =>
  Array.from(boards.get(room)?.values() ?? []);

export const getPerson = (socket: WebSocket, room: string) =>
  boards.get(room)?.get(socket);

export const addPerson = (
  socket: WebSocket,
  room: string,
  { userId, name }: { userId: string; name: string }
): Person => {
  const people = getPeople(room);

  // The same person keeps one colour across tabs. Anyone new gets the first free one.
  let color = people.find((person) => person.userId === userId)?.color;
  if (color === undefined) {
    const taken = new Set(people.map((person) => person.color));
    color = 0;
    while (taken.has(color)) color++;
  }

  const person = { id: crypto.randomUUID(), userId, name, color };
  if (!boards.has(room)) boards.set(room, new Map());
  boards.get(room)!.set(socket, person);
  return person;
};

export const removePerson = (socket: WebSocket, room: string) => {
  const board = boards.get(room);
  const person = board?.get(socket);
  board?.delete(socket);
  if (board?.size === 0) boards.delete(room);
  return person;
};
