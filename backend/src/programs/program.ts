import { v4 as uuidv4 } from 'uuid';
import type {
  Program as ProgramType,
  Vector3,
  Goal,
  Memory,
  Mutation,
  Tool,
  BehaviorConfig,
  ProgramStatus,
} from '../../../shared/types/index.js';

// Spawn control constants
const SPAWN_COOLDOWN_MS = 15000; // 15 seconds between spawns
const MAX_OFFSPRING_PER_PROGRAM = 10;
const SPAWN_ENERGY_COST = 50; // Increased from 30

export class Program {
  id: string;
  name: string;
  generation: number;
  parentId: string | null;

  code: string;
  behavior: BehaviorConfig;
  goals: Goal[];

  position: Vector3;
  energy: number;
  age: number;
  status: ProgramStatus;

  memory: Memory[];
  fitness: number;
  mutations: Mutation[];

  tools: Tool[];

  successRate: number;
  resourceEfficiency: number;
  offspringCount: number;
  lastSpawnTime: number;

  createdAt: number;
  lastActive: number;

  constructor(data: Partial<ProgramType> = {}) {
    this.id = data.id || uuidv4();
    this.name = data.name || `Program-${this.id.slice(0, 8)}`;
    this.generation = data.generation || 0;
    this.parentId = data.parentId || null;

    this.code = data.code || '{}';
    this.behavior = data.behavior || this.generateDefaultBehavior();
    this.goals = data.goals || [];

    this.position = data.position || this.randomPosition();
    this.energy = data.energy ?? 100;
    this.age = data.age || 0;
    this.status = data.status || 'active';

    this.memory = data.memory || [];
    this.fitness = data.fitness || 50;
    this.mutations = data.mutations || [];

    this.tools = data.tools || this.getDefaultTools();

    this.successRate = data.successRate || 0;
    this.resourceEfficiency = data.resourceEfficiency || 0.5;
    this.offspringCount = data.offspringCount || 0;
    this.lastSpawnTime = data.lastSpawnTime || 0;

    this.createdAt = data.createdAt || Date.now();
    this.lastActive = data.lastActive || Date.now();
  }

  private generateDefaultBehavior(): BehaviorConfig {
    return {
      aggression: Math.random() * 0.5 + 0.25, // 0.25-0.75
      cooperation: Math.random() * 0.5 + 0.25,
      exploration: Math.random() * 0.5 + 0.25,
      adaptability: Math.random() * 0.5 + 0.25,
      efficiency: Math.random() * 0.5 + 0.25,
    };
  }

  private randomPosition(): Vector3 {
    return {
      x: (Math.random() - 0.5) * 100,
      y: 0,
      z: (Math.random() - 0.5) * 100,
    };
  }

  private getDefaultTools(): Tool[] {
    return [
      { name: 'scan', description: 'Scan nearby area', enabled: true },
      { name: 'move', description: 'Move to a location', enabled: true },
      { name: 'communicate', description: 'Communicate with others', enabled: true },
    ];
  }

  // Core methods
  update(deltaTime: number): void {
    this.age += deltaTime;
    this.lastActive = Date.now();

    // Energy decay
    this.energy = Math.max(0, this.energy - (deltaTime * 0.1));

    // Die if out of energy
    if (this.energy <= 0 && this.status === 'active') {
      this.status = 'dead';
    }

    // Update fitness based on survival
    if (this.status === 'active') {
      this.fitness += deltaTime * 0.01 * this.resourceEfficiency;
    }
  }

  addMemory(type: Memory['type'], content: string, importance: number = 0.5): void {
    const memory: Memory = {
      id: uuidv4(),
      timestamp: Date.now(),
      type,
      content,
      importance,
    };

    this.memory.push(memory);

    // Keep only last 100 memories
    if (this.memory.length > 100) {
      // Remove lowest importance memories
      this.memory.sort((a, b) => b.importance - a.importance);
      this.memory = this.memory.slice(0, 100);
    }
  }

  addMutation(type: Mutation['type'], description: string, fitnessChange: number): void {
    const mutation: Mutation = {
      id: uuidv4(),
      timestamp: Date.now(),
      type,
      description,
      fitnessChange,
    };

    this.mutations.push(mutation);
    this.fitness += fitnessChange;
  }

  addGoal(description: string, priority: number = 0.5): void {
    const goal: Goal = {
      id: uuidv4(),
      description,
      priority,
      progress: 0,
      achieved: false,
    };

    this.goals.push(goal);
  }

  updateGoalProgress(goalId: string, progress: number): boolean {
    const goal = this.goals.find((g) => g.id === goalId);
    if (!goal) return false;

    goal.progress = Math.min(1, Math.max(0, progress));

    if (goal.progress >= 1 && !goal.achieved) {
      goal.achieved = true;
      this.fitness += 10 * goal.priority;
      this.addMemory('success', `Achieved goal: ${goal.description}`, goal.priority);
      return true;
    }

    return false;
  }

  moveTo(target: Vector3, speed: number = 1): void {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance > 0.1) {
      const normalized = {
        x: dx / distance,
        z: dz / distance,
      };

      this.position.x += normalized.x * speed;
      this.position.z += normalized.z * speed;

      // Energy cost for movement
      this.energy -= speed * 0.1;
    }
  }

  spawn(mutationType: 'code' | 'behavior' | 'goal' = 'behavior'): Program {
    // Check spawn cooldown
    const now = Date.now();
    if (now - this.lastSpawnTime < SPAWN_COOLDOWN_MS) {
      throw new Error(`Spawn on cooldown (${Math.ceil((SPAWN_COOLDOWN_MS - (now - this.lastSpawnTime)) / 1000)}s remaining)`);
    }

    // Check max offspring limit
    if (this.offspringCount >= MAX_OFFSPRING_PER_PROGRAM) {
      throw new Error(`Maximum offspring limit reached (${MAX_OFFSPRING_PER_PROGRAM})`);
    }

    // Check sufficient energy
    if (this.energy < SPAWN_ENERGY_COST) {
      throw new Error(`Insufficient energy to spawn (need ${SPAWN_ENERGY_COST}, have ${this.energy.toFixed(1)})`);
    }

    const mutatedBehavior = this.mutateBehavior();
    const offspringName = this.generateOffspringName(mutatedBehavior);

    const offspring = new Program({
      name: offspringName,
      generation: this.generation + 1,
      parentId: this.id,
      position: {
        x: this.position.x + (Math.random() - 0.5) * 10,
        y: 0,
        z: this.position.z + (Math.random() - 0.5) * 10,
      },
      behavior: mutatedBehavior,
      goals: this.goals.map((g) => ({ ...g, id: uuidv4(), progress: 0, achieved: false })),
      code: this.code,
    });

    this.offspringCount++;
    this.energy -= SPAWN_ENERGY_COST;
    this.lastSpawnTime = now;

    return offspring;
  }

  private generateOffspringName(behavior: BehaviorConfig): string {
    // Generate name based on dominant traits
    const traits: string[] = [];

    // Primary trait (strongest characteristic)
    const traitValues = [
      { name: 'Aggressive', value: behavior.aggression },
      { name: 'Cooperative', value: behavior.cooperation },
      { name: 'Explorer', value: behavior.exploration },
      { name: 'Adaptive', value: behavior.adaptability },
      { name: 'Efficient', value: behavior.efficiency },
    ];

    // Sort by value and pick top trait
    traitValues.sort((a, b) => b.value - a.value);
    const primaryTrait = traitValues[0];

    // Add modifier based on secondary trait
    const secondaryTrait = traitValues[1];

    if (primaryTrait.value > 0.7) {
      // Strong primary trait
      if (secondaryTrait.value > 0.6) {
        // Also strong secondary
        traits.push(secondaryTrait.name, primaryTrait.name);
      } else {
        traits.push('Pure', primaryTrait.name);
      }
    } else {
      // Balanced traits
      traits.push('Balanced', primaryTrait.name);
    }

    // Add generation identifier
    const name = `${traits.join(' ')}-G${this.generation + 1}`;

    return name;
  }

  private mutateBehavior(): BehaviorConfig {
    const mutate = (value: number): number => {
      const mutation = (Math.random() - 0.5) * 0.2; // +/- 0.1
      return Math.max(0, Math.min(1, value + mutation));
    };

    return {
      aggression: mutate(this.behavior.aggression),
      cooperation: mutate(this.behavior.cooperation),
      exploration: mutate(this.behavior.exploration),
      adaptability: mutate(this.behavior.adaptability),
      efficiency: mutate(this.behavior.efficiency),
    };
  }

  toJSON(): ProgramType {
    return {
      id: this.id,
      name: this.name,
      generation: this.generation,
      parentId: this.parentId,
      code: this.code,
      behavior: this.behavior,
      goals: this.goals,
      position: this.position,
      energy: this.energy,
      age: this.age,
      status: this.status,
      memory: this.memory,
      fitness: this.fitness,
      mutations: this.mutations,
      tools: this.tools,
      successRate: this.successRate,
      resourceEfficiency: this.resourceEfficiency,
      offspringCount: this.offspringCount,
      lastSpawnTime: this.lastSpawnTime,
      createdAt: this.createdAt,
      lastActive: this.lastActive,
    };
  }
}
