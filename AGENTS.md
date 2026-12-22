# AI Agent Guidelines for cdperf

This file provides context for AI coding agents (Claude Code, GitHub Copilot, Cursor, etc.) working in this repository.

## Repository Overview
- **Product family:** oCIS
- **Primary language(s):** TypeScript
- **Build system:** pnpm, Turbo (monorepo), tsup (bundles the k6 scripts)
- **Test framework:** vitest for unit tests (run through Turbo); k6 runs the performance tests
- **CI system:** GitHub Actions

## Architecture & Key Paths
- `packages/k6-tdk/` - k6 test development kit
- `packages/k6-tests/` - Ready-to-use k6 performance tests
- `packages/eslint-config/` - Shared ESLint configuration
- `packages/tsconfig/` - Shared TypeScript configuration
- `packages/turbowatch/` - Shared Turbowatch configuration
- `docs/` - Documentation (VitePress)
- `.vitepress/` - VitePress site configuration
- `package.json` - Root package definition (pins the pnpm version in `packageManager` and the Node version in `engines` / `volta`)
- `pnpm-workspace.yaml` - pnpm workspace configuration
- `pnpm-lock.yaml` - Lockfile
- `turbo.json` - Turbo monorepo configuration

## Development Conventions
- **Branching:** `main` is the default branch. `next` still exists until it is merged into `main` and retired (Jira epic OCISDEV-1894); until then the two branches must use the same toolchain (see [Toolchain](#toolchain)).
- **Commit messages:** DCO sign-off required (`git commit -s`)
- **Code style:** ESLint (shared `@ownclouders/eslint-config`, with `eslint-config-prettier`); `syncpack` keeps dependency versions the same in every package
- **PR process:** Open a PR against main. All CI checks must pass.

## Toolchain

`main` and `next` use the same toolchain files and the same `pnpm-lock.yaml`, byte for byte. A toolchain change is made on both branches in the same way, or not at all. The alignment is tracked in OCISDEV-1902.

> **Transition:** until the OCISDEV-1902 pull requests are merged, `main` still pins pnpm 7.30.5, Turbo 1, TypeScript 5.1 and Node 18, and `next` still uses vitest 2. Check `package.json` on your branch before you assume the versions below.

| Tool | Version | Pinned in |
|---|---|---|
| Node.js | 22 (`>=20.19`) | `package.json` `engines` / `volta`, `.github/workflows/*.yml` `node-version` |
| pnpm | 9.1.0 | `package.json` `packageManager` only (never pass `version:` to `pnpm/action-setup`) |
| Turbo | 2.x (`tasks` schema in `turbo.json`) | root `package.json` |
| TypeScript | 5.5 | every `package.json` |
| vitest | 4.x, with `vite` 7 as a devDependency of `k6-tdk` and `k6-tests` ([#109](https://github.com/owncloud/cdperf/issues/109)) | `packages/k6-tdk`, `packages/k6-tests` |
| tsup | 8.x | `packages/k6-tdk`, `packages/k6-tests`, `packages/turbowatch` |
| `@types/k6` | 0.53 | `packages/k6-tdk`, `packages/k6-tests` |
| VitePress | 1.3.2, ESM config (`.vitepress/config.mts`) | root `package.json` |

- Keep the existing lockfile resolutions. Update `pnpm-lock.yaml` with `pnpm install` on top of the current lockfile; do not delete and regenerate it, because that pulls newer versions inside the ranges (for example TypeScript 5.9) and adds new type errors.
- Run `pnpm install` only on a clean tree (no `lib/` or `dist/` folders). Otherwise the generated `packages/k6-tdk/lib/*/package.json` files become workspace projects and end up in the lockfile.
- Dependabot opens updates against `main` only. Apply the same change to `next` by hand until `next` is retired.

## Build & Test Commands
```bash
# Use Node 22 and the pnpm version pinned in package.json
nvm use 22 && corepack enable

# Install dependencies (CI and reviews: reproduce the lockfile exactly)
pnpm install --frozen-lockfile

# Build (run before `pnpm test`: the k6-tests specs import the built k6-tdk `lib/`)
pnpm build

# Test (turbo caches results; add `-- --force` to really re-run)
pnpm test

# Typecheck (tsup does not type-check, so run this per package)
(cd packages/k6-tdk && npx tsc --noEmit --emitDeclarationOnly false -p .)
(cd packages/k6-tests && npx tsc --noEmit --emitDeclarationOnly false -p .)

# Check that every built k6 script loads in k6
for f in packages/k6-tests/artifacts/*.js; do k6 inspect "$f" > /dev/null || echo "FAIL $f"; done

# Lint
pnpm lint

# Fix lint issues
pnpm lint:fix

# Development mode
pnpm dev

# Documentation (dev server / production build, as run by the deploy workflow)
pnpm docs:dev
pnpm docs:build
```

## Important Constraints
- All code contributions must be compatible with the **Apache-2.0** license
- Do not introduce new **copyleft-licensed dependencies** (GPL, AGPL, LGPL, MPL) without explicit discussion in an issue first. This is especially important for repos migrating to Apache 2.0.
- Do not introduce new dependencies without discussion in an issue first
- This is a pnpm workspace monorepo - respect package boundaries
- Performance tests target k6 - follow k6 patterns and APIs


## OSPO Policy Constraints

### GitHub Actions
- **Only** use actions owned by `owncloud`, created by GitHub (`actions/*`), verified on the GitHub Marketplace, or verified by the ownCloud Maintainers.
- Pin all actions to their full commit SHA (not tags): `uses: actions/checkout@<SHA> # vX.Y.Z`
- Never introduce actions from unverified third parties.

### Dependency Management
- Dependabot is configured for automated dependency updates.
- Review and merge Dependabot PRs as part of regular maintenance.
- Do not introduce new dependencies without discussion in an issue first.

### Git Workflow
- **Rebase policy**: Always rebase; never create merge commits. Use `git pull --rebase` and `git rebase` before pushing.
- **Signed commits**: All commits **must** be PGP/GPG signed (`git commit -S -s`).
- **DCO sign-off**: Every commit needs a `Signed-off-by` line (`git commit -s`).
- **Conventional Commits & Squash Merge**: Use the [Conventional Commits](https://www.conventionalcommits.org/) format where the repository enforces it. Many repos use squash merge, where the PR title becomes the commit message on the default branch — apply Conventional Commits format to PR titles as well. A reusable GitHub Actions workflow enforces this.

## Context for AI Agents
- Match existing code style
- Do not refactor unrelated code in the same PR
- Write tests for new functionality
- Keep PRs focused and atomic
- This is a monorepo - changes should be scoped to the relevant package
- Follow existing k6 test patterns when adding new performance tests
