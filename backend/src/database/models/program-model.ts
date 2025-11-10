import { getDatabase } from '../schema.js';
import { Program } from '../../programs/program.js';
import type { Program as ProgramType } from '../../../../shared/types/index.js';

export class ProgramModel {
  static save(program: Program): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO programs (
        id, name, generation, parent_id, code, behavior, goals,
        position, energy, age, status, memory, fitness, mutations,
        tools, mailbox, success_rate, resource_efficiency, offspring_count,
        last_spawn_time, created_at, last_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const data = program.toJSON();
    stmt.run(
      data.id,
      data.name,
      data.generation,
      data.parentId,
      data.code,
      JSON.stringify(data.behavior),
      JSON.stringify(data.goals),
      JSON.stringify(data.position),
      data.energy,
      data.age,
      data.status,
      JSON.stringify(data.memory),
      data.fitness,
      JSON.stringify(data.mutations),
      JSON.stringify(data.tools),
      JSON.stringify(data.mailbox),
      data.successRate,
      data.resourceEfficiency,
      data.offspringCount,
      data.lastSpawnTime,
      data.createdAt,
      data.lastActive
    );
  }

  static findById(id: string): Program | null {
    const db = getDatabase();
    const stmt = db.prepare('SELECT * FROM programs WHERE id = ?');
    const row: any = stmt.get(id);

    if (!row) return null;

    return new Program(this.rowToProgram(row));
  }

  static findAll(filters: {
    status?: string;
    minFitness?: number;
    limit?: number;
  } = {}): Program[] {
    const db = getDatabase();
    let query = 'SELECT * FROM programs WHERE 1=1';
    const params: any[] = [];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.minFitness !== undefined) {
      query += ' AND fitness >= ?';
      params.push(filters.minFitness);
    }

    query += ' ORDER BY fitness DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(filters.limit);
    }

    const stmt = db.prepare(query);
    const rows: any[] = stmt.all(...params);

    return rows.map((row) => new Program(this.rowToProgram(row)));
  }

  static delete(id: string): boolean {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM programs WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }

  static deleteByStatus(status: string): number {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM programs WHERE status = ?');
    const result = stmt.run(status);
    return result.changes;
  }

  static count(status?: string): number {
    const db = getDatabase();
    const query = status
      ? 'SELECT COUNT(*) as count FROM programs WHERE status = ?'
      : 'SELECT COUNT(*) as count FROM programs';

    const stmt = db.prepare(query);
    const result: any = status ? stmt.get(status) : stmt.get();
    return result.count;
  }

  static getStats() {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'dormant' THEN 1 END) as dormant,
        COUNT(CASE WHEN status = 'dead' THEN 1 END) as dead,
        AVG(fitness) as avgFitness,
        AVG(generation) as avgGeneration
      FROM programs
    `);

    const result: any = stmt.get();

    return {
      totalPrograms: result.total || 0,
      activePrograms: result.active || 0,
      dormantPrograms: result.dormant || 0,
      deadPrograms: result.dead || 0,
      avgFitness: result.avgFitness || 0,
      avgGeneration: result.avgGeneration || 0,
      totalEvolutions: 0, // Will be calculated from events
    };
  }

  private static rowToProgram(row: any): ProgramType {
    return {
      id: row.id,
      name: row.name,
      generation: row.generation,
      parentId: row.parent_id,
      code: row.code,
      behavior: JSON.parse(row.behavior),
      goals: JSON.parse(row.goals),
      position: JSON.parse(row.position),
      energy: row.energy,
      age: row.age,
      status: row.status,
      memory: JSON.parse(row.memory),
      fitness: row.fitness,
      mutations: JSON.parse(row.mutations),
      tools: JSON.parse(row.tools),
      mailbox: row.mailbox ? JSON.parse(row.mailbox) : { inbox: [], outbox: [], maxMessages: 50 },
      successRate: row.success_rate,
      resourceEfficiency: row.resource_efficiency,
      offspringCount: row.offspring_count,
      lastSpawnTime: row.last_spawn_time || 0,
      createdAt: row.created_at,
      lastActive: row.last_active,
    };
  }
}
