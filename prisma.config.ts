import { existsSync } from 'node:fs'
import { defineConfig } from 'prisma/config'

// Prisma 7 no longer loads .env by itself. Local CLI runs read it here; on
// Vercel and in CI the variables come from the environment and there is no
// .env file. Variables already set are not overwritten.
if (existsSync('.env')) process.loadEnvFile('.env')

// Prisma 7 no longer reads connection URLs from schema.prisma. The CLI
// (migrate, studio, db push) uses the direct, unpooled connection; the app
// connects through the driver adapter in lib/prisma.ts with DATABASE_URL.
// process.env instead of env(), which throws when the variable is missing:
// `prisma generate` runs on install (CI included) and needs no database.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL },
})
