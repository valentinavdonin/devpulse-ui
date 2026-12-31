# devpulse-ui

Developer task and release board built with **React 18**, **TypeScript**, and **Vite**.
Runs standalone in **Local Demo** mode (`localStorage`) or connects directly to [`taskboard-api`](https://github.com/valentinavdonin/taskboard-api) when `VITE_API_URL` is set.

[![CI](https://github.com/valentinavdonin/devpulse-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/valentinavdonin/devpulse-ui/actions/workflows/ci.yml)

## Features

- Three-column workflow board (`Todo` / `In Progress` / `Done`) with one-click transitions and delete.
- Live filtering by search text, project, and priority (`low` / `medium` / `high`).
- Summary metrics strip (total, in progress, done, completion %).
- Bilingual interface (`EN / RU`) and dark/light themes persisted in `localStorage`.
- Automatic fallback to `localStorage` if the remote API is not configured or unreachable.

## Run Locally

```bash
npm install
npm run dev
```

To connect to `taskboard-api` running locally on port `8000`:

```bash
cp .env.example .env
npm run dev
```

## Test & Build

```bash
npm test
npm run build
```

## License

MIT — see [LICENSE](LICENSE).
