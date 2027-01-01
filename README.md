# TeamBoard

A Kanban task board for teams. Members create tasks, assign them, set priority and due dates, drag cards between **To do / In progress / Done**, and comment. The server records every change in an activity log, saves the card order, and marks overdue tasks.

Final project for course 10266, Web Platform Development, Afeka College of Engineering. **Pair 06:** Roei Duenyas, Ben Damti.

## Tech stack

| Layer    | Technologies                                                         |
|----------|----------------------------------------------------------------------|
| Client   | React 19, TypeScript, Vite, React Router 7                          |
| Server   | Node.js 20+, Express 5 (JavaScript, ES Modules), mysql2              |
| Database | MySQL 8                                                              |
| Testing  | `requests.http` and a Postman collection                            |

## Repository structure

```
client/                 React + TypeScript app (Vite)
  src/api/client.ts     fetch wrapper for the API
  src/components/       Layout, ServerStatus, shared components
  src/pages/            one component per screen (11 screens)
  src/types.ts          types that mirror the database tables
server/                 Express REST API
  app.js                the Express app (middleware + routes)
  server.js             entry point (listen)
  db.js                 MySQL connection pool + transaction helper
  validation.js         hand-written input checks -> 400 { errors: [...] }
  routes/               URL -> controller
  controllers/          request handling and status codes
  models/               the only layer that talks to MySQL
  services/             team statistics calculations
  middleware/           logger, 404 and error handler
  database/schema.sql   creates the database (resets all data)
  database/seed.sql     demo data
  requests.http         manual API tests
  postman/              Postman collection + environment
```

## Getting started

### Prerequisites

- Node.js 20.19 or later
- MySQL 8: MySQL Community Server + Workbench, **or** Docker:
  ```bash
  docker run --name teamboard-mysql -e MYSQL_ROOT_PASSWORD=secret -p 3306:3306 -d mysql:8.4
  ```

### 1. Create the database

Run the two scripts in MySQL Workbench (lightning icon), or from a terminal:

```bash
cd server
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

Running `schema.sql` again resets all the data. Every demo user's password is `Password1!` (for example `roei@teamboard.dev`, admin: `admin@teamboard.dev`).

### 2. Run the server

```bash
cd server
cp .env.example .env        # Windows: copy .env.example .env
# edit .env and set DB_PASSWORD
npm install
npm run dev                 # http://localhost:3000/api
```

Check it: http://localhost:3000/api/health returns `200` with `"database": "connected"` (or `503` if MySQL is not reachable).

### 3. Run the client

In a second terminal:

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server forwards every `/api` request to the server on port 3000. The status line at the bottom of the page shows whether the server and the database are connected.

### 4. Test the API

- **WebStorm / VS Code:** open `server/requests.http` and run the requests.
- **Postman:** import `server/postman/teamboard-api.postman_collection.json` and `server/postman/local.postman_environment.json`, select the *TeamBoard - local* environment and run the collection.

### 5. Unit tests

Run `npm test` from `server/` with Node.js alone. The tests need no database or running API:

- `test/validation.test.js` - every validator in `validation.js` (valid demo input, each broken field, the move shapes from the challenge test cases).
- `test/teamModel.test.js` - the row helpers of the teams model (trimming, blank description -> `NULL`, counters as numbers).
- `test/teamsRoutes.test.js` - the `/api/teams` router answers bad ids and bodies with 400 before any SQL runs.
- `test/memberModel.test.js` - the "last manager" rule of the members model (404, 409, promote, demote, remove).
- `test/membersRoutes.test.js` - the `/api/teams/:teamId/members` router answers bad ids and bodies with 400 before any SQL runs.
- `test/cycleTime.test.js` - the cycle-time helper of the statistics feature.

The cycle-time helper measures hours from the first move into `in_progress` to the last move into `done`. Reopened tasks stay out of the results until completed again. With the demo history, four tasks qualify, the mean is 90 hours and the median is 96 hours.

## Scripts

| Folder   | Command           | What it does                                  |
|----------|-------------------|-----------------------------------------------|
| `server` | `npm run dev`     | Start the API with auto-restart (`--watch`)   |
| `server` | `npm test`        | Run the Node.js unit tests                    |
| `server` | `npm start`       | Start the API                                 |
| `client` | `npm run dev`     | Start the client dev server                   |
| `client` | `npm run build`   | Type-check and build the client               |
| `client` | `npm run lint`    | Lint the client                               |

## Project status

- [x] Milestone 1: specification, repository and project skeleton
- [ ] Session 10: server working against the database, full Postman collection
- [ ] Session 12: deployed to the cloud
- [ ] Session 13: presentation and defense

## Use of AI

The course allows AI tools for help. Every line of code is our responsibility, and each of us can explain every part of the project.

| Milestone | What AI helped with | How we used it |
|-----------|---------------------|----------------|
| 1 - Specification | Drafting the specification document, sketches and ERD; generating the initial project skeleton (folder structure, configuration, `schema.sql`, `seed.sql`) | We reviewed every file, checked it against the course material, and will extend it ourselves |
| Session 10 - `validation.js` (Roei) | Claude (AI coding agent) wrote `validation.js` and `test/validation.test.js` from the specification's endpoint table and `schema.sql` | Checked against the column sizes, ENUMs and status codes in the spec; 17 unit tests run with `npm test` |
| Session 10 - teams endpoints (Roei) | Claude (AI coding agent) wrote `models/teamModel.js`, `controllers/teamsController.js`, `routes/teams.js`, their unit tests and the Teams requests in `requests.http` and Postman, from the spec's endpoint table | Checked the paths and status codes against the spec and the counters against `schema.sql`; unit tests run with `npm test`; the SQL is still to be run against MySQL with the Postman Teams folder once the auth middleware is in |
| Session 10 - members endpoints (Roei) | Claude (AI coding agent) wrote `models/memberModel.js`, `controllers/membersController.js`, `routes/members.js`, their unit tests and the Members requests in `requests.http` and Postman, from the spec's endpoint and permissions tables | Checked the paths, status codes and the last-manager 409 against the spec; unit tests run with `npm test`; the SQL is still to be run against MySQL with the Postman Members folder once the auth middleware is in |
| Team statistics | Codex implemented the cycle-time helper and unit tests | Tested the calculation against demo durations and edge cases before API integration |
