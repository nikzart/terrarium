import { Program, ProgramStats } from './program.js';
export interface ApiResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    timestamp: number;
}
export interface CreateProgramRequest {
    name?: string;
    position?: {
        x: number;
        y: number;
        z: number;
    };
    initialGoals?: string[];
    behavior?: Partial<{
        aggression: number;
        cooperation: number;
        exploration: number;
        adaptability: number;
        efficiency: number;
    }>;
}
export interface CreateProgramResponse {
    program: Program;
}
export interface GetProgramsResponse {
    programs: Program[];
    total: number;
}
export interface GetProgramResponse {
    program: Program;
}
export interface UpdateProgramRequest {
    goals?: string[];
    status?: 'active' | 'dormant';
}
export interface ForceEvolutionRequest {
    programId: string;
    mutationType?: 'code' | 'behavior' | 'goal';
}
export interface SystemControlRequest {
    action: 'start' | 'stop' | 'pause' | 'resume' | 'reset';
}
export interface SystemControlResponse {
    status: 'running' | 'stopped' | 'paused';
    message: string;
}
export interface SystemStatsResponse {
    programStats: ProgramStats;
    systemInfo: {
        uptime: number;
        totalEvents: number;
        requestsPerMinute: number;
        memoryUsage: number;
    };
}
export interface GridConfigRequest {
    maxPrograms?: number;
    evolutionRate?: number;
    resourceRegenRate?: number;
    competitionEnabled?: boolean;
}
export interface GridConfigResponse {
    config: {
        maxPrograms: number;
        evolutionRate: number;
        resourceRegenRate: number;
        competitionEnabled: boolean;
        gridSize: {
            x: number;
            y: number;
            z: number;
        };
    };
}
//# sourceMappingURL=api.d.ts.map