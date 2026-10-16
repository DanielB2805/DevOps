# Contributing

## 1. Branching model (Git Flow)

```text
main        production; auto-deploys; protected
 └─ develop integration branch; protected
     ├─ feature/<issue-no>-short-name
     ├─ bugfix/<issue-no>-short-name
     ├─ release/sprint-N
     └─ hotfix/<issue-no>-short-name   (branches from main)
```

- Never push directly to `main` or `develop`.
- Branch names: lowercase, hyphen-separated, start with the issue number, e.g. `feature/user-login`.
- Keep branches short-lived and rebase/merge `develop` into them regularly to avoid large conflicts.

## 2. Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```text
<type>: <short summary in present tense> (#issue)
```

Types: `feat`, `fix`, `docs`, `test`, `refactor`, `style`, `ci`, `chore`.

Examples:

```text
feat: add POST /api/auth/login endpoint (#12)
fix: prevent crash when cart is empty (#27)
ci: cache npm dependencies in workflow (#31)
```

Make small, logical commits. Avoid "misc changes" or "WIP" on shared branches.

## 3. Pull requests

1. Open a PR from your branch **into `develop`** (never `main`, except release/hotfix branches).
2. Fill in the PR template and link the issue with `Closes #n`.
3. PR checklist (author):
   - [ ] Code builds and runs locally
   - [ ] New/changed behaviour has tests
   - [ ] `npm run lint` and `npm test` pass in `backend/` and `frontend/`
   - [ ] Docs updated (README, `docs/api.md`, etc.) where relevant
   - [ ] No secrets or `.env` files committed
4. Keep PRs small.
5. Move the card to **In Review**.

### Merge requirements

- At least **1 approving review** from a teammate who is not the author
- All CI checks passing (lint, unit, integration, build)
- All review conversations resolved
- Branch up to date with the target branch
- Merge method: **squash and merge** into `develop`; **merge commit** for releases into `main`

## 4. Code review

**Reviewers** should check:

- Does it meet the acceptance criteria in the issue?
- Is the code readable, consistent with our style, and free of obvious bugs?
- Are tests meaningful (not just present)?
- Have you **pulled the branch and run it**? Reviews must include at least a quick manual test of the feature.

**Authors** should respond to every comment (fix it or explain why not), and should not merge their own PR.

Be kind and specific. Review the code, not the person.

## 5. Local development

```bash
git clone <repo-url>
cd <repo>
cp .env.example .env            # fill in values; NEVER commit .env

# Backend
cd backend && npm ci && npm run dev      # http://localhost:5000

# Frontend (new terminal)
cd frontend && npm ci && npm run dev     # http://localhost:3000

# Optional: full stack + Prometheus/Grafana/Loki
docker compose up --build
```

Useful scripts: `npm test`, `npm run lint`, `npm run format`.
