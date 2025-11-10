export type ProgramStatus = 'active' | 'dormant' | 'dead' | 'evolving';

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Goal {
  id: string;
  description: string;
  priority: number;
  progress: number;
  achieved: boolean;
}

export interface Memory {
  id: string;
  timestamp: number;
  type: 'success' | 'failure' | 'discovery' | 'interaction';
  content: string;
  importance: number;
}

export interface Mutation {
  id: string;
  timestamp: number;
  type: 'code' | 'behavior' | 'goal';
  description: string;
  fitnessChange: number;
}

export interface Tool {
  name: string;
  description: string;
  enabled: boolean;
}

export interface BehaviorConfig {
  aggression: number;       // 0-1: How competitive
  cooperation: number;      // 0-1: How likely to cooperate
  exploration: number;      // 0-1: How much to explore vs exploit
  adaptability: number;     // 0-1: How quickly to evolve
  efficiency: number;       // 0-1: Resource usage efficiency
}

export interface Program {
  id: string;
  name: string;
  generation: number;
  parentId: string | null;

  // Core attributes
  code: string;
  behavior: BehaviorConfig;
  goals: Goal[];

  // State
  position: Vector3;
  energy: number;
  age: number;
  status: ProgramStatus;

  // Evolution
  memory: Memory[];
  fitness: number;
  mutations: Mutation[];

  // Capabilities
  tools: Tool[];

  // Metrics
  successRate: number;
  resourceEfficiency: number;
  offspringCount: number;
  lastSpawnTime: number;

  // Timestamps
  createdAt: number;
  lastActive: number;
}

export interface ProgramStats {
  totalPrograms: number;
  activePrograms: number;
  dormantPrograms: number;
  deadPrograms: number;
  avgFitness: number;
  avgGeneration: number;
  totalEvolutions: number;
}
