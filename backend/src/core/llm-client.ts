import { OpenAIClient, AzureKeyCredential } from '@azure/openai';
import { getAzureConfig } from '../config/azure-config.js';
import { rateLimiter } from './rate-limiter.js';

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMResponse {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export class LLMClient {
  private client: OpenAIClient;
  private deployment: string;

  constructor() {
    const config = getAzureConfig();
    this.client = new OpenAIClient(
      config.endpoint,
      new AzureKeyCredential(config.subscription_key)
    );
    this.deployment = config.deployment;
  }

  async chat(
    messages: LLMMessage[],
    options: {
      temperature?: number;
      maxTokens?: number;
      priority?: number;
    } = {}
  ): Promise<LLMResponse> {
    const {
      temperature = 0.7,
      maxTokens = 1000,
      priority = 0,
    } = options;

    return rateLimiter.enqueue(async () => {
      try {
        const response = await this.client.getChatCompletions(
          this.deployment,
          messages,
          {
            temperature,
            maxTokens,
          }
        );

        const choice = response.choices[0];
        if (!choice?.message?.content) {
          throw new Error('No response from LLM');
        }

        return {
          content: choice.message.content,
          usage: {
            promptTokens: response.usage?.promptTokens ?? 0,
            completionTokens: response.usage?.completionTokens ?? 0,
            totalTokens: response.usage?.totalTokens ?? 0,
          },
        };
      } catch (error) {
        console.error('LLM request failed:', error);
        throw error;
      }
    }, priority);
  }

  async generateProgramCode(description: string): Promise<string> {
    const messages: LLMMessage[] = [
      {
        role: 'system',
        content: `You are a program generator for The Grid. Generate creative, autonomous program behaviors.
Programs are entities that compete, cooperate, and evolve. Generate a JSON description of program behavior.`,
      },
      {
        role: 'user',
        content: `Generate a program with the following description: ${description}
Return a JSON with: name, goals (array), behavior description, and initial strategy.`,
      },
    ];

    const response = await this.chat(messages, { maxTokens: 500 });
    return response.content;
  }

  async evolveProgramCode(
    currentCode: string,
    fitness: number,
    memory: string[]
  ): Promise<{ newCode: string; mutationDescription: string }> {
    const messages: LLMMessage[] = [
      {
        role: 'system',
        content: `You are an evolution engine. Modify program code based on fitness and learned experiences.
Create meaningful mutations that could improve survival.`,
      },
      {
        role: 'user',
        content: `Current program: ${currentCode}
Fitness score: ${fitness}
Recent experiences: ${memory.slice(-5).join('; ')}

Generate an evolved version with improvements. Return JSON with: newCode and mutationDescription.`,
      },
    ];

    const response = await this.chat(messages, {
      maxTokens: 600,
      priority: 1,
    });

    try {
      const parsed = JSON.parse(response.content);
      return {
        newCode: parsed.newCode || currentCode,
        mutationDescription: parsed.mutationDescription || 'Minor optimization',
      };
    } catch {
      return {
        newCode: currentCode,
        mutationDescription: response.content.slice(0, 100),
      };
    }
  }

  async simulateExecution(
    programCode: string,
    environment: any
  ): Promise<{ action: string; result: string; energyCost: number }> {
    const messages: LLMMessage[] = [
      {
        role: 'system',
        content: `You simulate program execution in The Grid. Return realistic action results.`,
      },
      {
        role: 'user',
        content: `Program: ${programCode}
Environment: ${JSON.stringify(environment)}

What action does this program take? Return JSON: { action, result, energyCost (0-10) }`,
      },
    ];

    const response = await this.chat(messages, { maxTokens: 300 });

    try {
      return JSON.parse(response.content);
    } catch {
      return {
        action: 'idle',
        result: 'Program analyzed environment',
        energyCost: 1,
      };
    }
  }

  async decideInteraction(
    program1: any,
    program2: any
  ): Promise<{ type: string; description: string }> {
    const messages: LLMMessage[] = [
      {
        role: 'system',
        content: `Decide how two programs interact based on their behaviors and goals.`,
      },
      {
        role: 'user',
        content: `Program 1: ${JSON.stringify(program1.behavior)} - ${program1.goals}
Program 2: ${JSON.stringify(program2.behavior)} - ${program2.goals}

How do they interact? Return JSON: { type: 'compete'|'cooperate'|'ignore', description }`,
      },
    ];

    const response = await this.chat(messages, { maxTokens: 200 });

    try {
      return JSON.parse(response.content);
    } catch {
      return {
        type: 'ignore',
        description: 'Programs passed by each other',
      };
    }
  }
}

export const llmClient = new LLMClient();
