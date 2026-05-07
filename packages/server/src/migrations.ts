import { pool } from "./db";
import { logger } from "./lib/logger";

interface Migration {
  version: number;
  name: string;
  sql: string;
}

const migrations: Migration[] = [
  {
    version: 1,
    name: "create_events",
    sql: `
      CREATE TABLE IF NOT EXISTS events (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id     TEXT NOT NULL,
        type        TEXT NOT NULL,
        data        JSONB NOT NULL DEFAULT '{}',
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS events_user_id_idx ON events(user_id);
      CREATE INDEX IF NOT EXISTS events_created_at_idx ON events(created_at DESC);
    `,
  },
  {
    version: 2,
    name: "create_projects_and_api_keys",
    sql: `
      CREATE TABLE IF NOT EXISTS projects (
        id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name        TEXT NOT NULL,
        created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS api_keys (
        id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        key           TEXT NOT NULL UNIQUE,
        key_prefix    TEXT,
        project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        name          TEXT NOT NULL DEFAULT 'Default',
        last_used_at  TIMESTAMPTZ,
        created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS api_keys_key_idx ON api_keys(key);
      CREATE INDEX IF NOT EXISTS api_keys_prefix_idx ON api_keys(key_prefix);
    `,
  },
  {
    version: 3,
    name: "add_performance_indexes",
    sql: `
    CREATE INDEX IF NOT EXISTS events_user_id_created_at_idx
      ON events(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS events_type_idx
      ON events(type);
  `,
  },
];

async function migrate() {
  // create migrations tracking table
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version     INTEGER PRIMARY KEY,
      name        TEXT NOT NULL,
      run_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // get already-run versions
  const { rows } = await pool.query(`SELECT version FROM schema_migrations`);
  const ran = new Set(rows.map((r: { version: number }) => r.version));

  // run pending migrations in order
  for (const migration of migrations) {
    if (ran.has(migration.version)) {
      logger.info(
        `Migration ${migration.version} (${migration.name}) already run — skipping`,
      );
      continue;
    }

    logger.info(`Running migration ${migration.version}: ${migration.name}`);
    await pool.query(migration.sql);
    await pool.query(
      `INSERT INTO schema_migrations (version, name) VALUES ($1, $2)`,
      [migration.version, migration.name],
    );
    logger.info(`Migration ${migration.version} complete`);
  }

  logger.info("All migrations complete");
  await pool.end();
}

migrate().catch((err) => {
  logger.error({ err }, "Migration failed");
  process.exit(1);
});
