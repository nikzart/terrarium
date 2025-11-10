import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { programsRouter } from './api/rest/programs.js';
import { controlRouter } from './api/rest/control.js';
import messagesRouter from './api/rest/messages.js';
import { WebSocketHandler } from './api/websocket/handler.js';
import { orchestrator } from './core/orchestrator.js';
import { closeDatabase } from './database/schema.js';

const app = express();
const server = createServer(app);
const port = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// REST API routes
app.use('/api/programs', programsRouter);
app.use('/api/control', controlRouter);
app.use('/api', messagesRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    orchestrator: orchestrator.getStatus(),
    timestamp: Date.now(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    timestamp: Date.now(),
  });
});

// Initialize WebSocket
const wsHandler = new WebSocketHandler(server);

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down gracefully...');

  orchestrator.stop();
  wsHandler.shutdown();
  closeDatabase();

  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\nShutting down gracefully...');

  orchestrator.stop();
  wsHandler.shutdown();
  closeDatabase();

  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

// Start server
server.listen(port, () => {
  console.log('=================================');
  console.log('    THE GRID - TERRARIUM');
  console.log('=================================');
  console.log(`Server running on port ${port}`);
  console.log(`REST API: http://localhost:${port}/api`);
  console.log(`WebSocket: ws://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/health`);
  console.log('=================================\n');

  // Auto-start orchestrator
  console.log('Starting orchestrator...');
  orchestrator.start();
});
