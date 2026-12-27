# short.link - Client

A minimal, fast short.link frontend built with React + Vite.

## Tech Stack

| Tool                                             | Purpose                                |
| ------------------------------------------------ | -------------------------------------- |
| [React 19](https://react.dev)                    | UI framework                           |
| [Vite 8](https://vite.dev)                       | Dev server & bundler (OXC transformer) |
| [React Router v8](https://reactrouter.com)       | Client-side routing                    |
| [TanStack Query v5](https://tanstack.com/query)  | Server state, data fetching & caching  |
| [Redux Toolkit](https://redux-toolkit.js.org)    | Client state (auth token, user info)   |
| [Axios](https://axios-http.com)                  | HTTP client with auth interceptor      |
| [Tailwind CSS v4](https://tailwindcss.com)       | Utility-first styling                  |
| [Geist](https://fonts.google.com/specimen/Geist) | Self-hosted with Geist Mono and Inter Tight |

---

## Getting Started

```bash
# Install dependencies
pnpm install

# Start the dev server
pnpm dev
```

The app runs at `http://localhost:5173` by default.

### Environment Variables

Create a `.env` file in the `client/` root:

```env
VITE_API_BASE_URL=YOUR_API_URL
VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_OAUTH_CLIENT_ID
```

`VITE_GOOGLE_CLIENT_ID` is optional — the Google sign-in button is only usable when it is set.

---

## Project Structure

- `src/pages/` contains the marketing, account and workspace pages.
- `src/router/` defines public and protected routes.
- `src/components/` groups the landing page, app shell, analytics and shared UI components.
- `src/hooks/` provides useAliasAvailability, useAnalyticsFilters and useDragToDismiss.
- `src/features/`, `src/store/` and `src/api/` handle state and requests.
- `src/styles/` contains design tokens, layout rules and page styles.

## Design System

Use the navy and teal palette in `src/styles/tokens.css`. Inter Tight is used for display text, Geist for body text and Geist Mono for code. The shared logo lives in `src/components/ui/Logo.jsx`.

Shared controls in `src/components/ui/` include Button, Sheet, ModalSheet, Skeleton, Spinner, StatePanel and Toast. See each component for its supported props.

## Toast Notifications

The toast system is globally available. No prop drilling — just call the hook.

### Setup (already done in `main.jsx`)

`<ToastProvider>` wraps the entire app and renders the toast stack in the bottom-right corner. No additional setup is needed.

### Usage

```jsx
import { useToast } from "../features/toast/useToast.jsx";

const MyComponent = () => {
  const toast = useToast();

  return (
    <button
      onClick={() => toast.success("Saved!", "Your changes have been applied.")}
    >
      Save
    </button>
  );
};
```

### Methods

```js
toast.success("Title", "Optional message body.");
toast.error("Title", "Optional message body.");
toast.warning("Title", "Optional message body.");
toast.info("Title", "Optional message body.");

// Full control (custom duration in ms, default is 4000)
toast({
  variant: "success",
  title: "Done!",
  message: "All good.",
  duration: 6000,
});

// Title only, no message
toast.error("Something went wrong.");
```

### Variant Reference

| Method            | Accent  | Use for                                    |
| ----------------- | ------- | ------------------------------------------ |
| `toast.success()` | Emerald | Completed actions (saved, copied, created) |
| `toast.error()`   | Red     | Failed operations, API errors              |
| `toast.warning()` | Amber   | Caution, destructive confirmations         |
| `toast.info()`    | Blue    | Neutral information, tips                  |

Toasts **auto-dismiss** after 4 seconds (the progress bar shows time remaining) and can be dismissed early with the ✕ button. Multiple toasts stack vertically.

---

## State Management

### Server State — TanStack Query

Used for all API data (links list, analytics, refresh token). Queries are cached and re-fetched automatically.

```js
const { data } = useQuery({ queryKey: ["LINKS_INFO"], queryFn: getAllLinks });
const mutation = useMutation({ mutationFn: createLink });
```

### Client State — Redux Toolkit

Used only for in-memory session data that doesn't need to be fetched.

| Slice   | State                         | Hooks                                |
| ------- | ----------------------------- | ------------------------------------ |
| `auth`  | `accessToken`                 | `useAuthToken()`, `useAuthActions()` |
| `user`  | `name`, `email`, `created_at` | `useUserInfo()`, `useUserActions()`  |
| `theme` | light / dark / system         | `ThemeProvider`, app routes only     |

> **Note:** The access token is stored in memory (Redux), not `localStorage`, for security. A silent refresh runs on every page load via `Layout.jsx`.

### HTTP Client — Axios

The configured instance at `src/api/axios.js` automatically attaches the `Authorization: Bearer <token>` header to every request by reading directly from the Redux store.

---

## Routing

Route definitions live in `src/router/router.jsx`; page components are lazily loaded through `lazyPages.js`.

| Path               | Component        | Auth required |
| ------------------ | ---------------- | ------------- |
| `/`                | `Home`           | No            |
| `/dashboard`       | `Dashboard`      | Yes           |
| `/links`           | `Links`          | Yes           |
| `/analytics`       | `Analytics`      | Yes           |
| `/settings`        | `Settings`       | Yes           |
| `/login`           | `Login`          | Guest only    |
| `/signup`          | `Signup`         | Guest only    |
| `/verify`          | `Verify`         | Guest only    |
| `/forgot-password` | `ForgotPassword` | No            |
| `*`                | `NotFound`       | —             |

`ErrorPage` is not a route — it is the router's `errorElement`.

---

## Scripts

```bash
pnpm dev        # Start dev server with HMR
pnpm build      # Build for production
pnpm preview    # Preview production build locally
pnpm lint       # Run ESLint
```
