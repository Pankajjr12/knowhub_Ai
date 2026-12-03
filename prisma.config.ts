
import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

dotenv.config({ path: "apps/api/.env" });

const {
  DB_HOST,
  DB_PORT,
  DB_USER,
  DB_PASSWORD,
  DB_NAME,
} = process.env;

function makeDatabaseUrl(database: string) {
  return (
    `mysql://${encodeURIComponent(DB_USER!)}:${encodeURIComponent(DB_PASSWORD!)}` +
    `@${DB_HOST}:${DB_PORT || "3306"}/${database}?sslaccept=strict`
  );
}

const hasDatabaseConfig = Boolean(
  DB_HOST && DB_USER && DB_PASSWORD && DB_NAME
);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  ...(hasDatabaseConfig
    ? {
        datasource: {
          url: makeDatabaseUrl(DB_NAME!),
          shadowDatabaseUrl: makeDatabaseUrl("knowhub_shadow"),
        },
      }
    : {}),
});
