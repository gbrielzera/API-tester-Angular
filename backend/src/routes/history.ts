import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { toRequest } from '../db.ts';

export function historyRouter(db: DatabaseSync): Router {
  const list = db.prepare('SELECT * FROM history ORDER BY id DESC');
  const clear = db.prepare('DELETE FROM history');

  return Router()
    .get('/', (_req, res) => {
      res.json(
        list.all().map((row) => ({
          id: row['id'],
          request: toRequest(row),
          status: row['status'],
          timeMs: row['time_ms'],
          passed: row['passed'],
          total: row['total'],
          error: row['error'],
          createdAt: row['created_at'],
        })),
      );
    })
    .delete('/', (_req, res) => {
      clear.run();
      res.status(204).end();
    });
}
