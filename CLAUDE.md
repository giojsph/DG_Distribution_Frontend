# CLAUDE.md

Project guide for Claude when working on this frontend codebase. Read this before making changes.

## Project Overview

Inventory, sales, and field-operations management system. Combines a desktop-first admin dashboard with mobile-friendly modules for field agents.

**Core modules:**
- Authentication, roles, and user management
- Product & SKU management
- Inventory IN/OUT with low stock detection
- Transaction history (audit-style)
- Reports with printing
- Agent tracking (routes, images, uploads, GPS + timestamps)
- Sales & delivery reports
- Stock recommendations / analytics

## Tech Stack

- **React + Vite**
- **TailwindCSS** for styling
- **React Router** for routing
- **Axios** for HTTP
- **TanStack Query** for all server state (caching, refetching, loading/error)
- **Zustand** for auth and UI state (no Redux)
- **React Hook Form + Zod** for forms and validation
- **dayjs** for dates

Do not introduce new state libraries or UI kits without discussion.

## Architecture Principles

### 1. Foundations first
Auth flow, RBAC, protected routes, layout, API layer, error handling, loading states, empty states, and form validation are foundational. Never bypass them — extend them.

### 2. Role-based access is built-in, not bolted on
Every protected route and sensitive action must check the user's role. The frontend knows:
- who is logged in
- their role
- which routes they can access
- which actions/buttons to show, hide, or disable

Roles (typical):
- **admin** — users, products, full access
- **warehouse** — inventory updates
- **sales/agent** — deliveries, uploads, field tasks
- **manager** — reports and analytics (read-mostly)

Frontend role checks are for UX. The backend remains the source of truth for security.

### 3. Folder structure
```
src/
  api/              # axios instance + endpoint modules
  auth/             # auth store, guards, role helpers
  components/       # reusable UI (Table, FormField, Modal, etc.)
  features/         # one folder per module (products, inventory, ...)
  hooks/            # shared hooks
  layouts/          # AppLayout, AuthLayout, PrintLayout
  lib/              # utils, dayjs config, zod schemas
  pages/            # route components, thin wrappers around features
  routes/           # router config + ProtectedRoute, RoleRoute
```

Feature folders are self-contained: components, hooks, queries, schemas.

## Reusable Patterns (build once, use everywhere)

Before building a one-off, check if a reusable version exists. If you build a new pattern that will repeat, promote it to `components/`.

Required reusables:
- **DataTable** — pagination, search, filters, sorting, date range, sort, row actions, status badges, export/print, empty + loading states
- **PageHeader** — title, breadcrumbs, primary actions
- **FilterBar** — used by reports and tables
- **FormField** — label, input, error, hint (wraps RHF)
- **ConfirmDialog** — for destructive actions
- **FileUpload** — preview, type/size validation, progress, retry, replace
- **StatusBadge**
- **EmptyState**, **LoadingSkeleton**, **ErrorState**

Never build a second table component. Extend `DataTable`.

## Data & API

- All server data goes through TanStack Query. No `useEffect` + `fetch` for data loading.
- Query keys are structured: `['products', { filters }]`, `['inventory', id]`.
- Mutations invalidate the right query keys — be explicit.
- Centralized axios instance attaches the auth token and handles 401 (logout + redirect) and 403 (access denied page).
- Standardize error display: toast for quick feedback, inline for form fields, full-page for major failures.

## Forms

- React Hook Form + Zod for every form.
- Show inline validation, server errors, success feedback, disabled submit while pending.
- Inventory and transaction forms must validate strictly — bad input corrupts business data.

## Inventory Rules

Inventory is stateful business logic, not display data.

- Clearly distinguish stock IN vs stock OUT in UI and code.
- Always show current stock prominently.
- Confirm destructive stock changes with `ConfirmDialog`.
- Prevent double submission (disable button + mutation pending state).
- Always include source/reason for a stock change.
- Handle stale data — refetch after mutations and be ready for backend conflict responses.
- Low stock must be visible: dashboard alerts, badges, filterable in product lists.

## Transaction History

Transaction logs are audit records. Always display:
date/time, user, action type, product/SKU, quantity, reference, remarks, status, source module.

Never allow editing past transactions from the UI unless explicitly designed for it.

## Reports

Reports are filter-first. Build the filter bar before the result view.
- Date range with presets (today, this week, this month)
- Agent, route, product, status filters
- Export/print sits near filters
- Heavy results render only after filters are applied or with sensible defaults

## Printing

Printing is a designed experience, not `window.print()` on the normal screen.
- Use a dedicated `PrintLayout` and printable report routes
- Print-friendly typography and margins
- Hide non-print UI
- Repeat table headers across pages
- Show company header, generation timestamp, and active filters on the printed page

## Agent Tracking & Field Modules

These screens are **mobile-first**. Admin pages remain desktop-first. The app is a hybrid — respect which side of the line each screen is on.

For agent screens:
- Larger tap targets, shorter forms
- Obvious primary actions
- Simplified upload and location capture flows

## File Uploads

Always: preview, type validation, size validation, upload progress, retry, replace, view-later. Never treat uploads as plain inputs.

## GPS & Timestamps

- Request location permission clearly and explain why
- Show capture status (capturing / captured / failed)
- Handle denied permission gracefully — never fail silently
- Display coordinates in a readable form; map view if feasible
- Indicate whether timestamps are client or server generated
- Prefer server timestamps for anything audit-related

## Date & Time Consistency

One project-wide convention, configured in `lib/dayjs.ts`:
- Display format: decide once, use everywhere
- Timezone: handle explicitly
- Use relative times only for recent activity; exact timestamps for audit data

## Dashboard

Role-aware. Do not render the same dashboard for everyone. Each role gets the widgets relevant to their job (alerts for warehouse, KPIs for managers, tasks for agents, system health for admins).

## Analytics

Clarity over density. Order: KPIs → trends → drill-down. Avoid dumping every metric on one screen.

## Performance

- Server-side pagination for large lists
- Debounce search inputs
- Lazy-load heavy routes
- Trust TanStack Query's cache — don't refetch in loops
- Never render thousands of rows at once

## Security (Frontend Side)

- Hide restricted UI from wrong roles
- Clear auth state fully on logout
- Redirect on expired tokens
- Don't store sensitive data in localStorage beyond what's needed
- Assume the backend validates everything — frontend checks are UX, not security

## Build Order (when in doubt, follow this)

1. Auth + roles
2. Layout + routing + RBAC guards
3. User management
4. Products & SKUs
5. Inventory IN/OUT
6. Transaction history
7. Reports
8. Agent tracking + uploads
9. Analytics & recommendations
10. Print optimization

Later modules depend on earlier ones — don't skip ahead.

## Working Style for Claude

- When asked to build a feature, check whether reusable components exist before creating new ones.
- When adding a new pattern that could repeat, suggest promoting it to `components/`.
- Always wire loading, error, and empty states — a screen without all three is incomplete.
- For destructive actions, always include a `ConfirmDialog`.
- For new routes, always add the appropriate `ProtectedRoute` / `RoleRoute` wrapper.
- When unsure about role permissions for an action, ask before implementing.
- Prefer small PRs per feature folder over large cross-cutting changes.