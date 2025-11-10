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
    type: 'success' | 'failure' | 'discovery' | 'interaction' | 'message';
    content: string;
    importance: number;
}
export type MessageType = 'request_alliance' | 'share_resource_info' | 'warn_danger' | 'cooperate_proposal' | 'compete_challenge' | 'trade_offer' | 'territory_claim' | 'help_request' | 'status_report' | 'user_command';
export interface Message {
    id: string;
    timestamp: number;
    fromId: string;
    toId: string;
    type: MessageType;
    content: string;
    priority: number;
    read: boolean;
    responded: boolean;
}
export interface Mailbox {
    inbox: Message[];
    outbox: Message[];
    maxMessages: number;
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
    aggression: number;
    cooperation: number;
    exploration: number;
    adaptability: number;
    efficiency: number;
}
export interface Program {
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
    mailbox: Mailbox;
    successRate: number;
    resourceEfficiency: number;
    offspringCount: number;
    lastSpawnTime: number;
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
//# sourceMappingURL=program.d.ts.map