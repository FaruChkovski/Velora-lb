# Velora: Local → Vercel Sync Explanation + `diagram.html`

## Goal

Create a standalone visual guide at `D:\Velora\assets\diagram.html` (created by an
implementation-capable agent — this plan does not create it) explaining, in Velora's
own theme system:

1. Why production on Vercel is outdated while local sorting + image-addition work.
2. The git-commit vs git-push vs Vercel-deploy lifecycle.
3. The database versioning / environment strategy and the primary DB's role.

Out of scope for this task: merging branches, pushing, or deploying. The page
documents the deploy runbook; it does not execute it.

## Verified facts (evidence, 2026-12-13)

| Fact | Evidence |
|---|---|
| Current checkout: branch `demote`, clean tree, `## demote...origin/demote` | `git status`; `/.gitignore:45` ignores `/assets/` |
| `demote` = `34d6a5b` "Server pagination, filters and grid/list views…" is **one commit ahead** of `main` and `origin/main` (`22c4bb7` "Prerender only sample product pages…") | `git log --oneline` on both; `git diff --stat main..HEAD` = 34 files, +4742/−441 |
| That single commit bundles **both features**: shop sort (`?sort=`, server-side `lib/shop/query.ts:434-446`, `lib/shop/query.ts:154-171`) and admin image addition (Vercel Blob upload `app/api/upload/route.ts:20-44`, modal `components/admin/ProductFormModal.tsx:201-228,575-654`) | commit `34d6a5b` body + file list |
| Repo default branch is `main` (`origin/HEAD -> origin/main`), GitHub `FaruChkovski/Velora-lb`. Vercel project `velora-lb` (`prj_PJjJqeek3qOn4uDLotizuRoiWwvz`, `.vercel/project.json:1`) serves production (`velora-lb.com`, `.env.example:16`) from the production branch ⇒ `main` | `git branch -a`, `git remote -v` |
| `demote` **is** pushed (`origin/demote` exists) — so this is not "forgot to push." Pushing a non-production branch yields at most a **Preview** deployment; the production domain still serves `main`@`22c4bb7` | branch list above |
| DB: single Prisma datasource, `url = env("DATABASE_URL")` (`prisma/schema.prisma:5-8`); singleton client `lib/db.ts:7-15`; `isDbConfigured()` gates DB-primary vs static fallback (`lib/db.ts:17-20`, `lib/catalog.ts:241-270` — lens-care only until seeded) | schema + lib |
| No sync/replication code exists. `DATABASE_URL` is per-environment env config; whichever Postgres it names is that environment's sole source of truth. Catalog seed is per-environment and local-only: `lib/all-stock.csv` is gitignored (`.gitignore:51-52`), absent on Vercel by design; `pnpm db:migrate` + `pnpm db:seed` must run per env (`README.md:23-40`, `prisma/seed.ts:11-13`). Migrations version the **schema** (3 migrations in `prisma/migrations/`), not the data. | README, seed.ts, .gitignore |
| Images live in Vercel Blob; only URLs persist (`Product.images String[]`, `prisma/schema.prisma:110`), written on modal Save (`app/api/upload/route.ts:36-39`, `ProductFormModal.tsx:317`). Token server-only: `BLOB_READ_WRITE_TOKEN` or a sole `*_READ_WRITE_TOKEN` (`app/upload/route.ts:12-18`). Blob host already allow-listed for `next/image` (`next.config.ts:12`) | schema, upload route |
| Theme system to replicate: CSS vars in `app/globals.css:15-117` (light sand/ivory/espresso/terracotta `:root`, `.dark` espresso, `.christmas` deep crimson), class-driven on `<html>`, 4 preferences system/light/dark/christmas, `localStorage` key `velora-theme`, December auto-Christmas, pre-paint script (`lib/theme.ts:18-109`; toggle pattern `components/ThemeToggle.tsx:60-123`) | globals.css, lib/theme.ts |

### Root cause (one line for the diagram)

Local = branch `demote`@`34d6a5b` (has features). Production =
branch `main`@`22c4bb7` (does not). `git commit` saved the work locally;
`git push` published it to GitHub `demote` and to a Vercel Preview at most —
neither updates the production deployment, which only follows `main`.

### Unverified — must check before finalizing DB wording

Whether `.env.local`'s `DATABASE_URL` host equals the Vercel **Production**
`DATABASE_URL` host (shared Neon prod DB ⇒ local dev writes prod data, no
separation/sync) or is `localhost`/a dev DB (fully separate; each env seeded
independently). Code permits both; do **not** read or print secrets:

- Compare **hostnames only** (strip user/pass/query): local side via
  `vercel env pull` to a temp file or by eye in the editor; prod side in the
  Vercel dashboard → Settings → Environment Variables.
- Diagram wording must state the verified branch and drop the other, or show
  the conditional explicitly if it cannot be verified.

## Content plan for `diagram.html`

Single self-contained static file at `D:\Velora\assets\diagram.html` (note:
`/assets/` is gitignored — `.gitignore:45` — so it is a local-only document,
intentionally not committed/deployed; flag this in the page footer).

### Visual design — Velora theme system, standalone

- Copy the three token blocks verbatim from `app/globals.css:15-117`
  (`:root` light, `.dark`, `.christmas` → `--background`, `--surface`,
  `--surface-strong`, `--ink`, `--muted`, `--border`, `--accent`,
  `--accent-soft`, `--gold`, `--hero`, `--radius-card: 1.5rem`, etc.), plus
  `::selection` and `:focus-visible` rules (`globals.css:174-183`). No
  Tailwind build, no `next/font`: font stacks `var(--font-jakarta, …system-ui)`
  / Instrument→Georgia fallback per `globals.css:141-142,160`.
- Theme toggle replicating `lib/theme.ts` + `ThemeToggle.tsx`: System/Light/
  Dark/Christmas menu (`role=radiogroup`), `localStorage` key `velora-theme`,
  `data-theme` on `<html>`, pre-paint inline script adapted from
  `themeInitScript()` (`lib/theme.ts:92-109`) including December auto-Christmas;
  respect `prefers-reduced-motion` (`globals.css:286-304`).
- Mermaid via CDN (`mermaid` ESM, `securityLevel: 'strict'`, theme-mapped
  node/edge colors driven by the CSS vars above), with print/offline fallbacks:
  each diagram also exists as a styled HTML table/step list so the page still
  reads with no network. Mark diagrams `aria-label`ed; keep text content as
  real HTML (not only inside SVG) for accessibility/search.

### Sections (in order)

1. **TL;DR banner** — "You are on `demote`. Vercel production serves `main`.
   Same repo, different branches." Show the two SHAs side by side.
2. **Git & deployment lifecycle (Mermaid flowchart)** — edit → `git add` →
   `git commit` (local snapshot only, nothing leaves the machine) → verify
   locally (`pnpm dev`, `pnpm build`, `pnpm lint` per `package.json:6-9`) →
   `git push` (publishes branch to GitHub `origin`) → Vercel reacts:
   push to `main` ⇒ **Production** deployment on the domain; push to any other
   branch ⇒ **Preview** URL only. Annotate `demote≠main` divergence point.
3. **commit vs push vs deploy** — three-column comparison table: what each
   does, where the code lives after each step, what Vercel sees. Explicit:
   neither commit nor push alone updates production; merge/push to `main`
   (or fast-forward `main` to `demote`, or promote the Preview in dashboard)
   does.
4. **Runbook: publish the current features** — numbered, copy-pasteable:
   verify build locally → `git checkout main` → merge/fast-forward `demote`
   → `git push origin main` → watch Vercel build → confirm domain serves
   `34d6a5b`. Include rollback note (revert/redeploy previous `main` commit).
   Mark clearly: **documented here, not executed by this task.**
5. **Database architecture (Mermaid diagram)** — Local dev and Vercel
   Production as two app instances, each bound by its own
   `DATABASE_URL` env var to a Postgres identified by hostname (filled in
   from the verification step above); arrows only via Prisma
   (`prisma/schema.prisma:5-8`); **no sync arrow** between environments.
   Schema-versioning (Prisma migrations, 3 applied) vs data (seeded per env
   from gitignored `lib/all-stock.csv`; unseeded ⇒ static lens-care fallback
   `lib/catalog.ts:199-225`). Table map from schema: `User/Account/Session/
   VerificationToken`, `Product→ProductVariant`, `Order→OrderItem`,
   `StoreSettings` singleton. Callouts: `Product.images` stores Blob URLs
   only; `sortOrder` on Product/ProductVariant (`schema.prisma:109,141`) is
   data the new sort UI reads — code deploys via git, data does not.
6. **"Why is remote outdated?" troubleshooting checklist** — branch check
   (`git branch --show-current`, compare `git log -1 main` vs `-1 HEAD`),
   preview-vs-production URL check, failed-build check, wrong-env
   `DATABASE_URL` check, Blob token check (`*_READ_WRITE_TOKEN`).
7. **Footer** — local-only file note (gitignored `/assets/`), generation date,
   source files referenced.

## Implementation steps (for the implementing agent)

1. Verify DB hostnames (host-only comparison, no secret values in chat/files).
2. Create `D:\Velora\assets\diagram.html` per the content plan above; embed
   the three Velora token blocks and the 4-way theme toggle; Mermaid CDN +
   HTML fallbacks.
3. Keep every claim tied to a cited file:line (branch SHAs, `schema.prisma`,
   `lib/catalog.ts`, upload route, `.gitignore` lines). No invented hosts,
   URLs, or env values.
4. Validate: open the file in a browser via `file://`; toggle all four
   themes (persist after reload, Christmas in December); test with network
   blocked (fallbacks readable); print preview sane; keyboard-focusable
   toggle; `prefers-reduced-motion` honored.
5. Sanity-check SHAs/branch names against `git log`/`git branch -a` at build
   time — if `main` has moved since this plan, update the banner numbers.

## Risks / notes

- **Shared-DB hazard:** if local `DATABASE_URL` is the prod Neon DB, local
  admin edits/sorts/image saves already mutate production data. The diagram
  must warn, not normalize, this. Recommend (document-only) a separate dev
  branch/DB.
- `/assets/` gitignored: the deliverable will not appear in `git status` and
  must never be force-added as part of this task.
- Mermaid CDN requires network; fallbacks are mandatory, not optional.
- After any future promotion of `demote`→`main`, the TL;DR banner SHAs go
  stale — date-stamp them and note the regeneration trigger.

## Open question (non-blocking default chosen)

Promote `demote`→`main` now? **Default: no** — this task documents and
explains only; the runbook in the page is the promotion path when the user
chooses to execute it.
