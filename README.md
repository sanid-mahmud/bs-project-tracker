# BS Project Tracker

A small web app that shows who is working on which project, in one place.

## Features

**Team members**
- Sign up with a `@brainstation-23.com` email, BS ID and department
- Create a project, or ask to join a running one
- Keep their role, work description, dates and links up to date
- See teammates, finished projects and notifications
- Upload a profile picture

**Project Manager**
- Dashboard with search, filters and Excel download
- Create projects, invite people and accept or reject join requests
- See each person's full project history
- Finish and reopen projects, archive and restore accounts
- Change a person's department

## Built with

Next.js, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL (Neon) and Auth.js.

## Run locally

1. Copy `.env.example` to `.env` and fill it in:
   - `DATABASE_URL`: pooled PostgreSQL connection string
   - `DIRECT_URL`: direct connection string, used by migrations
   - `AUTH_SECRET`: any long random text
2. Run:

```
npm install
npm run db:migrate
npm run dev
```

The app starts at http://localhost:3000.

## Project Manager account

There is one PM account. To create it, or to reset its password, set `PM_EMAIL` and `PM_PASSWORD` (8+ characters) in `.env`, then run:

```
npm run setup:pm
```

Remove both lines afterwards. Never commit `.env`.

## Deploy (Vercel)

Import the repository and set `DATABASE_URL`, `DIRECT_URL` and `AUTH_SECRET` as environment variables. Every push to `main` deploys again.

After a database schema change, run `npm run db:migrate` against the live database.
