import express, { type ErrorRequestHandler, type Express, type RequestHandler } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { ZodError } from 'zod';
import { demoRouter } from './routes/demo.ts';
import { executeRouter } from './routes/execute.ts';
import { historyRouter } from './routes/history.ts';
import { requestsRouter } from './routes/requests.ts';
import type { RunnerOptions } from './services/http-runner.ts';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

/** Barra DNS rebinding: um site externo não consegue usar esta API pelo navegador. */
const onlyLocalHost: RequestHandler = (req, res, next) => {
  if (LOCAL_HOSTS.has(req.hostname)) return next();
  res.status(403).json({ error: 'Acesso permitido apenas por localhost' });
};

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    const issue = error.issues[0]!;
    res.status(400).json({ error: issue.message, field: issue.path.join('.') });
    return;
  }

  // Erros do express.json() já trazem o status (JSON inválido, corpo grande demais).
  const status = typeof error.status === 'number' ? error.status : 500;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status === 500 ? 'Erro interno' : 'Corpo da requisição inválido' });
};

export function createApp(db: DatabaseSync, options?: RunnerOptions): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(onlyLocalHost, express.json({ limit: '1mb' }));
  app.use('/api/execute', executeRouter(db, options));
  app.use('/api/requests', requestsRouter(db));
  app.use('/api/history', historyRouter(db));
  app.use('/api/demo', demoRouter());
  app.use(handleError);

  return app;
}
