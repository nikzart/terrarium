import { Program } from './program.js';
export type EventType = 'program:spawned' | 'program:died' | 'program:evolved' | 'program:moved' | 'program:interaction' | 'program:message-sent' | 'program:message-received' | 'program:goal-achieved' | 'program:status-changed' | 'system:stats-update' | 'grid:resource-changed';
export interface BaseEvent {
    type: EventType;
    timestamp: number;
    id: string;
}
export interface ProgramSpawnedEvent extends BaseEvent {
    type: 'program:spawned';
    program: Program;
}
export interface ProgramDiedEvent extends BaseEvent {
    type: 'program:died';
    programId: string;
    reason: string;
    age: number;
    fitness: number;
}
export interface ProgramEvolvedEvent extends BaseEvent {
    type: 'program:evolved';
    programId: string;
    mutationType: 'code' | 'behavior' | 'goal';
    oldFitness: number;
    newFitness: number;
    description: string;
}
export interface ProgramMovedEvent extends BaseEvent {
    type: 'program:moved';
    programId: string;
    from: {
        x: number;
        y: number;
        z: number;
    };
    to: {
        x: number;
        y: number;
        z: number;
    };
}
export interface ProgramInteractionEvent extends BaseEvent {
    type: 'program:interaction';
    initiatorId: string;
    targetId: string;
    interactionType: 'compete' | 'cooperate' | 'merge' | 'spawn';
    result: string;
}
export interface ProgramMessageSentEvent extends BaseEvent {
    type: 'program:message-sent';
    fromId: string;
    toId: string;
    messageType: string;
    content: string;
}
export interface ProgramMessageReceivedEvent extends BaseEvent {
    type: 'program:message-received';
    programId: string;
    messageId: string;
    fromId: string;
    messageType: string;
}
export interface ProgramGoalAchievedEvent extends BaseEvent {
    type: 'program:goal-achieved';
    programId: string;
    goalDescription: string;
    rewardFitness: number;
}
export interface ProgramStatusChangedEvent extends BaseEvent {
    type: 'program:status-changed';
    programId: string;
    oldStatus: string;
    newStatus: string;
}
export interface SystemStatsUpdateEvent extends BaseEvent {
    type: 'system:stats-update';
    stats: {
        totalPrograms: number;
        activePrograms: number;
        avgFitness: number;
        generation: number;
        uptime: number;
    };
}
export interface GridResourceChangedEvent extends BaseEvent {
    type: 'grid:resource-changed';
    position: {
        x: number;
        y: number;
        z: number;
    };
    resourceType: string;
    amount: number;
}
export type GridEvent = ProgramSpawnedEvent | ProgramDiedEvent | ProgramEvolvedEvent | ProgramMovedEvent | ProgramInteractionEvent | ProgramMessageSentEvent | ProgramMessageReceivedEvent | ProgramGoalAchievedEvent | ProgramStatusChangedEvent | SystemStatsUpdateEvent | GridResourceChangedEvent;
//# sourceMappingURL=events.d.ts.map