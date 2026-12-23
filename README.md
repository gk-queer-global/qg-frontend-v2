# qg-frontend-v2

This is the intended Queer Global web app. There is no public website yet.

- **Docs:** [qg-docs](https://github.com/gk-queer-global/qg-docs)

## Run locally

```bash
npm install
npm start
```

Create React App with React 17 and `react-scripts` 5. Use Node 20 or newer (`engines` in package.json; CI runs on Node 20 and 22).

## Status

| Route | State |
| --- | --- |
| `/` Home | Has UI |
| `/about` | Has copy; image placeholders remain |
| `/resources` | Resource directory: approved resources, word search, kind filter |
| `/resources/new` | Submit a resource (checked against the hub's schema before sending) |
| `/resources/:id` | One resource (moderators also see pending and rejected ones) |
| `/admin/resources` | Moderation queue: sign in with the admin token, approve or reject |
| `/donate`, `/blog`, `/profile`, `/search`, `/add-resource`, `/logout` | Heading stubs |
| `/get-involved`, `/contact-us`, and other nav/footer hrefs | Linked, no route |

The resource screens call the hub's Resource API ([contract](https://github.com/grand-kru-technologies/hub-framework/blob/claude/project-thread-varrr5/conformance/README.md)). To run them locally, start a hub (for the Go one: `ADMIN_TOKEN=change-me go run ./apps/queerglobal` in hub-framework) and then `npm start`. The admin token is kept only in the browser tab's `sessionStorage` and is cleared on sign-out or when the tab closes. Code lives in `src/features/resources/`. The mobile nav `GET /user` call does not hit a real API.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `REACT_APP_HUB_URL` | No | Base URL of the hub serving `/api/resource`. Defaults to `http://localhost:8080`. Inlined at build time. The hub must allow this site's origin (`CORS_ALLOWED_ORIGINS` on the Go hub). |
| `REACT_APP_SENTRY_DSN` | No | When set, enables Sentry error reporting in the browser bundle. When unset, Sentry stays disabled and makes no network requests. Do not commit a DSN or other secrets to the repository. |

If your deployment uses a Content-Security-Policy, allow Sentry ingest endpoints in `connect-src` when this variable is set (for example `https://*.ingest.sentry.io`).
