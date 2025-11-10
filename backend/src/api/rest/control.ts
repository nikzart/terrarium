import { Router } from 'express';
import { orchestrator } from '../../core/orchestrator.js';
import { grid } from '../../environment/grid.js';
import type {
  ApiResponse,
  SystemControlRequest,
  SystemControlResponse,
  SystemStatsResponse,
  GridConfigRequest,
  GridConfigResponse,
} from '../../../../shared/types/index.js';

export const controlRouter = Router();

// POST /api/control - Control system (start/stop/pause/resume/reset)
controlRouter.post('/', (req, res) => {
  try {
    const body: SystemControlRequest = req.body;

    switch (body.action) {
      case 'start':
        orchestrator.start();
        break;
      case 'stop':
        orchestrator.stop();
        break;
      case 'pause':
        orchestrator.pause();
        break;
      case 'resume':
        orchestrator.resume();
        break;
      case 'reset':
        orchestrator.reset();
        break;
      default:
        return res.status(400).json({
          success: false,
          error: 'Invalid action',
          timestamp: Date.now(),
        });
    }

    const response: ApiResponse<SystemControlResponse> = {
      success: true,
      data: {
        status: orchestrator.getStatus(),
        message: `System ${body.action} successful`,
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});

// GET /api/stats - Get system statistics
controlRouter.get('/stats', (req, res) => {
  try {
    const stats = orchestrator.getStats();

    const response: ApiResponse<SystemStatsResponse> = {
      success: true,
      data: {
        programStats: {
          totalPrograms: stats.totalPrograms,
          activePrograms: stats.activePrograms,
          dormantPrograms: stats.dormantPrograms,
          deadPrograms: stats.deadPrograms,
          avgFitness: stats.avgFitness,
          avgGeneration: stats.avgGeneration,
          totalEvolutions: stats.totalEvolutions,
        },
        systemInfo: {
          uptime: stats.uptime,
          totalEvents: 0, // TODO: implement
          requestsPerMinute: 0, // TODO: implement
          memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024, // MB
        },
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});

// GET /api/config - Get grid configuration
controlRouter.get('/config', (req, res) => {
  try {
    const config = grid.getConfig();

    const response: ApiResponse<GridConfigResponse> = {
      success: true,
      data: {
        config: {
          ...config,
          gridSize: { x: config.sizeX, y: 0, z: config.sizeZ },
        },
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});

// POST /api/config - Update grid configuration
controlRouter.post('/config', (req, res) => {
  try {
    const body: GridConfigRequest = req.body;

    grid.updateConfig({
      maxPrograms: body.maxPrograms,
      resourceRegenRate: body.resourceRegenRate,
      competitionEnabled: body.competitionEnabled,
    });

    const config = grid.getConfig();

    const response: ApiResponse<GridConfigResponse> = {
      success: true,
      data: {
        config: {
          ...config,
          gridSize: { x: config.sizeX, y: 0, z: config.sizeZ },
        },
      },
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});
