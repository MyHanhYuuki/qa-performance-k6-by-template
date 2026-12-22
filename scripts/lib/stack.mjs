// Facts of the system under test and of the load generator, in one place (example: QuickPizza 0.15.32 + PostgreSQL 18.7).
// Change this file, docker-compose.yml, qa-targets.json and the journey when the project tests another system
// (tooling-performance-k6.md section 8). Images and limits live in docker-compose.yml only.
export const STACK = {
  composeFile: 'docker-compose.yml',
  // Services of docker-compose.yml: system under test, its database, the load generator (profile "tools").
  services: { app: 'app', db: 'db', k6: 'k6' },
  // Container names (container_name in docker-compose.yml; the k6 container gets its name from run-k6.mjs).
  containers: { app: 'qp-app', db: 'qp-db', k6: 'qp-k6' },
  // URL of the system inside the Docker network (what k6 calls) and from the host (readiness, server metrics).
  baseUrlInNetwork: 'http://qp-app:3333',
  baseUrlFromHost: 'http://127.0.0.1:3333',
  readyPath: '/ready',
  readyTimeoutSeconds: 60,
  // Server-side evidence (PF bottleneck table): Prometheus histogram of the app, per route label.
  metricsPath: '/metrics',
  serverMetric: 'quickpizza_server_http_request_duration_seconds',
  serverPaths: ['/api/pizza'],
  // Row counts recorded at the start of each run (the data size changes the latency of POST /api/pizza).
  db: { user: 'postgres', name: 'quickpizza_db', countTables: ['pizzas', 'pizza_to_ingredients', 'users'] },
  // Journey file started by run-k6.mjs (path inside the project).
  journey: 'k6/journeys/pizza.js',
  // Environment variables of the app a control run may set (fault injection of the system under test).
  appEnvAllowed: /^QUICKPIZZA_(DELAY|FAIL_RATE)_[A-Z0-9_]+$/,
};
