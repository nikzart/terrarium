import { Program } from '../programs/program.js';
import type { Vector3 } from '../../../shared/types/index.js';

export interface GridConfig {
  sizeX: number;
  sizeZ: number;
  maxPrograms: number;
  resourceRegenRate: number;
  competitionEnabled: boolean;
}

export interface ResourceNode {
  id: string;
  position: Vector3;
  type: 'energy' | 'knowledge' | 'advantage';
  amount: number;
  regenRate: number;
}

export class Grid {
  private config: GridConfig;
  private resources: Map<string, ResourceNode>;

  constructor(config: Partial<GridConfig> = {}) {
    this.config = {
      sizeX: config.sizeX ?? 200,
      sizeZ: config.sizeZ ?? 200,
      maxPrograms: config.maxPrograms ?? 100,
      resourceRegenRate: config.resourceRegenRate ?? 1,
      competitionEnabled: config.competitionEnabled ?? true,
    };

    this.resources = new Map();
    this.initializeResources();
  }

  private initializeResources(): void {
    // Create initial resource nodes
    const resourceCount = 20;

    for (let i = 0; i < resourceCount; i++) {
      const resource: ResourceNode = {
        id: `resource-${i}`,
        position: this.randomPosition(),
        type: this.randomResourceType(),
        amount: Math.random() * 50 + 50,
        regenRate: Math.random() * 2 + 1,
      };

      this.resources.set(resource.id, resource);
    }
  }

  private randomPosition(): Vector3 {
    return {
      x: (Math.random() - 0.5) * this.config.sizeX,
      y: 0,
      z: (Math.random() - 0.5) * this.config.sizeZ,
    };
  }

  private randomResourceType(): 'energy' | 'knowledge' | 'advantage' {
    const types: Array<'energy' | 'knowledge' | 'advantage'> = [
      'energy',
      'knowledge',
      'advantage',
    ];
    return types[Math.floor(Math.random() * types.length)];
  }

  updateResources(deltaTime: number): void {
    for (const resource of this.resources.values()) {
      // Regenerate resources over time
      resource.amount = Math.min(
        100,
        resource.amount + resource.regenRate * deltaTime * this.config.resourceRegenRate
      );
    }
  }

  getNearbyResources(position: Vector3, radius: number): ResourceNode[] {
    const nearby: ResourceNode[] = [];

    for (const resource of this.resources.values()) {
      const distance = this.distance(position, resource.position);
      if (distance <= radius) {
        nearby.push(resource);
      }
    }

    return nearby.sort((a, b) => {
      const distA = this.distance(position, a.position);
      const distB = this.distance(position, b.position);
      return distA - distB;
    });
  }

  consumeResource(resourceId: string, amount: number): number {
    const resource = this.resources.get(resourceId);
    if (!resource) return 0;

    const consumed = Math.min(amount, resource.amount);
    resource.amount -= consumed;

    return consumed;
  }

  isInBounds(position: Vector3): boolean {
    const halfX = this.config.sizeX / 2;
    const halfZ = this.config.sizeZ / 2;

    return (
      position.x >= -halfX &&
      position.x <= halfX &&
      position.z >= -halfZ &&
      position.z <= halfZ
    );
  }

  wrapPosition(position: Vector3): Vector3 {
    const halfX = this.config.sizeX / 2;
    const halfZ = this.config.sizeZ / 2;

    return {
      x: this.wrap(position.x, -halfX, halfX),
      y: position.y,
      z: this.wrap(position.z, -halfZ, halfZ),
    };
  }

  private wrap(value: number, min: number, max: number): number {
    const range = max - min;
    while (value < min) value += range;
    while (value > max) value -= range;
    return value;
  }

  distance(a: Vector3, b: Vector3): number {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  getConfig(): GridConfig {
    return { ...this.config };
  }

  updateConfig(config: Partial<GridConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getResourcesSnapshot(): ResourceNode[] {
    return Array.from(this.resources.values());
  }
}

export const grid = new Grid();
