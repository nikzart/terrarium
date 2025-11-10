import { Program } from '../programs/program.js';
import { llmClient } from './llm-client.js';

export interface ExecutionResult {
  programId: string;
  action: string;
  result: string;
  energyCost: number;
  fitnessChange: number;
  memoryAdded: boolean;
  messageToSend?: {
    toId: string;
    type: string;
    content: string;
    priority: number;
  };
}

export interface EnvironmentState {
  nearbyPrograms: Array<{ id: string; distance: number; behavior: any }>;
  resources: Array<{ type: string; amount: number; distance: number }>;
  gridConditions: {
    temperature: number; // 0-1
    energy: number; // 0-1
    hostility: number; // 0-1
  };
}

export class SandboxManager {
  private executionQueue: Program[] = [];

  async executeProgram(
    program: Program,
    environment: EnvironmentState
  ): Promise<ExecutionResult> {
    try {
      // Simulate program "thinking" and decision making
      const decision = await this.simulateDecision(program, environment);

      // Apply the decision
      const result = this.applyDecision(program, decision, environment);

      // Update program state
      program.update(1); // 1 second of simulated time
      program.lastActive = Date.now();

      return result;
    } catch (error) {
      console.error(`Execution failed for program ${program.id}:`, error);

      // Fallback idle behavior
      return {
        programId: program.id,
        action: 'idle',
        result: 'Program processing...',
        energyCost: 0.5,
        fitnessChange: 0,
        memoryAdded: false,
      };
    }
  }

  private async simulateDecision(
    program: Program,
    environment: EnvironmentState
  ): Promise<{ action: string; target?: any }> {
    // Determine action based on program behavior and state
    const { behavior, energy, goals } = program;

    // Check for high-priority messages first
    const highPriorityMessages = program.getHighPriorityMessages();
    if (highPriorityMessages.length > 0) {
      // Prioritize user commands
      const userCommand = highPriorityMessages.find(msg => msg.fromId === 'user');
      if (userCommand) {
        program.markMessageAsRead(userCommand.id);
        return { action: 'process_user_message', target: userCommand };
      }

      // Handle other high-priority messages
      const message = highPriorityMessages[0];
      program.markMessageAsRead(message.id);
      return { action: 'respond_to_message', target: message };
    }

    // Check for unread messages (lower priority)
    const unreadMessages = program.getUnreadMessages();
    if (unreadMessages.length > 0 && Math.random() < 0.3) {
      // 30% chance to read messages when not urgent
      const message = unreadMessages[0];
      program.markMessageAsRead(message.id);
      return { action: 'respond_to_message', target: message };
    }

    // Autonomous message sending based on behavior
    if (environment.nearbyPrograms.length > 0 && Math.random() < 0.25) {
      // 25% chance to initiate communication (increased from 10%)
      const target = environment.nearbyPrograms[0];

      if (behavior.cooperation > 0.6 && energy > 40) {
        console.log(`${program.name} sending alliance request to ${target.id.slice(0, 8)}`);
        return { action: 'send_alliance_request', target };
      } else if (behavior.aggression > 0.6 && energy > 60) {
        console.log(`${program.name} sending challenge to ${target.id.slice(0, 8)}`);
        return { action: 'send_challenge', target };
      } else if (behavior.exploration > 0.6) {
        console.log(`${program.name} sharing discovery with ${target.id.slice(0, 8)}`);
        return { action: 'share_discovery', target };
      }
    }

    // Critical: Low energy
    if (energy < 20) {
      return { action: 'seek_energy' };
    }

    // High energy and aggression: Look for competition
    if (energy > 70 && behavior.aggression > 0.6 && environment.nearbyPrograms.length > 0) {
      return {
        action: 'compete',
        target: environment.nearbyPrograms[0],
      };
    }

    // High cooperation: Seek allies
    if (behavior.cooperation > 0.7 && environment.nearbyPrograms.length > 0) {
      return {
        action: 'cooperate',
        target: environment.nearbyPrograms[0],
      };
    }

    // High exploration: Move to new areas (lowered threshold from 0.6 to 0.4)
    if (behavior.exploration > 0.4) {
      return { action: 'explore' };
    }

    // Can spawn offspring
    if (energy > 60 && program.fitness > 40 && goals.some((g) => g.achieved)) {
      return { action: 'spawn' };
    }

    // Default: Work on goals
    const activeGoals = goals.filter((g) => !g.achieved);
    if (activeGoals.length > 0) {
      return {
        action: 'work_goal',
        target: activeGoals.sort((a, b) => b.priority - a.priority)[0],
      };
    }

    // Fallback: Idle/observe
    return { action: 'observe' };
  }

  private applyDecision(
    program: Program,
    decision: { action: string; target?: any },
    environment: EnvironmentState
  ): ExecutionResult {
    let energyCost = 1;
    let fitnessChange = 0;
    let result = '';
    let memoryAdded = false;

    switch (decision.action) {
      case 'seek_energy':
        energyCost = 0.5;
        const energyGained = 15 + Math.random() * 10;
        program.energy = Math.min(100, program.energy + energyGained);
        fitnessChange = 2;
        result = `Found and absorbed ${energyGained.toFixed(1)} energy`;
        break;

      case 'compete':
        energyCost = 8;
        const competitionSuccess = Math.random() < program.behavior.aggression;
        if (competitionSuccess) {
          fitnessChange = 5;
          program.energy += 10;
          result = `Successfully competed with ${decision.target?.id.slice(0, 8)}`;
        } else {
          fitnessChange = -3;
          result = `Lost competition with ${decision.target?.id.slice(0, 8)}`;
        }
        program.addMemory(
          competitionSuccess ? 'success' : 'failure',
          result,
          0.7
        );
        memoryAdded = true;
        break;

      case 'cooperate':
        energyCost = 3;
        const cooperationBenefit = Math.random() * 5 + 2;
        fitnessChange = cooperationBenefit;
        program.energy += cooperationBenefit;
        result = `Cooperated with ${decision.target?.id.slice(0, 8)}, gained ${cooperationBenefit.toFixed(1)} fitness`;
        program.addMemory('success', result, 0.6);
        memoryAdded = true;
        break;

      case 'explore':
        energyCost = 5;
        const discovery = Math.random() < 0.3;
        if (discovery) {
          fitnessChange = 8;
          result = 'Discovered new area with resources';
          program.addMemory('discovery', result, 0.9);
          memoryAdded = true;
        } else {
          result = 'Explored new territory';
        }
        // Move to random location
        program.position = {
          x: program.position.x + (Math.random() - 0.5) * 20,
          y: 0,
          z: program.position.z + (Math.random() - 0.5) * 20,
        };
        break;

      case 'spawn':
        energyCost = 30;
        fitnessChange = 10;
        result = 'Spawned offspring';
        program.addMemory('success', 'Successfully reproduced', 1.0);
        memoryAdded = true;
        break;

      case 'work_goal':
        energyCost = 4;
        if (decision.target) {
          const progressGained = Math.random() * 0.2 + 0.1;
          const newProgress = decision.target.progress + progressGained;
          const achieved = program.updateGoalProgress(decision.target.id, newProgress);

          if (achieved) {
            fitnessChange = 10;
            result = `Achieved goal: ${decision.target.description}`;
            memoryAdded = true; // Memory added in updateGoalProgress
          } else {
            fitnessChange = 1;
            result = `Made progress on goal: ${decision.target.description} (${(newProgress * 100).toFixed(0)}%)`;
          }
        }
        break;

      case 'process_user_message':
        energyCost = 0.5;
        fitnessChange = 2;
        result = `Received user command: ${decision.target.content}`;
        program.addMemory('interaction', result, 0.9);
        program.markMessageAsResponded(decision.target.id);
        memoryAdded = true;
        break;

      case 'respond_to_message':
        energyCost = 1;
        const msg = decision.target;
        let responseContent = '';
        let responseType: any = 'status_report';
        let responsePriority = 0.5;

        switch (msg.type) {
          case 'request_alliance':
            if (program.behavior.cooperation > 0.5) {
              responseContent = `${program.name} accepts alliance proposal`;
              fitnessChange = 3;
            } else {
              responseContent = `${program.name} declines alliance`;
              fitnessChange = 0;
            }
            break;
          case 'compete_challenge':
            responseContent = program.behavior.aggression > 0.5
              ? `${program.name} accepts challenge!`
              : `${program.name} avoids confrontation`;
            fitnessChange = 1;
            break;
          case 'share_resource_info':
            responseContent = `${program.name} acknowledges information`;
            fitnessChange = 2;
            break;
          case 'user_command':
            responseContent = `${program.name} acknowledges user command`;
            responsePriority = 0.9;
            fitnessChange = 2;
            break;
          default:
            responseContent = `${program.name} received message`;
            fitnessChange = 1;
        }

        result = `Responded to ${msg.type} from ${msg.fromId.slice(0, 8)}: ${responseContent}`;
        program.addMemory('interaction', result, msg.priority);
        program.markMessageAsResponded(msg.id);
        memoryAdded = true;

        return {
          programId: program.id,
          action: decision.action,
          result,
          energyCost,
          fitnessChange,
          memoryAdded,
          messageToSend: msg.fromId !== 'user' ? {
            toId: msg.fromId,
            type: responseType,
            content: responseContent,
            priority: responsePriority,
          } : undefined,
        };

      case 'send_alliance_request':
        energyCost = 2;
        fitnessChange = 1;
        result = `Sent alliance request to ${decision.target.id.slice(0, 8)}`;
        program.addMemory('interaction', result, 0.7);
        memoryAdded = true;

        return {
          programId: program.id,
          action: decision.action,
          result,
          energyCost,
          fitnessChange,
          memoryAdded,
          messageToSend: {
            toId: decision.target.id,
            type: 'request_alliance',
            content: `${program.name} proposes alliance for mutual benefit`,
            priority: 0.7,
          },
        };

      case 'send_challenge':
        energyCost = 3;
        fitnessChange = 0;
        result = `Challenged ${decision.target.id.slice(0, 8)} to compete`;
        program.addMemory('interaction', result, 0.6);
        memoryAdded = true;

        return {
          programId: program.id,
          action: decision.action,
          result,
          energyCost,
          fitnessChange,
          memoryAdded,
          messageToSend: {
            toId: decision.target.id,
            type: 'compete_challenge',
            content: `${program.name} challenges you to competition`,
            priority: 0.8,
          },
        };

      case 'share_discovery':
        energyCost = 1.5;
        fitnessChange = 2;
        result = `Shared discovery with ${decision.target.id.slice(0, 8)}`;
        program.addMemory('interaction', result, 0.5);
        memoryAdded = true;

        return {
          programId: program.id,
          action: decision.action,
          result,
          energyCost,
          fitnessChange,
          memoryAdded,
          messageToSend: {
            toId: decision.target.id,
            type: 'share_resource_info',
            content: `${program.name} shares information about nearby resources`,
            priority: 0.6,
          },
        };

      case 'observe':
      default:
        energyCost = 0.5;
        fitnessChange = 0.1;
        result = 'Observed environment and gathered information';
        break;
    }

    // Apply costs and changes
    program.energy = Math.max(0, program.energy - energyCost);
    program.fitness = Math.max(0, program.fitness + fitnessChange);

    // Update success rate
    program.successRate = (program.successRate * 0.9) + (fitnessChange > 0 ? 0.1 : 0);

    return {
      programId: program.id,
      action: decision.action,
      result,
      energyCost,
      fitnessChange,
      memoryAdded,
    };
  }

  buildEnvironmentState(program: Program, allPrograms: Program[]): EnvironmentState {
    // Find nearby programs
    const nearbyPrograms = allPrograms
      .filter((p) => p.id !== program.id && p.status === 'active')
      .map((p) => {
        const dx = p.position.x - program.position.x;
        const dz = p.position.z - program.position.z;
        const distance = Math.sqrt(dx * dx + dz * dz);

        return {
          id: p.id,
          distance,
          behavior: p.behavior,
        };
      })
      .filter((p) => p.distance < 30) // Within 30 units
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5); // Top 5 nearest

    // Simulate resources (could be expanded with actual resource system)
    const resources = [
      {
        type: 'energy',
        amount: Math.random() * 20 + 10,
        distance: Math.random() * 40,
      },
    ];

    // Grid conditions (could be influenced by program density, time, etc.)
    const gridConditions = {
      temperature: Math.random() * 0.3 + 0.4, // 0.4-0.7
      energy: Math.random() * 0.4 + 0.3, // 0.3-0.7
      hostility: Math.random() * 0.3, // 0-0.3
    };

    return {
      nearbyPrograms,
      resources,
      gridConditions,
    };
  }
}

export const sandboxManager = new SandboxManager();
