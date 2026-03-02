# Badminton Tournament Manager

MVP monorepo for running local badminton tournaments with tournament setup, registration, deterministic fixture generation, scheduling, standings, score entry, and WhatsApp-ready shareable posters.

## Stack

- `apps/api`: Fastify, TypeScript, Prisma, PostgreSQL, Vitest
- `apps/web`: React, TypeScript, Vite, React Router, React Hook Form, Zod, Material UI, Vitest, Playwright
- Local infrastructure: Docker Compose

## Quick Start

1. Copy `.env.example` to `.env`.
2. Run `docker compose up postgres -d`.
3. Run `npm install`.
4. Run `npm run prisma:generate --workspace apps/api`.
5. Run `npm run db:migrate`.
6. Run `npm run db:seed`.
7. Run `npm run dev`.

## Useful Scripts

- `npm run build`
- `npm run test`
- `npm run test:e2e`
- `npm run db:migrate`
- `npm run db:seed`
- `npm run build --workspace apps/web`
- `npm run preview --workspace apps/web`

## MVP Notes

- Organizer protection is handled with a simple `x-admin-pin` header check.
- Fixture generation is deterministic and supports a seed value for repeatable shuffles.
- Shareables are rendered server-side to PNG via Playwright.
- Audit logs are written for tournament creation, fixture generation, score entry, and score override.

## Folder Structure

- `apps/api`: REST API, Prisma schema, seed, tests
- `apps/web`: user interface, frontend tests, Playwright e2e

## OpenAPI

Swagger UI is exposed by the API at `/docs`.

## PWA

- The web app is configured as an installable PWA via `vite-plugin-pwa`.
- Build the web app from the web package to generate the service worker, manifest, and icons:
  - `npm run build --workspace apps/web`
- The production build is written to:
  - `apps/web/dist`
- iPhone install instructions are available in-app at:
  - `/install`

## Deploy To Vercel

1. Push this repo to GitHub.
2. In Vercel, import the repo.
3. Set the project Root Directory to:
   - `apps/web`
4. Use these settings:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
5. Deploy and confirm the site loads over HTTPS.
6. Deep-link refreshes are supported by the root [vercel.json](/Users/raam/Documents/New%20project/vercel.json) catch-all rewrite.
