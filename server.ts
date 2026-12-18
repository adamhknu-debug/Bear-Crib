/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface RoomPlayer {
  id: 'p1' | 'p2';
  name: string;
  token: string;
}

interface GameRoom {
  id: string;
  createdAt: number;
  lastActivity: number;
  p1: RoomPlayer;
  p2: RoomPlayer | null;
  gameState: Record<string, unknown>;
  listeners: Array<(data: string) => void>;
}

const rooms = new Map<string, GameRoom>();

// Clean up stale rooms older than 4 hours
setInterval(() => {
  const now = Date.now();
  for (const [id, room] of rooms.entries()) {
    if (now - room.lastActivity > 4 * 60 * 60 * 1000) {
      rooms.delete(id);
    }
  }
}, 30 * 60 * 1000);

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BEAR-${code}`;
}

function broadcastRoom(room: GameRoom, event: Record<string, unknown>) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  room.listeners.forEach((listener) => {
    try {
      listener(payload);
    } catch {
      // ignore
    }
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Route: Create an Online Room
  app.post('/api/rooms/create', (req: Request, res: Response) => {
    const { playerName, initialState } = req.body;
    let roomId = generateRoomCode();
    while (rooms.has(roomId)) {
      roomId = generateRoomCode();
    }

    const p1Token = `p1_${Math.random().toString(36).substring(2, 10)}`;
    const newRoom: GameRoom = {
      id: roomId,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      p1: {
        id: 'p1',
        name: playerName || 'Player 1',
        token: p1Token,
      },
      p2: null,
      gameState: initialState || {},
      listeners: [],
    };

    rooms.set(roomId, newRoom);
    console.log(`[Online Room] Created ${roomId} by ${newRoom.p1.name}`);

    res.json({
      success: true,
      roomId,
      playerRole: 'p1',
      playerToken: p1Token,
      room: {
        id: roomId,
        p1Name: newRoom.p1.name,
        p2Name: null,
      },
    });
  });

  // API Route: Check Room status
  app.get('/api/rooms/:roomId', (req: Request, res: Response) => {
    const roomId = req.params.roomId.toUpperCase();
    const room = rooms.get(roomId);

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json({
      id: room.id,
      p1Name: room.p1.name,
      p2Name: room.p2?.name || null,
      isFull: !!room.p2,
      gameState: room.gameState,
    });
  });

  // API Route: Join an Online Room
  app.post('/api/rooms/join', (req: Request, res: Response) => {
    const { roomId: rawRoomId, playerName, playerToken } = req.body;
    if (!rawRoomId) {
      return res.status(400).json({ error: 'Room code required' });
    }

    const roomId = rawRoomId.toUpperCase();
    const room = rooms.get(roomId);
    if (!room) {
      return res.status(404).json({ error: 'Room not found. Check code and try again.' });
    }

    room.lastActivity = Date.now();

    // Check if reconnecting as P1
    if (playerToken && room.p1.token === playerToken) {
      return res.json({
        success: true,
        roomId,
        playerRole: 'p1',
        playerToken: room.p1.token,
        room: {
          id: room.id,
          p1Name: room.p1.name,
          p2Name: room.p2?.name || null,
        },
        gameState: room.gameState,
      });
    }

    // Check if reconnecting as P2
    if (playerToken && room.p2 && room.p2.token === playerToken) {
      return res.json({
        success: true,
        roomId,
        playerRole: 'p2',
        playerToken: room.p2.token,
        room: {
          id: room.id,
          p1Name: room.p1.name,
          p2Name: room.p2.name,
        },
        gameState: room.gameState,
      });
    }

    // New Player 2 joining
    if (room.p2 && room.p2.token !== playerToken) {
      return res.status(409).json({ error: 'This game room is already full (2 players).' });
    }

    const p2Token = `p2_${Math.random().toString(36).substring(2, 10)}`;
    room.p2 = {
      id: 'p2',
      name: playerName || 'Player 2',
      token: p2Token,
    };

    console.log(`[Online Room] ${playerName} joined room ${roomId} as Player 2`);

    // Notify Player 1
    broadcastRoom(room, {
      type: 'PLAYER_JOINED',
      p2Name: room.p2.name,
    });

    res.json({
      success: true,
      roomId,
      playerRole: 'p2',
      playerToken: p2Token,
      room: {
        id: room.id,
        p1Name: room.p1.name,
        p2Name: room.p2.name,
      },
      gameState: room.gameState,
    });
  });

  // API Route: Server-Sent Events (SSE) for Realtime Updates
  app.get('/api/rooms/:roomId/events', (req: Request, res: Response) => {
    const roomId = req.params.roomId.toUpperCase();
    const room = rooms.get(roomId);

    if (!room) {
      return res.status(404).send('Room not found');
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    });
    res.flushHeaders?.();

    // Send initial handshake
    res.write(`data: ${JSON.stringify({ type: 'CONNECTED', roomId, p1Name: room.p1.name, p2Name: room.p2?.name || null, gameState: room.gameState })}\n\n`);

    const listener = (data: string) => {
      res.write(data);
    };

    room.listeners.push(listener);

    // Keep-alive ping every 15s to keep mobile connection open
    const pingInterval = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(pingInterval);
      room.listeners = room.listeners.filter((l) => l !== listener);
    });
  });

  // API Route: Broadcast State/Action
  app.post('/api/rooms/:roomId/action', (req: Request, res: Response) => {
    const roomId = req.params.roomId.toUpperCase();
    const { playerToken, actionType, payload, newGameState } = req.body;
    const room = rooms.get(roomId);

    if (!room) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Verify player token
    const isP1 = room.p1.token === playerToken;
    const isP2 = room.p2?.token === playerToken;

    if (!isP1 && !isP2) {
      return res.status(403).json({ error: 'Unauthorized player token' });
    }

    room.lastActivity = Date.now();

    if (newGameState) {
      room.gameState = newGameState;
    }

    // Broadcast to both players
    broadcastRoom(room, {
      type: 'ROOM_ACTION',
      fromRole: isP1 ? 'p1' : 'p2',
      actionType,
      payload,
      gameState: room.gameState,
    });

    res.json({ success: true });
  });

  // Mount Vite middleware in dev, static files in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`2 Bears Cribbage Server active on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start 2 Bears Cribbage Server:', err);
});
