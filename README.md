# Mini API Tester

Um testador de APIs simples, no estilo de um mini Postman, feito com **Node.js** e **Angular**.
Além de enviar a requisição, você diz o que espera da resposta e o app mostra o que passou e o que falhou.

![Tela do Mini API Tester com exemplos na lateral direita e um teste com uma asserção aprovada e uma reprovada](docs/tela.jpg)

## O que dá para fazer

- Enviar requisições `GET`, `POST`, `PUT`, `PATCH` e `DELETE`, com headers e body JSON
- Ver status, tempo, tamanho, headers e body formatado
- Criar asserções: status, tempo de resposta, campo JSON (existe / é igual a) e header
- Salvar requisições junto com as asserções
- Consultar o histórico das últimas 100 execuções
- Testar na hora com os exemplos do painel à direita, que usam uma API de demonstração do próprio backend (`/api/demo`)

## Como rodar

Precisa do **Node.js 24.15 ou mais novo**.

```bash
npm run setup   # instala as dependências da raiz, do backend e do frontend
npm run dev     # sobe os dois
```

Abra <http://localhost:4200> e escolha um dos **Exemplos para testar**.

| Comando | O que faz |
|---|---|
| `npm test` | Testes do backend e do frontend |
| `npm run build` | Checagem de tipos do backend e build do frontend |

## Organização

```
backend/            API em Node.js + Express
  src/
    routes/         uma rota por arquivo: execute, requests, history, demo
    services/       chamada HTTP e avaliação das asserções
    validation.ts   formato aceito na entrada (Zod)
    db.ts           banco SQLite
  test/
frontend/           aplicação Angular
  src/app/
    core/           modelos, acesso à API, formulário e estado
    features/       um componente por pasta
```

## Como funciona

```
Angular (4200)  ->  Express (3000)  ->  API testada
                         |
                      SQLite
```

A chamada à API testada é feita pelo backend. Assim o navegador não bloqueia a requisição por CORS.

### Rotas do backend

| Rota | Função |
|---|---|
| `POST /api/execute` | Envia a requisição, avalia as asserções e grava no histórico |
| `GET /api/requests` | Lista as requisições salvas |
| `POST /api/requests` | Salva uma requisição |
| `PUT /api/requests/:id` | Atualiza |
| `DELETE /api/requests/:id` | Exclui |
| `GET /api/history` | Lista o histórico |
| `DELETE /api/history` | Limpa o histórico |

## Decisões técnicas

- **TypeScript nos dois lados.** O Node 24 executa o TypeScript direto, então o backend não tem etapa de build.
- **SQLite nativo (`node:sqlite`)**, sem instalar servidor de banco, sempre com *prepared statements*.
- **Validação na entrada** com Zod no backend e Reactive Forms no Angular.
- **Angular moderno:** componentes standalone, signals e `@if` / `@for`.
- **Limites de segurança:** timeout de 15 s, resposta limitada a 2 MB, apenas URLs `http`/`https`.

## Aviso

O app foi feito para **uso local**. O backend escuta só em `127.0.0.1` e chama qualquer URL que você informar,
por isso não deve ser publicado na internet sem proteções adicionais.
Headers salvos (como `Authorization`) ficam gravados sem criptografia em `backend/data/`, que não vai para o Git.
