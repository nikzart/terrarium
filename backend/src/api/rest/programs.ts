import { Router } from 'express';
import { orchestrator } from '../../core/orchestrator.js';
import { grid } from '../../environment/grid.js';
import type {
  ApiResponse,
  CreateProgramRequest,
  GetProgramsResponse,
  GetProgramResponse,
} from '../../../../shared/types/index.js';

export const programsRouter = Router();

// GET /api/programs - Get all programs
programsRouter.get('/', (req, res) => {
  try {
    const programs = orchestrator.getAllPrograms();

    const response: ApiResponse<GetProgramsResponse> = {
      success: true,
      data: {
        programs: programs.map((p) => p.toJSON()),
        total: programs.length,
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

// GET /api/programs/:id - Get specific program
programsRouter.get('/:id', (req, res) => {
  try {
    const program = orchestrator.getProgram(req.params.id);

    if (!program) {
      return res.status(404).json({
        success: false,
        error: 'Program not found',
        timestamp: Date.now(),
      });
    }

    const response: ApiResponse<GetProgramResponse> = {
      success: true,
      data: {
        program: program.toJSON(),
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

// POST /api/programs - Create new program
programsRouter.post('/', (req, res) => {
  try {
    const body: CreateProgramRequest = req.body;

    const program = orchestrator.spawnProgram({
      name: body.name,
      position: body.position,
      behavior: body.behavior as any,
    });

    // Add initial goals if provided
    if (body.initialGoals) {
      for (const goalDesc of body.initialGoals) {
        program.addGoal(goalDesc, 0.7);
      }
    }

    const response: ApiResponse = {
      success: true,
      data: {
        program: program.toJSON(),
      },
      timestamp: Date.now(),
    };

    res.status(201).json(response);
  } catch (error: any) {
    res.status(400).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});

// DELETE /api/programs/:id - Delete program
programsRouter.delete('/:id', (req, res) => {
  try {
    const deleted = orchestrator.deleteProgram(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: 'Program not found',
        timestamp: Date.now(),
      });
    }

    res.json({
      success: true,
      data: { deleted: true },
      timestamp: Date.now(),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});

// POST /api/programs/:id/evolve - Force evolution
programsRouter.post('/:id/evolve', async (req, res) => {
  try {
    const evolved = await orchestrator.forceEvolution(req.params.id);

    if (!evolved) {
      return res.status(400).json({
        success: false,
        error: 'Program not found or not active',
        timestamp: Date.now(),
      });
    }

    const program = orchestrator.getProgram(req.params.id);

    res.json({
      success: true,
      data: {
        program: program?.toJSON(),
      },
      timestamp: Date.now(),
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now(),
    });
  }
});
