# Repo Guardian — Frontend

This is a Vite + React + Tailwind frontend that talks to the FastAPI backend.

## Configure backend URL
Create `.env` (for local dev) or pass as Docker env var:
```
VITE_BACKEND_URL=http://localhost:8000
```

Defaults to `http://localhost:8000` if not set.

## Run locally
```bash
npm ci
npm run dev
```

## Docker (dev)
```bash
docker build -t repo-guardian-frontend:dev --build-arg MODE=dev .
docker run --rm -e MODE=dev -e VITE_BACKEND_URL=http://host.docker.internal:8000 -p 5173:5173 repo-guardian-frontend:dev
```

## Docker (preview / production-like)
```bash
docker build -t repo-guardian-frontend:preview .
docker run --rm -e MODE=preview -e VITE_BACKEND_URL=http://host.docker.internal:8000 -p 5173:5173 repo-guardian-frontend:preview
```
