import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDatabase(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });

  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_requests (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      method     TEXT NOT NULL,
      url        TEXT NOT NULL,
      headers    TEXT NOT NULL,
      body       TEXT NOT NULL,
      assertions TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS history (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      method     TEXT NOT NULL,
      url        TEXT NOT NULL,
      headers    TEXT NOT NULL,
      body       TEXT NOT NULL,
      assertions TEXT NOT NULL,
      status     INTEGER,
      time_ms    INTEGER NOT NULL,
      passed     INTEGER NOT NULL,
      total      INTEGER NOT NULL,
      error      TEXT,
      created_at TEXT NOT NULL
    );
  `);

  return db;
}

/** Converte as colunas comuns de volta para o formato de requisição. */
export function toRequest(row: Record<string, unknown>) {
  return {
    method: row['method'] as string,
    url: row['url'] as string,
    headers: JSON.parse(row['headers'] as string),
    body: row['body'] as string,
    assertions: JSON.parse(row['assertions'] as string),
  };
}
