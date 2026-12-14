/**
 * API de demonstração: serve de alvo para os exemplos da tela, sem depender de internet.
 * Os dados são fixos e nada é gravado.
 */
import { Router } from 'express';
import { setTimeout as sleep } from 'node:timers/promises';

const USERS = [
  { id: 1, nome: 'Ana Souza', email: 'ana@exemplo.com', endereco: { cidade: 'Recife' } },
  { id: 2, nome: 'Bruno Lima', email: 'bruno@exemplo.com', endereco: { cidade: 'Curitiba' } },
  { id: 3, nome: 'Carla Dias', email: 'carla@exemplo.com', endereco: { cidade: 'Manaus' } },
];

export const DEMO_TOKEN = 'token-de-exemplo';

const findUser = (id: string) => USERS.find((user) => user.id === Number(id));
const notFound = { erro: 'Usuário não encontrado' };

export function demoRouter(): Router {
  return Router()
    .get('/usuarios', (_req, res) => {
      res.json(USERS);
    })
    .get('/usuarios/:id', (req, res) => {
      const user = findUser(req.params.id);
      if (!user) return void res.status(404).json(notFound);
      res.json(user);
    })
    .post('/usuarios', (req, res) => {
      if (!req.body?.nome) return void res.status(400).json({ erro: 'Informe o nome' });
      res.status(201).json({ ...req.body, id: USERS.length + 1 });
    })
    .put('/usuarios/:id', (req, res) => {
      const user = findUser(req.params.id);
      if (!user) return void res.status(404).json(notFound);
      res.json({ ...user, ...req.body, id: user.id });
    })
    .delete('/usuarios/:id', (req, res) => {
      if (!findUser(req.params.id)) return void res.status(404).json(notFound);
      res.status(204).end();
    })
    .get('/privado', (req, res) => {
      if (req.get('authorization') !== `Bearer ${DEMO_TOKEN}`) {
        return void res.status(401).json({ erro: 'Envie o header Authorization' });
      }
      res.json({ mensagem: 'Acesso liberado' });
    })
    .get('/lento', async (_req, res) => {
      await sleep(1500);
      res.json({ mensagem: 'Demorei de propósito' });
    });
}
