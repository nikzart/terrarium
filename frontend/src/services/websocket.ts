import { io, Socket } from 'socket.io-client';
import type { GridEvent, Program } from '@shared/types';

const WS_URL = 'http://localhost:4000';

export class WebSocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  connect(): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.reconnectAttempts++;

      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('Max reconnection attempts reached');
      }
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onEvent(callback: (event: GridEvent) => void): () => void {
    if (!this.socket) {
      throw new Error('Socket not connected');
    }

    this.socket.on('grid-event', callback);

    return () => {
      this.socket?.off('grid-event', callback);
    };
  }

  onInitialState(
    callback: (data: {
      programs: Program[];
      stats: any;
      status: string;
    }) => void
  ): () => void {
    if (!this.socket) {
      throw new Error('Socket not connected');
    }

    this.socket.on('initial-state', callback);

    return () => {
      this.socket?.off('initial-state', callback);
    };
  }

  onStateUpdate(
    callback: (data: {
      programs: Program[];
      stats: any;
      status: string;
    }) => void
  ): () => void {
    if (!this.socket) {
      throw new Error('Socket not connected');
    }

    this.socket.on('state-update', callback);

    return () => {
      this.socket?.off('state-update', callback);
    };
  }

  requestState(): void {
    if (!this.socket) {
      throw new Error('Socket not connected');
    }

    this.socket.emit('request-state');
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const wsService = new WebSocketService();
