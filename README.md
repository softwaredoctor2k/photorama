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
