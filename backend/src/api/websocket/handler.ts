import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { orchestrator } from '../../core/orchestrator.js';
import type { GridEvent } from '../../../../shared/types/index.js';

export class WebSocketHandler {
  private io: SocketIOServer;
  private unsubscribe: (() => void) | null = null;

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: '*', // Allow all origins for development
        methods: ['GET', 'POST'],
      },
    });

    this.setupEventHandlers();
    this.subscribeToOrchestratorEvents();

    console.log('WebSocket server initialized');
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket) => {
      console.log(`Client connected: ${socket.id}`);

      // Send initial state
      const programs = orchestrator.getAllPrograms();
      socket.emit('initial-state', {
        programs: programs.map((p) => p.toJSON()),
        stats: orchestrator.getStats(),
        status: orchestrator.getStatus(),
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
      });

      // Handle client requests for full state update
      socket.on('request-state', () => {
        const programs = orchestrator.getAllPrograms();
        socket.emit('state-update', {
          programs: programs.map((p) => p.toJSON()),
          stats: orchestrator.getStats(),
          status: orchestrator.getStatus(),
        });
      });
    });
  }

  private subscribeToOrchestratorEvents(): void {
    this.unsubscribe = orchestrator.onEvent((event: GridEvent) => {
      this.io.emit('grid-event', event);
    });
  }

  broadcast(event: string, data: any): void {
    this.io.emit(event, data);
  }

  shutdown(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }

    this.io.close();
    console.log('WebSocket server shut down');
  }
}
