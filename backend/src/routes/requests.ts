import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { toRequest } from '../db.ts';
import { savedRequestSchema, type SavedRequestInput } from '../validation.ts';

const toSaved = (row: Record<string, unknown>) => ({
  id: row['id'] as number,
  name: row['name'] as string,
  ...toRequest(row),
  createdAt: row['created_at'] as string,
  updatedAt: row['updated_at'] as string,
});

const columns = (input: SavedRequestInput) => [
  input.name,
  input.method,
  input.url,
  JSON.stringify(input.headers),
  input.body,
  JSON.stringify(input.assertions),
];

export function requestsRouter(db: DatabaseSync): Router {
  const list = db.prepare('SELECT * FROM saved_requests ORDER BY name COLLATE NOCASE, id');
  const insert = db.prepare(`
    INSERT INTO saved_requests (name, method, url, headers, body, assertions, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *
  `);
  const update = db.prepare(`
    UPDATE saved_requests
    SET name = ?, method = ?, url = ?, headers = ?, body = ?, assertions = ?, updated_at = ?
    WHERE id = ? RETURNING *
  `);
  const remove = db.prepare('DELETE FROM saved_requests WHERE id = ?');
  const notFound = { error: 'Requisição não encontrada' };

  return Router()
    .get('/', (_req, res) => {
      res.json(list.all().map(toSaved));
    })
    .post('/', (req, res) => {
      const input = savedRequestSchema.parse(req.body);
      const now = new Date().toISOString();
      res.status(201).json(toSaved(insert.get(...columns(input), now, now)!));
    })
    .put('/:id', (req, res) => {
      const input = savedRequestSchema.parse(req.body);
      const row = update.get(...columns(input), new Date().toISOString(), Number(req.params.id));
      if (!row) return void res.status(404).json(notFound);
      res.json(toSaved(row));
    })
    .delete('/:id', (req, res) => {
      const { changes } = remove.run(Number(req.params.id));
      if (!changes) return void res.status(404).json(notFound);
      res.status(204).end();
    });
}
