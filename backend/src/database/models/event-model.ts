import { getDatabase } from '../schema.js';
import { v4 as uuidv4 } from 'uuid';
import type { GridEvent } from '../../../../shared/types/index.js';

export class EventModel {
  static save(event: GridEvent): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO events (id, type, timestamp, program_id, data)
      VALUES (?, ?, ?, ?, ?)
    `);

    const programId = this.extractProgramId(event);

    stmt.run(
      event.id || uuidv4(),
      event.type,
      event.timestamp,
      programId,
      JSON.stringify(event)
    );
  }

  static findRecent(limit: number = 100): GridEvent[] {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT data FROM events
      ORDER BY timestamp DESC
      LIMIT ?
    `);

    const rows: any[] = stmt.all(limit);
    return rows.map((row) => JSON.parse(row.data));
  }

  static findByType(type: string, limit: number = 50): GridEvent[] {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT data FROM events
      WHERE type = ?
      ORDER BY timestamp DESC
      LIMIT ?
    `);

    const rows: any[] = stmt.all(type, limit);
    return rows.map((row) => JSON.parse(row.data));
  }

  static findByProgramId(programId: string, limit: number = 50): GridEvent[] {
    const db = getDatabase();
    const stmt = db.prepare(`
      SELECT data FROM events
      WHERE program_id = ?
      ORDER BY timestamp DESC
      LIMIT ?
    `);

    const rows: any[] = stmt.all(programId, limit);
    return rows.map((row) => JSON.parse(row.data));
  }

  static deleteOlderThan(timestamp: number): number {
    const db = getDatabase();
    const stmt = db.prepare('DELETE FROM events WHERE timestamp < ?');
    const result = stmt.run(timestamp);
    return result.changes;
  }

  static count(): number {
    const db = getDatabase();
    const stmt = db.prepare('SELECT COUNT(*) as count FROM events');
    const result: any = stmt.get();
    return result.count;
  }

  private static extractProgramId(event: GridEvent): string | null {
    if ('programId' in event) {
      return event.programId;
    }
    if ('program' in event && event.program) {
      return event.program.id;
    }
    return null;
  }
}
