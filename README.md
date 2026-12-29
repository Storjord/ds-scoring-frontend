# Scoring frontend

The pages for scoring a club's indoor archery competition, in React and TypeScript. The [backend](https://github.com/Storjord/scoring-backend) decides every score; the pages show it. The rules are in the backend's [spec](https://github.com/Storjord/scoring-backend/blob/main/docs/qualification-round-spec.md), and the terms in its [CONTEXT.md](https://github.com/Storjord/scoring-backend/blob/main/CONTEXT.md).

## Getting started

You need the Node version in `.nvmrc`.

```sh
npm ci
npm run check
```

`npm run check` runs the type check, lint, tests and mutation testing. It needs neither Docker nor the backend: MSW fakes the backend in the tests. Each part also runs alone: `npm run typecheck`, `npm run lint`, `npm test` and `npm run mutation`. `npm run format` fixes the formatting.

## Running the page against the backend

1. In the backend repo, with Docker running, start the backend on `http://localhost:8080`. It starts PostgreSQL and a mock Google in Docker:

   ```sh
   ./gradlew :app:bootRun
   ```

2. In this repo, start the page on `http://localhost:5173`:

   ```sh
   npm run dev
   ```

The dev server forwards `/api`, `/oauth2` and `/login/oauth2` to the backend, so the browser sees one origin. The port is fixed, as the backend sends logins back to it.

To log in, open `http://localhost:5173` and press "Logg inn med Google". The backend's README says what to type on the mock Google's form.

`CLAUDE.md` describes how work is done in this repo, test first and one pull request at a time.
