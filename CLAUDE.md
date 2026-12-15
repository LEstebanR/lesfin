# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Personal finance app (single-user, personal project — not launched, no real users yet). Issues are tracked in GitHub Issues (`LEstebanR/lesfin`).

`main` is protected on GitHub: changes go through a short-lived branch + PR, and the CI checks (Typecheck, Lint, Test) must pass before merging. No release branches.

## Commands

- `bun dev` — start dev server (Turbopack)
- `bun run build` / `bun run start` — production build / start (`build` runs `scripts/vercel-build.sh`: `prisma migrate deploy` when `VERCEL_ENV` is `production` (Neon `main`) or `preview` (the shared Neon `preview` branch; the build refuses if it points at production's endpoint), never locally; then `next build`)
- `bun run lint` — ESLint (`next/core-web-vitals`, `next/typescript`)
- `bun run format` — Prettier (writes in place)
- `bun run prisma:generate` — regenerate Prisma client
- `bun run prisma:migrate` — create/apply a dev migration
- `bun run prisma:studio` — open Prisma Studio
- `bun run prisma:push` — push schema without a migration

**Bun is the only package manager** — there's a single `bun.lock`; don't run `npm install` or add a `package-lock.json`.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS 4 + Radix UI / shadcn (`components.json`: style `new-york`, RSC on, icon library `lucide`)
- Prisma + **Neon** (serverless Postgres) — Neon project `personal-finances` (`young-river-84996872`)
- **better-auth** — Google OAuth only (no email/password). `AuthAccount` is better-auth's own account/credential model, mapped away from `Account` (the business model for bank/cash accounts) to avoid a name collision.

Supabase has been fully removed — there's no `utils/supabase/*`, no `@supabase/*` dependency, no `supabase/*.sql`. Don't reintroduce it.

## Architecture

- Server Actions live in `actions.ts` next to the route/feature that uses them (e.g. `app/dashboard/accounts/actions.ts`, `app/dashboard/transactions/actions.ts`, `app/dashboard/overview/actions.ts`), not in a shared actions directory.
- Domain logic parameterised by `userId` (`*ForUser(userId, …)`) lives in a sibling `domain.ts` without `'use server'`: every export of a `'use server'` module can become a Server Action, and these functions trust their `userId` argument. `actions.ts` keeps only session-checked wrappers; the mobile REST API (`app/api/v1/*`, see `docs/mobile-api.md`) and the MCP server call `domain.ts` directly. Throw `BusinessRuleError` (`lib/errors.ts`) for user-facing refusals.
- `lib/prisma.ts` exports the Prisma client singleton (Prisma 7: it connects through `@prisma/adapter-pg` with `DATABASE_URL`; the CLI reads `DIRECT_URL` from `prisma.config.ts`, which also loads `.env`, since Prisma no longer does); `lib/auth.ts` is the better-auth server config; `lib/auth-client.ts` is the browser client (`authClient.signIn.social`, `authClient.signOut`, `useSession`); `lib/session.ts` exposes `getServerSession()` for Server Components/Actions.
- Prisma `Decimal` fields (balances/amounts) must be converted with `Number(...)` before returning from a Server Action to a Client Component — Decimal instances don't survive RSC serialization.
- Account balance mutations (`createTransactionForUser`, `createTransferForUser` in `app/dashboard/transactions/domain.ts`) run inside `prisma.$transaction` using atomic `increment`/`decrement`, not read-then-write.
- UI primitives (shadcn-generated) live in `components/ui/`; feature components live in `components/dashboard/`.
- `components/dashboard/*` are client components that call Server Actions directly (no REST layer) — `app/dashboard/page.tsx` switches between them based on a `?<view>` search param rather than separate routes.
- Import order and formatting are enforced by Prettier plugins (`@trivago/prettier-plugin-sort-imports`, `prettier-plugin-tailwindcss`) — run `bun run format` rather than hand-ordering imports.
- Path alias: `@/*` maps to the repo root (`tsconfig.json`).
- Billing uses Polar (organization **LESFin**, which only holds lesfin). The production webhook must point to `https://www.lesfin.app/api/webhooks/polar` — `lesfin.app` 308-redirects to `www` and Polar doesn't follow redirects. Webhook mapping lives in `lib/polar-webhook.ts` and resolves the user from `metadata.userId` before `customer.externalId`.
- `middleware.ts` does a lightweight, Edge-safe cookie check (`getSessionCookie` from `better-auth/cookies`) to gate all routes except `/`, `/login`, `/signup` — it does not hit the database. Full session validation (`getServerSession()`) happens in `app/dashboard/layout.tsx` and in each Server Action.
