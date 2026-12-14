import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { runAssertions } from '../services/assertions.ts';
import { runRequest, type RunnerOptions } from '../services/http-runner.ts';
import { requestSchema } from '../validation.ts';

const HISTORY_LIMIT = 100;

export function executeRouter(db: DatabaseSync, options?: RunnerOptions): Router {
  const insert = db.prepare(`
    INSERT INTO history (method, url, headers, body, assertions, status, time_ms, passed, total, error, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const prune = db.prepare('DELETE FROM history WHERE id NOT IN (SELECT id FROM history ORDER BY id DESC LIMIT ?)');

  return Router().post('/', async (req, res) => {
    const request = requestSchema.parse(req.body);
    const response = await runRequest(request, options);
    const assertions = runAssertions(
      request.assertions,
      response.status === null ? null : { ...response, status: response.status },
    );

    insert.run(
      request.method,
      request.url,
      JSON.stringify(request.headers),
      request.body,
      JSON.stringify(request.assertions),
      response.status,
      response.timeMs,
      assertions.filter((a) => a.passed).length,
      assertions.length,
      response.error,
      new Date().toISOString(),
    );
    prune.run(HISTORY_LIMIT);

    res.json({ ...response, assertions });
  });
}
