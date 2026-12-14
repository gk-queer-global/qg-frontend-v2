# qg-frontend-v2

This is the intended Queer Global web app. There is no public website yet.

- **Docs:** [qg-docs](https://github.com/gk-queer-global/qg-docs)

## Run locally

```bash
npm install
npm start
```

Create React App with React 17 and `react-scripts` 5. Use Node 20 or newer (`engines` in package.json; CI runs on Node 20 and 22).

`package.json` pins `react-refresh` to `0.11.0` under `overrides`. Without it, Storybook's refresh plugin hoists a newer copy, and `npm start` fails with "Module not found ... falls outside of the project src/ directory". `npm run test:gate` checks that only one copy is installed. Remove the override only together with the move off Create React App.

## Status

| Route | State |
| --- | --- |
| `/` Home | Has UI |
| `/about` | Has copy; image placeholders remain |
| `/donate`, `/blog`, `/profile`, `/search`, `/add-resource`, `/logout` | Heading stubs |
| `/resources`, `/get-involved`, `/contact-us`, and other nav/footer hrefs | Linked, no route |

There is no backend. The mobile nav `GET /user` call does not hit a real API.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `REACT_APP_SENTRY_DSN` | No | When set, enables Sentry error reporting in the browser bundle. When unset, Sentry stays disabled and makes no network requests. Do not commit a DSN or other secrets to the repository. |

If your deployment uses a Content-Security-Policy, allow Sentry ingest endpoints in `connect-src` when this variable is set (for example `https://*.ingest.sentry.io`).
