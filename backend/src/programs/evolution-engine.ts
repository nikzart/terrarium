import { Program } from './program.js';
import { llmClient } from '../core/llm-client.js';

export interface EvolutionConfig {
  mutationRate: number; // 0-1: Probability of mutation per cycle
  selectionPressure: number; // 0-1: How strongly fitness affects selection
  diversityBonus: number; // 0-1: Bonus for unique behaviors
}

export class EvolutionEngine {
  private config: EvolutionConfig;

  constructor(config: Partial<EvolutionConfig> = {}) {
    this.config = {
      mutationRate: config.mutationRate ?? 0.1,
      selectionPressure: config.selectionPressure ?? 0.7,
      diversityBonus: config.diversityBonus ?? 0.3,
    };
  }

  async evolveProgram(program: Program): Promise<{
    evolved: boolean;
    mutationType?: 'code' | 'behavior' | 'goal';
    description?: string;
  }> {
    // Check if program should evolve
    const shouldEvolve =
      Math.random() < program.behavior.adaptability * this.config.mutationRate;

    if (!shouldEvolve || program.status !== 'active') {
      return { evolved: false };
    }

    // Determine mutation type based on behavior
    const mutationType = this.selectMutationType(program);

    try {
      program.status = 'evolving';

      switch (mutationType) {
        case 'code':
          return await this.evolveCode(program);
        case 'behavior':
          return await this.evolveBehavior(program);
        case 'goal':
          return await this.evolveGoals(program);
      }
    } catch (error) {
      console.error('Evolution failed:', error);
      program.status = 'active';
      return { evolved: false };
    } finally {
      if (program.status === 'evolving') {
        program.status = 'active';
      }
    }
  }

  private selectMutationType(program: Program): 'code' | 'behavior' | 'goal' {
    const weights = {
      code: program.fitness < 50 ? 0.3 : 0.2, // More code changes when struggling
      behavior: 0.5, // Most common
      goal: program.goals.filter((g) => !g.achieved).length < 2 ? 0.3 : 0.1,
    };

    const rand = Math.random();
    let sum = 0;

    for (const [type, weight] of Object.entries(weights)) {
      sum += weight;
      if (rand < sum) {
        return type as 'code' | 'behavior' | 'goal';
      }
    }

    return 'behavior';
  }

  private async evolveCode(program: Program): Promise<{
    evolved: boolean;
    mutationType: 'code';
    description: string;
  }> {
    const memories = program.memory
      .slice(-10)
      .map((m) => m.content);

    const result = await llmClient.evolveProgramCode(
      program.code,
      program.fitness,
      memories
    );

    const oldFitness = program.fitness;
    const fitnessChange = (Math.random() - 0.3) * 10; // Slightly biased positive

    program.code = result.newCode;
    program.addMutation('code', result.mutationDescription, fitnessChange);
    program.addMemory(
      fitnessChange > 0 ? 'success' : 'failure',
      `Code evolution: ${result.mutationDescription}`,
      Math.abs(fitnessChange) / 10
    );

    return {
      evolved: true,
      mutationType: 'code',
      description: result.mutationDescription,
    };
  }

  private async evolveBehavior(program: Program): Promise<{
    evolved: boolean;
    mutationType: 'behavior';
    description: string;
  }> {
    // Mutate behavior parameters
    const oldBehavior = { ...program.behavior };

    const mutations: string[] = [];

    for (const [key, value] of Object.entries(program.behavior)) {
      if (Math.random() < 0.3) {
        // 30% chance to mutate each trait
        const change = (Math.random() - 0.5) * 0.3; // +/- 0.15
        const newValue = Math.max(0, Math.min(1, value + change));
        (program.behavior as any)[key] = newValue;

        const direction = change > 0 ? 'increased' : 'decreased';
        mutations.push(`${key} ${direction} by ${Math.abs(change * 100).toFixed(1)}%`);
      }
    }

    if (mutations.length === 0) {
      return {
        evolved: false,
        mutationType: 'behavior',
        description: 'No behavior changes',
      };
    }

    const description = `Behavior evolved: ${mutations.join(', ')}`;
    const fitnessChange = (Math.random() - 0.4) * 5; // Slightly biased positive

    program.addMutation('behavior', description, fitnessChange);
    program.addMemory(
      fitnessChange > 0 ? 'success' : 'failure',
      description,
      Math.abs(fitnessChange) / 5
    );

    return {
      evolved: true,
      mutationType: 'behavior',
      description,
    };
  }

  private async evolveGoals(program: Program): Promise<{
    evolved: boolean;
    mutationType: 'goal';
    description: string;
  }> {
    // Remove achieved goals
    program.goals = program.goals.filter((g) => !g.achieved);

    // Generate new goal if needed
    if (program.goals.length < 3) {
      const goalTemplates = [
        'Optimize energy efficiency',
        'Explore new areas of the grid',
        'Establish cooperation with other programs',
        'Increase fitness score',
        'Develop new strategies',
        'Accumulate knowledge',
        'Spawn successful offspring',
        'Adapt to environment changes',
      ];

      const newGoalDesc =
        goalTemplates[Math.floor(Math.random() * goalTemplates.length)];
      program.addGoal(newGoalDesc, Math.random() * 0.5 + 0.5);

      const description = `New goal: ${newGoalDesc}`;
      program.addMutation('goal', description, 2);
      program.addMemory('discovery', description, 0.6);

      return {
        evolved: true,
        mutationType: 'goal',
        description,
      };
    }

    // Adjust goal priorities
    program.goals.forEach((goal) => {
      if (Math.random() < 0.3) {
        goal.priority = Math.max(0, Math.min(1, goal.priority + (Math.random() - 0.5) * 0.2));
      }
    });

    return {
      evolved: true,
      mutationType: 'goal',
      description: 'Goal priorities adjusted',
    };
  }

  // Selection for reproduction
  selectParents(programs: Program[], count: number = 2): Program[] {
    // Fitness-proportionate selection
    const activePrograms = programs.filter(
      (p) => p.status === 'active' && p.energy > 40
    );

    if (activePrograms.length < count) {
      return activePrograms;
    }

    // Calculate selection probabilities
    const totalFitness = activePrograms.reduce((sum, p) => sum + Math.max(1, p.fitness), 0);

    const selected: Program[] = [];

    while (selected.length < count) {
      let rand = Math.random() * totalFitness;
      let sum = 0;

      for (const program of activePrograms) {
        sum += Math.max(1, program.fitness);
        if (rand <= sum && !selected.includes(program)) {
          selected.push(program);
          break;
        }
      }
    }

    return selected;
  }

  // Calculate program diversity score
  calculateDiversity(programs: Program[]): number {
    if (programs.length < 2) return 0;

    let totalDistance = 0;
    let comparisons = 0;

    for (let i = 0; i < programs.length; i++) {
      for (let j = i + 1; j < programs.length; j++) {
        const distance = this.behaviorDistance(programs[i], programs[j]);
        totalDistance += distance;
        comparisons++;
      }
    }

    return comparisons > 0 ? totalDistance / comparisons : 0;
  }

  private behaviorDistance(p1: Program, p2: Program): number {
    let distance = 0;

    for (const key of Object.keys(p1.behavior)) {
      const diff = (p1.behavior as any)[key] - (p2.behavior as any)[key];
      distance += diff * diff;
    }

    return Math.sqrt(distance);
  }
}

export const evolutionEngine = new EvolutionEngine();
