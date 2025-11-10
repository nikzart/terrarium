import { Program } from '../programs/program.js';
import { evolutionEngine } from '../programs/evolution-engine.js';
import { sandboxManager } from './sandbox-manager.js';
import { grid } from '../environment/grid.js';
import { ProgramModel } from '../database/models/program-model.js';
import { EventModel } from '../database/models/event-model.js';
import { v4 as uuidv4 } from 'uuid';
import type {
  GridEvent,
  ProgramSpawnedEvent,
  ProgramDiedEvent,
  ProgramEvolvedEvent,
  SystemStatsUpdateEvent,
  ProgramMessageSentEvent,
  ProgramMessageReceivedEvent,
  Message,
  MessageType,
} from '../../../shared/types/index.js';

export type SystemStatus = 'running' | 'paused' | 'stopped';

export class Orchestrator {
  private programs: Map<string, Program> = new Map();
  private status: SystemStatus = 'stopped';
  private tickInterval: NodeJS.Timeout | null = null;
  private tickRate = 1000; // 1 second
  private startTime = 0;
  private lastStatsBroadcast = 0;
  private eventEmitters: Array<(event: GridEvent) => void> = [];

  constructor() {
    this.loadPrograms();
  }

  // Lifecycle management
  start(): void {
    if (this.status === 'running') return;

    this.status = 'running';
    this.startTime = Date.now();

    // Spawn initial programs if none exist
    if (this.programs.size === 0) {
      this.spawnInitialPrograms();
    }

    // Start main loop
    this.tickInterval = setInterval(() => this.tick(), this.tickRate);

    console.log(`Orchestrator started with ${this.programs.size} programs`);
  }

  stop(): void {
    if (this.status === 'stopped') return;

    this.status = 'stopped';

    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }

    // Save all programs
    this.saveAllPrograms();

    console.log('Orchestrator stopped');
  }

  pause(): void {
    if (this.status !== 'running') return;

    this.status = 'paused';

    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }

    console.log('Orchestrator paused');
  }

  resume(): void {
    if (this.status !== 'paused') return;

    this.status = 'running';
    this.tickInterval = setInterval(() => this.tick(), this.tickRate);

    console.log('Orchestrator resumed');
  }

  reset(): void {
    this.stop();
    this.programs.clear();
    ProgramModel.deleteByStatus('active');
    ProgramModel.deleteByStatus('dormant');
    ProgramModel.deleteByStatus('dead');
    console.log('Orchestrator reset');
  }

  // Main simulation loop
  private async tick(): Promise<void> {
    if (this.status !== 'running') return;

    try {
      const deltaTime = this.tickRate / 1000; // Convert to seconds

      // Update grid resources
      grid.updateResources(deltaTime);

      // Get all active programs
      const activePrograms = Array.from(this.programs.values()).filter(
        (p) => p.status === 'active'
      );

      // Execute programs (round-robin to be fair)
      for (const program of activePrograms) {
        await this.executeProgram(program);
      }

      // Evolution cycle (probabilistic)
      for (const program of activePrograms) {
        if (Math.random() < 0.05) {
          // 5% chance per tick
          await this.evolveProgram(program);
        }
      }

      // Spawning cycle (if programs are successful)
      // Scale spawn chance inversely with population to prevent exponential growth
      const populationFactor = Math.max(0.1, 5 / activePrograms.length);
      const baseSpawnChance = 0.005; // Reduced from 0.02 (2%) to 0.005 (0.5%)
      const scaledSpawnChance = baseSpawnChance * populationFactor;

      for (const program of activePrograms) {
        if (program.energy > 70 && program.fitness > 60 && Math.random() < scaledSpawnChance) {
          try {
            this.spawnOffspring(program);
          } catch (error) {
            // Silently ignore spawn errors (cooldown, max offspring, etc.)
            // Program will try again next tick
          }
        }
      }

      // Clean up dead programs
      this.cleanupDeadPrograms();

      // Spawn new programs if population is low
      if (activePrograms.length < 5) {
        this.spawnProgram();
      }

      // Stats broadcast every 3 seconds
      if (Date.now() - this.lastStatsBroadcast > 3000) {
        this.broadcastStats();
        this.lastStatsBroadcast = Date.now();
      }

      // Periodic save
      if (Math.random() < 0.05) {
        // 5% chance per tick
        this.saveAllPrograms();
      }
    } catch (error) {
      console.error('Error in orchestrator tick:', error);
    }
  }

  // Program execution
  private async executeProgram(program: Program): Promise<void> {
    try {
      const allPrograms = Array.from(this.programs.values());
      const environment = sandboxManager.buildEnvironmentState(program, allPrograms);

      const result = await sandboxManager.executeProgram(program, environment);

      // Handle spawning action
      if (result.action === 'spawn' && result.fitnessChange > 0) {
        this.spawnOffspring(program);
      }

      // Handle message sending
      if (result.messageToSend) {
        this.sendMessage(
          program.id,
          result.messageToSend.toId,
          result.messageToSend.type as any,
          result.messageToSend.content,
          result.messageToSend.priority
        );
      }
    } catch (error) {
      console.error(`Error executing program ${program.id}:`, error);
    }
  }

  // Evolution
  private async evolveProgram(program: Program): Promise<void> {
    try {
      const result = await evolutionEngine.evolveProgram(program);

      if (result.evolved) {
        ProgramModel.save(program);

        const event: ProgramEvolvedEvent = {
          id: uuidv4(),
          type: 'program:evolved',
          timestamp: Date.now(),
          programId: program.id,
          mutationType: result.mutationType!,
          oldFitness: program.fitness - (program.mutations[program.mutations.length - 1]?.fitnessChange || 0),
          newFitness: program.fitness,
          description: result.description!,
        };

        this.emitEvent(event);
        EventModel.save(event);
      }
    } catch (error) {
      console.error(`Error evolving program ${program.id}:`, error);
    }
  }

  // Program spawning
  spawnProgram(config: Partial<Program> = {}): Program {
    const gridConfig = grid.getConfig();

    // Check max programs limit
    if (this.programs.size >= gridConfig.maxPrograms) {
      throw new Error('Maximum program limit reached');
    }

    const program = new Program(config);

    // Add initial goal
    if (program.goals.length === 0) {
      program.addGoal('Survive and thrive', 0.8);
      program.addGoal('Explore the grid', 0.6);
    }

    this.programs.set(program.id, program);
    ProgramModel.save(program);

    const event: ProgramSpawnedEvent = {
      id: uuidv4(),
      type: 'program:spawned',
      timestamp: Date.now(),
      program: program.toJSON(),
    };

    this.emitEvent(event);
    EventModel.save(event);

    console.log(`Program spawned: ${program.name} (${program.id.slice(0, 8)})`);

    return program;
  }

  private spawnOffspring(parent: Program): Program | null {
    try {
      const offspring = parent.spawn();
      this.programs.set(offspring.id, offspring);
      ProgramModel.save(parent); // Update parent's offspring count
      ProgramModel.save(offspring);

      const event: ProgramSpawnedEvent = {
        id: uuidv4(),
        type: 'program:spawned',
        timestamp: Date.now(),
        program: offspring.toJSON(),
      };

      this.emitEvent(event);
      EventModel.save(event);

      console.log(
        `Program ${parent.name} spawned offspring: ${offspring.name}`
      );

      return offspring;
    } catch (error) {
      console.error(`Error spawning offspring for ${parent.id}:`, error);
      return null;
    }
  }

  private spawnInitialPrograms(): void {
    const initialCount = 5;
    const genesisNames = [
      'Alpha Pioneer',
      'Beta Seeker',
      'Gamma Strategist',
      'Delta Harmonizer',
      'Epsilon Catalyst',
    ];

    for (let i = 0; i < initialCount; i++) {
      this.spawnProgram({
        name: `${genesisNames[i]}-G0`,
      });
    }
  }

  // Cleanup
  private cleanupDeadPrograms(): void {
    const deadPrograms = Array.from(this.programs.values()).filter(
      (p) => p.status === 'dead'
    );

    for (const program of deadPrograms) {
      const event: ProgramDiedEvent = {
        id: uuidv4(),
        type: 'program:died',
        timestamp: Date.now(),
        programId: program.id,
        reason: program.energy <= 0 ? 'energy depletion' : 'unknown',
        age: program.age,
        fitness: program.fitness,
      };

      this.emitEvent(event);
      EventModel.save(event);

      ProgramModel.save(program); // Save final state
      this.programs.delete(program.id);

      console.log(
        `Program died: ${program.name} (age: ${program.age.toFixed(1)}s, fitness: ${program.fitness.toFixed(1)})`
      );
    }
  }

  // Data management
  private loadPrograms(): void {
    const savedPrograms = ProgramModel.findAll({ status: 'active' });

    for (const program of savedPrograms) {
      this.programs.set(program.id, program);
    }

    console.log(`Loaded ${savedPrograms.length} programs from database`);
  }

  private saveAllPrograms(): void {
    for (const program of this.programs.values()) {
      ProgramModel.save(program);
    }
  }

  // Event system
  onEvent(callback: (event: GridEvent) => void): () => void {
    this.eventEmitters.push(callback);
    return () => {
      const index = this.eventEmitters.indexOf(callback);
      if (index > -1) {
        this.eventEmitters.splice(index, 1);
      }
    };
  }

  private emitEvent(event: GridEvent): void {
    for (const emitter of this.eventEmitters) {
      try {
        emitter(event);
      } catch (error) {
        console.error('Error in event emitter:', error);
      }
    }
  }

  private broadcastStats(): void {
    const stats = ProgramModel.getStats();

    const event: SystemStatsUpdateEvent = {
      id: uuidv4(),
      type: 'system:stats-update',
      timestamp: Date.now(),
      stats: {
        totalPrograms: stats.totalPrograms,
        activePrograms: stats.activePrograms,
        avgFitness: stats.avgFitness,
        generation: Math.round(stats.avgGeneration),
        uptime: Date.now() - this.startTime,
      },
    };

    this.emitEvent(event);
  }

  // Message routing
  sendMessage(
    fromId: string,
    toId: string,
    type: MessageType,
    content: string,
    priority: number = 0.5
  ): boolean {
    const sender = this.programs.get(fromId);
    const receiver = this.programs.get(toId);

    if (!sender || !receiver) {
      console.error(`Cannot send message: sender or receiver not found`);
      return false;
    }

    // Sender creates the message
    const message = sender.sendMessage(toId, type, content, priority);

    // Receiver receives the message
    receiver.receiveMessage(message);

    // Save both programs
    ProgramModel.save(sender);
    ProgramModel.save(receiver);

    // Emit events
    const sentEvent: ProgramMessageSentEvent = {
      id: uuidv4(),
      type: 'program:message-sent',
      timestamp: Date.now(),
      fromId,
      toId,
      messageType: type,
      content: content.slice(0, 100),
    };

    const receivedEvent: ProgramMessageReceivedEvent = {
      id: uuidv4(),
      type: 'program:message-received',
      timestamp: Date.now(),
      programId: toId,
      messageId: message.id,
      fromId,
      messageType: type,
    };

    this.emitEvent(sentEvent);
    this.emitEvent(receivedEvent);
    EventModel.save(sentEvent);
    EventModel.save(receivedEvent);

    return true;
  }

  sendUserMessage(toId: string, content: string): boolean {
    const receiver = this.programs.get(toId);

    if (!receiver) {
      console.error(`Cannot send user message: program ${toId} not found`);
      return false;
    }

    const message: Message = {
      id: uuidv4(),
      timestamp: Date.now(),
      fromId: 'user',
      toId,
      type: 'user_command',
      content,
      priority: 0.9, // User messages are high priority
      read: false,
      responded: false,
    };

    receiver.receiveMessage(message);
    ProgramModel.save(receiver);

    const receivedEvent: ProgramMessageReceivedEvent = {
      id: uuidv4(),
      type: 'program:message-received',
      timestamp: Date.now(),
      programId: toId,
      messageId: message.id,
      fromId: 'user',
      messageType: 'user_command',
    };

    this.emitEvent(receivedEvent);
    EventModel.save(receivedEvent);

    console.log(`User message sent to ${receiver.name}: ${content}`);

    return true;
  }

  // Getters
  getStatus(): SystemStatus {
    return this.status;
  }

  getProgram(id: string): Program | undefined {
    return this.programs.get(id);
  }

  getAllPrograms(): Program[] {
    return Array.from(this.programs.values());
  }

  getStats() {
    const dbStats = ProgramModel.getStats();

    return {
      ...dbStats,
      status: this.status,
      uptime: Date.now() - this.startTime,
      gridConfig: grid.getConfig(),
    };
  }

  // Control
  async forceEvolution(programId: string): Promise<boolean> {
    const program = this.programs.get(programId);
    if (!program || program.status !== 'active') {
      return false;
    }

    await this.evolveProgram(program);
    return true;
  }

  deleteProgram(id: string): boolean {
    const program = this.programs.get(id);
    if (!program) return false;

    this.programs.delete(id);
    return ProgramModel.delete(id);
  }
}

export const orchestrator = new Orchestrator();
