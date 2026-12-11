# Throughline

A high-fidelity, clickable prototype of an engineering change coordination platform for manufacturing.

Throughline connects an engineering change to its downstream consequences: affected components, manufacturing and quality requirements, owned actions, evidence, approvals, and a rule-based production-readiness decision.

> **Prototype only.** There is no backend. Demo mutations persist in browser `localStorage` (`throughline-demo-v3`) and can be reset from **Settings → Organization → Reset demo data**.

## Run

```bash
npm install
npm run dev
```

- Build: `npm run build`
- Typecheck: `npm run typecheck`
- Preview production build: `npm run preview`

## Demo organization

Kestrel Dynamics, a precision actuation manufacturer with sites in Columbus, Monterrey, and Brno.

Start signed in as **Maya Okafor**, Change manager. Switch personas from the account menu in the top-right to see how permissions, queues, and approvals change:

| Persona | Role |
| --- | --- |
| Maya Okafor | Change manager — owns the workflow, can validate impacts and authorize scoped exceptions |
| Daniel Reyes | Design engineer |
| Priya Nair | Manufacturing engineer |
| Tomás Ferreira | Quality engineer |
| Hannah Weiss | Procurement specialist |
| Marcus Bell | Production manager |
| Sana Iqbal | Supplier quality |
| Jordan Pike | Workspace admin / release approver |

## Screen map

- **Dashboard** — active changes, blocked release posture, impact queue, overdue work, recent activity
- **Engineering changes** — searchable register with lifecycle/readiness filters
- **Create change** — validated change record with revision pair, affected configuration, sites, and documents
- **Change detail** — the central workspace with Overview, Design, Impact analysis, Actions, Evidence, Approvals, and History tabs
- **Design** — revision comparison with preserved previous revision, affected configuration, revision delta, and drawing references
- **Impact register** — cross-change validation queue
- **Action tracker / My actions / Action detail** — owners, evidence, submission, and reviewer decisions
- **Production readiness** — per-change gate review, blockers, exceptions, and release authorization request
- **Approvals** — named decisions for sign-off and release
- **Change history** — append-only audit trail
- **Settings** — organization, people/roles, readiness policy, and demo reset

## Product rules reflected in the prototype

- **A missing record is never confirmation that no impact exists.** An empty assessment is shown as unvalidated, and readiness remains blocked.
- **Impact suggestions stay human-owned.** Suggested impacts are labeled and cannot be confirmed or rejected automatically.
- **Submitted work is not completed work.** Actions need reviewer approval; evidence may be mandatory.
- **Readiness is rule-based, not a completion percentage.** Gates derive from validated impacts, action coverage, owners, evidence, approvals, sign-offs, and overdue policy.
- **Readiness is not release authorization.** A cleared gate set still requires a named, explicit release decision.
- **Exceptions are explicit and permanent.** A change manager may waive a gate only with a recorded reason, scope, and identity; the failed condition remains visible.
- **The prototype does not replace PLM, ERP, MES, or QMS.** It records change coordination, references, and evidence while system-of-record data stays in the source systems.

## Stack

Vite, React 19, TypeScript, Tailwind v4, React Router, Zustand with persistence, Framer Motion, Lucide, Inter and IBM Plex Mono.
