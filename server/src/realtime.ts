import type { Response } from 'express';

interface SseClient {
  userId: number;
  role: string;
  res: Response;
}

const clients = new Set<SseClient>();

export function registerSseClient(
  userId: number,
  role: string,
  res: Response
): () => void {
  const client: SseClient = { userId, role, res };
  clients.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat\n\n`);
    } catch {
      clearInterval(heartbeat);
      clients.delete(client);
    }
  }, 25000);

  return () => {
    clearInterval(heartbeat);
    clients.delete(client);
  };
}

export function emitUserEvent(
  userId: number,
  eventName: string,
  payload: unknown
): void {
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (client.userId === userId) {
      try {
        client.res.write(serialized);
      } catch {
        clients.delete(client);
      }
    }
  }
}

export function emitRoleEvent(
  role: string,
  eventName: string,
  payload: unknown
): void {
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    if (client.role === role) {
      try {
        client.res.write(serialized);
      } catch {
        clients.delete(client);
      }
    }
  }
}
