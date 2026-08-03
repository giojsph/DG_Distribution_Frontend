# DG Distribution — Frontend

Admin dashboard and field-operations UI for the **DG Distribution Management System**. Handles inventory, products, customers, agents, store visits, promo codes, and reporting on top of the DG Distribution API.

Desktop-first for admin work; mobile-friendly for agent / field modules.

---

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | React 19 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 4 (CSS-based `@theme` config) |
| Routing | React Router 7 |
| Server state | TanStack Query 5 |
| HTTP | Axios (with request/response interceptors) |
| Icons | lucide-react |
| Class utility | clsx |

Auth is JWT-based (access token in `localStorage`, refresh token as HTTP-only cookie). See [`src/lib/api.js`](src/lib/api.js) and [`src/services/auth.js`](src/services/auth.js).

---

## Prerequisites

- **Node.js ≥ 20.19** (or 22.12+). Vite 8 requires modern Node. If you use [Volta](https://volta.sh) or [nvm](https://github.com/nvm-sh/nvm), pin the project's Node before running any script.
- **npm** (bundled with Node) — the repo uses `package-lock.json`.
- A running instance of the **DG Distribution backend API** (see the backend repo). Default local URL: `http://localhost:8000`.

Verify your Node version:

```bash
node --version
```

If it's below 20.19, upgrade before continuing — `vite` will crash with `Unexpected token '.'` on older Node.

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a `.env` file at the project root (it is gitignored):

```bash
VITE_API_URL=http://localhost:8000
```

The variable is read in [`src/lib/api.js`](src/lib/api.js). If omitted, the app falls back to `http://localhost:8000`.

Only variables prefixed with `VITE_` are exposed to the client — that's a Vite rule, not ours.

### 3. Backend requirements for auth to work

The frontend uses cookie-based refresh tokens with `withCredentials: true`. For that to work in dev, the backend must:

- Set `Access-Control-Allow-Credentials: true` on every response
- Set `Access-Control-Allow-Origin: http://localhost:5173` (the literal Vite dev origin — never `*` when credentials are on)
- Issue the refresh cookie **without** the `Secure` flag on plain HTTP (`Secure` is only stored over HTTPS)
- Use `SameSite=Lax` in dev (or `SameSite=None; Secure` in production)

If any of the above is off, you'll be logged out every ~15 minutes when the access token expires and the silent refresh fails.

---

## Scripts

```bash
npm run dev       # Start Vite dev server on http://localhost:5173 (HMR enabled)
npm run build     # Type-check + production build → dist/
npm run preview   # Serve the built dist/ locally for a smoke test
npm run lint      # ESLint over src/
```

---

## Project structure

```
src/
├─ App.jsx                 # Router config + route guards
├─ main.jsx                # React entry — mounts App, boots theme, wires QueryClient
├─ index.css               # Tailwind v4 @theme + light/dark CSS variables
│
├─ lib/
│  ├─ api.js               # Axios instance, auth header, silent refresh on 401
│  └─ queryClient.js       # TanStack Query defaults (staleTime, retry policy)
│
├─ services/               # One file per resource — thin HTTP wrappers
│  ├─ auth.js
│  ├─ brand.js
│  ├─ customer.js
│  ├─ inventory.js
│  ├─ model.js
│  ├─ product.js
│  ├─ promo.js
│  ├─ storeVisit.js
│  └─ user.js
│
├─ hooks/                  # TanStack Query wrappers (useX / useCreateX / useUpdateX / useDeleteX)
│  ├─ useAuth.js
│  ├─ useTheme.js
│  └─ …
│
├─ components/             # Reusable UI primitives
│  ├─ Modal.jsx
│  ├─ ConfirmDialog.jsx
│  ├─ Toast.jsx
│  ├─ SearchableSelect.jsx
│  ├─ ThemeToggle.jsx
│  └─ modals/              # Feature-specific create/edit modals
│
├─ layouts/
│  └─ DashboardLayout.jsx  # Sidebar + header + outlet
│
├─ pages/                  # Route components (feature-grouped)
│  ├─ auth/LoginPage.jsx
│  ├─ DashboardPage.jsx
│  ├─ users/…
│  ├─ products/…           # Brands, Models, Products
│  ├─ inventory/…
│  ├─ customers/…
│  ├─ promos/…
│  └─ storeVisitations/…
│
├─ routes/
│  ├─ ProtectedRoute.jsx   # Redirects unauthenticated users to /login
│  └─ GuestRoute.jsx       # Redirects logged-in users away from /login
│
└─ utils/
   └─ decodeToken.js       # JWT payload decoder (no signature verification)
```

---

## Conventions

- **Server state** lives in TanStack Query. Never use `useEffect + fetch` for data loading.
- **Forms**: each modal owns its state; submit returns a `Promise` so the modal can drive its loading and inline error UI.
- **Mutations** invalidate the relevant partial query key (e.g. `queryClient.invalidateQueries({ queryKey: ['products'] })`). For instant UI updates when the server response carries the full row, use `setQueryData` instead — see [`useUpdateBrand.js`](src/hooks/useUpdateBrand.js) for the reference pattern.
- **Response shape tolerance**: readers accept `data` / `result` / `items` / bare arrays so a minor backend rename doesn't silently break a page.
- **Destructive actions** always go through `ConfirmDialog`.
- **Role gating**: feature UI is hidden/disabled based on the user's role. Backend is still the source of truth; frontend checks are UX only.

More detailed conventions live in [`CLAUDE.md`](CLAUDE.md).

---

## Theming

The app supports a global **dark / light toggle** with the gold brand color preserved across both modes.

- Toggle: sun/moon button in the header (added by `<ThemeToggle />`)
- Persistence: `localStorage["theme"]`, applied on `<html class="light">`
- No-flicker boot: inline script in `index.html` sets the class before React mounts
- Under the hood: CSS variable swap in `src/index.css` — the `bg-brand-*` / `text-silver-*` classes the codebase already uses resolve to different colors based on the class on `<html>`. Adding new pages requires no theme-specific code.

---

## Auth model

- **Login** (`POST /api/auth/login`) → response carries an `accessToken` (~15 min) in the JSON body and sets a `refreshToken` HttpOnly cookie (~7 days).
- **Every request** to the API includes `Authorization: Bearer <accessToken>` (attached by the axios request interceptor).
- **On 401** the axios response interceptor:
  1. Calls `POST /api/auth/refresh` once (single-flight; concurrent 401s share the same refresh promise)
  2. Retries the original request with the new access token
  3. Only redirects to `/login` if the refresh itself fails
- The refresh call is sent **without** an `Authorization` header — the cookie is the sole source of auth for that endpoint. `withCredentials: true` on the axios instance ensures cookies flow.

If you see the app logging out every ~15 minutes, the cause is almost always a backend CORS or cookie-attribute issue — see the "Backend requirements" section above.

---

## Common tasks

### Add a new API-backed feature

1. Add a service file under `src/services/`.
2. Add TanStack Query hooks in `src/hooks/` (`useX`, `useCreateX`, etc.).
3. Build the modal in `src/components/modals/` if you need one.
4. Build the page in `src/pages/<feature>/`.
5. Register the route in `src/App.jsx`.
6. Add the sidebar entry in `src/layouts/DashboardLayout.jsx`.

### Change the API base URL

Edit `.env` → `VITE_API_URL=…` and restart `npm run dev` (Vite only re-reads env on start).

### Add a new theme-aware component

Just use the existing `bg-brand-*` / `text-silver-*` / `border-silver-*` classes. They resolve to the right color per theme automatically. Only use `text-white` on top of a colored button background (red, emerald, etc.) — everywhere else use `text-silver-200`.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `vite` errors on `module.enableCompileCache?.()` | Node < 20.19 | Upgrade Node |
| Logged out every 15 minutes | Refresh cookie not being sent | Backend CORS / cookie attributes — see Auth model |
| Blank page after login, no console errors | Wrong `VITE_API_URL` | Check `.env` and browser Network tab |
| Modal opens behind the page | z-index conflict | Modals use `z-50`; check for competing overlays |
| Date picker doesn't open on click | Chrome only opens on the calendar-icon click by default | The app uses `showPicker()` on `onClick` to make the whole field clickable — see `AssignRoutesModal.jsx` |

---

## License

Private / internal — not for public distribution.
