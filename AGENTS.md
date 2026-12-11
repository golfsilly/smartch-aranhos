<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project frontend conventions

- Use pnpm for dependency management and project scripts. Commit `pnpm-lock.yaml` when dependencies change.
- Use `@t3-oss/env-nextjs` via `src/env.ts` (`import { env } from "@/env"`) for all environment variables across the project. Never read `process.env` directly outside `src/env.ts` (and `scripts/load-project-env.mjs` dotenv bootstrap).
- **HIS databases (`HOSxP` and `RCM`) are strictly READ-ONLY**: NEVER execute `INSERT`, `UPDATE`, `DELETE`, `REPLACE`, DDL, or any mutating statement against `HOSxP` or `RCM`. All HIS reads must go through `readHosxp` / `readRcm` (enforced by `src/lib/db/read-only-guard.ts` + MySQL `transaction_read_only = 1` + `START TRANSACTION READ ONLY`). All app writes (auth, users, profiles, DB settings, audit logs) belong exclusively in the separate Prisma Auth database (`DATABASE_URL`).
- Use `sonner` (`toast.success`, `toast.error`, `toast.info`, `toast.warning`) via the root `<AppToaster />` (`src/components/ui/sonner.tsx`) as the primary notification mechanism for user actions and errors.
- Use shadcn/ui components with Base UI primitives. Reuse existing project components before adding new ones. Choose the Base UI variant when adding shadcn/ui components and preserve its keyboard and focus behavior when customizing them.
- Style components with Tailwind CSS v4 utilities in `className` by default. Reuse the project's theme tokens. Keep shared theme definitions and global styles in `src/app/globals.css`. Use inline styles only when a value must be computed at runtime and cannot be expressed with utilities.
- Use Recharts for charts. Reuse the project's shadcn/ui chart components when available. Keep charts responsive, label units clearly, and use theme tokens for chart colors.

## Route loading states

- When adding or substantially changing an App Router `page.tsx`, add or update a sibling `loading.tsx` with a skeleton specific to that route. Keep the skeleton's UI in the owning feature when the page is feature-based.
- Match the page's initial hierarchy, spacing, widths, and responsive breakpoints to minimize layout shift. Reuse the shared skeleton primitive and theme tokens. Make placeholders non-interactive, provide one accessible loading message, and respect reduced-motion preferences.
- Use the route loading boundary for initial navigation. When async work needs a nested Suspense boundary, provide a fallback for that part of the screen. Keep runtime layout reads inside a narrow Suspense boundary so they can stream independently of the page.
