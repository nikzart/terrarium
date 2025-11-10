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

  async generateProgramName(
    behavior: any,
    generation: number,
    parentName?: string
  ): Promise<string> {
    // For first 2 generations, use simpler logic to save API calls
    if (generation === 0) {
      const traits = [];
      if (behavior.aggression > 0.6) traits.push('Fierce');
      else if (behavior.aggression < 0.4) traits.push('Gentle');

      if (behavior.exploration > 0.6) traits.push('Explorer');
      else if (behavior.cooperation > 0.6) traits.push('Ally');
      else if (behavior.efficiency > 0.6) traits.push('Optimizer');

      const name = traits.length > 0 ? traits.join(' ') : 'Wanderer';
      return `${name}-Gen${generation}`;
    }

    // For later generations, use LLM for more creative names
    const messages: LLMMessage[] = [
      {
        role: 'system',
        content: `You are a creative program namer. Generate short, unique names (2-3 words max) based on personality traits. Names should be evocative and memorable.`,
      },
      {
        role: 'user',
        content: `Generate a name for a program with these traits:
Aggression: ${(behavior.aggression * 100).toFixed(0)}%
Cooperation: ${(behavior.cooperation * 100).toFixed(0)}%
Exploration: ${(behavior.exploration * 100).toFixed(0)}%
Adaptability: ${(behavior.adaptability * 100).toFixed(0)}%
Efficiency: ${(behavior.efficiency * 100).toFixed(0)}%
Generation: ${generation}
${parentName ? `Parent: ${parentName}` : ''}

Return ONLY the name, nothing else. Keep it short and creative.`,
      },
    ];

    try {
      const response = await this.chat(messages, {
        maxTokens: 50,
        temperature: 0.9, // High creativity
        priority: -1, // Low priority
      });

      // Clean up the response
      let name = response.content.trim().replace(/['"]/g, '');

      // Add generation suffix
      name = `${name}-G${generation}`;

      return name;
    } catch (error) {
      // Fallback to trait-based name if LLM fails
      console.log('LLM name generation failed, using fallback');
      const trait = behavior.aggression > 0.6 ? 'Warrior' :
                   behavior.cooperation > 0.6 ? 'Diplomat' :
                   behavior.exploration > 0.6 ? 'Scout' : 'Wanderer';
      return `${trait}-G${generation}`;
    }
  }
}

export const llmClient = new LLMClient();
