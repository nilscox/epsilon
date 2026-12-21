import { defineConfig } from 'drizzle-kit';

const { DATABASE_FILE: url } = process.env;

if (!url) {
  throw new Error('DATABASE_FILE must be set (see .env)');
}

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/database/schema.ts',
  dbCredentials: { url },
});
