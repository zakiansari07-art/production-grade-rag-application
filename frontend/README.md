# RAG Workspace — Frontend

A minimal, production-ready React frontend for the RAG App on AWS. It replaces
the Streamlit demo UI with a static single-page app that talks directly to the
existing API Gateway endpoints.

- **Stack:** Vite, React 19, TypeScript (strict), Tailwind CSS 4, `react-markdown` + `remark-gfm`
- **Auth:** Amazon Cognito through the existing Auth Handler Lambda (`/auth`)
- **No UI framework:** small accessible primitives, no component library
- **No server:** the build output is static files served by Nginx

---

## Features

- Email/password sign-in, sign-up, email verification, and password reset
  through the Auth Handler operations (`login`, `register`, `verify`,
  `forgot_password`, `confirm_forgot_password`, `refresh_token`).
- Bearer ID token attached to `/query` and `/upload`; proactive refresh shortly
  before expiry, plus one automatic retry on `401`.
- RAG chat with Markdown answers, `Searching knowledge base...` progress state,
  starter prompts, per-answer source citations, retrieval details, optional
  evaluation scores, and a web-search fallback indicator.
- Upload panel for **PDF, TXT, CSV, MD, JSON** with drag-and-drop, client-side
  validation, and honest upload/processing states.
- Typed parsers for every backend response. Malformed payloads, Prompt Guard
  style rejections, API Gateway errors, timeouts, and offline failures render
  friendly messages instead of raw errors.
- Accessible keyboard flow, visible focus states, reduced-motion support, and a
  strict Content Security Policy in the Nginx config.

---

## Quick start

Requirements: Node.js **20.19+** (tested with Node 26) and npm 10+.

```bash
cd frontend
npm install
cp .env.example .env.local
# edit .env.local, at minimum set VITE_API_BASE_URL
npm run dev
```

Open <http://localhost:5173>.

Get the API URL from Terraform (the stage invoke URL, no trailing slash):

```bash
terraform -chdir=../environments/dev output -raw api_endpoint
```

```dotenv
VITE_API_BASE_URL=https://abc123.execute-api.us-east-1.amazonaws.com/dev
```

If `VITE_API_BASE_URL` is missing or invalid, the app shows a configuration
screen instead of a broken UI.

### Scripts

| Command             | Purpose                                              |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Vite dev server on port 5173                         |
| `npm run typecheck` | `tsc --noEmit` with strict settings                  |
| `npm run build`     | Type-check, then build static assets into `dist/`    |
| `npm run preview`   | Serve the production build locally on port 4173      |

---

## Environment variables

All variables are **public** and are compiled into the bundle. Never place
secrets in `VITE_*` values.

| Variable                        | Required | Default             | Description                                                                 |
| ------------------------------- | -------- | ------------------- | --------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`             | yes      | —                   | API Gateway **stage** invoke URL, e.g. `https://id.execute-api.us-east-1.amazonaws.com/dev`. No trailing slash. |
| `VITE_AUTH_ENDPOINT`            | no       | `/auth`             | Auth Handler route                                                          |
| `VITE_QUERY_ENDPOINT`           | no       | `/query`            | Query Processor route                                                       |
| `VITE_UPLOAD_ENDPOINT`          | no       | `/upload`           | Upload Handler route                                                        |
| `VITE_DOCUMENT_STATUS_URL`      | no       | —                   | Optional status route template, e.g. `/documents/{documentId}`              |
| `VITE_COGNITO_USER_POOL_ID`     | no       | —                   | If set, decoded ID-token `iss` is checked against this pool                 |
| `VITE_COGNITO_CLIENT_ID`        | no       | —                   | If set, decoded ID-token `aud` is checked against this app client           |
| `VITE_DEFAULT_MODEL`            | no       | `gemini-2.0-flash`  | Initial chat model                                                          |
| `VITE_ENABLE_EVALUATION_DEFAULT`| no       | `true`              | Enable evaluation by default                                                |
| `VITE_MAX_UPLOAD_MB`            | no       | `5`                 | Client-side raw file limit (clamped to 1–7 MB)                              |

> **Upload size:** API Gateway caps REST payloads at 10 MB. Base64 encoding adds
> about 33% overhead, so the default 5 MB is safe. Raising it above 7 MB is
> intentionally blocked.

### Optional document status endpoint

The current backend does **not** expose a document list or status route. The
Document Processor updates DynamoDB asynchronously after the S3 event, and there
is no API Gateway route to read it.

- Without `VITE_DOCUMENT_STATUS_URL`, the UI shows **Uploading → Processing**
  and clearly states that indexing happens in the background. It never claims a
  document is indexed without evidence.
- If you add a `GET` route (for example `/documents/{documentId}`) that returns:

  ```json
  {
    "document_id": "…",
    "file_name": "policy.pdf",
    "status": "processing",
    "num_chunks": null,
    "error": null
  }
  ```

  then set the template and the UI polls it every 5 seconds while the page is
  visible.

The documents list is stored in `localStorage` per Cognito user. It is an
upload history for this browser, **not** a server-side inventory.

---

## Project structure

```
frontend/
├── src/
│   ├── api/            # fetch wrapper, auth/query/upload clients, response parsers
│   ├── auth/           # session manager + React auth provider
│   ├── components/
│   │   ├── auth/       # sign in, sign up, verify, reset
│   │   ├── chat/       # chat view, composer, Markdown, sources, settings
│   │   ├── documents/  # upload panel and document status rows
│   │   ├── layout/     # shell, header, loading/config/error screens
│   │   └── ui/         # buttons, fields, alerts, disclosure, icons, …
│   ├── hooks/          # chat and document state machines
│   ├── lib/            # config helpers, errors, JWT, formatting, storage
│   └── types/          # backend request/response and auth types
├── Dockerfile          # Node build → Nginx static runtime
├── nginx.conf          # SPA fallback, caching, security headers
└── .env.example
```

---

## Backend contract

### Auth — `POST /auth`

Requests use an `operation` discriminator. Responses used by this app:

- `login` → `{ access_token, id_token, refresh_token, expires_in, token_type }`
- `refresh_token` → `{ access_token, id_token, expires_in, token_type }`
  (no new refresh token; the existing one is retained)
- `register`, `verify`, `forgot_password`, `confirm_forgot_password` →
  `{ message, … }`

The user ID sent to `/query` and `/upload` is the Cognito ID-token `sub` claim.

### Query — `POST /query` (Bearer ID token)

```json
{
  "query": "…",
  "user_id": "<sub>",
  "enable_evaluation": true,
  "model_name": "gemini-2.0-flash",
  "web_search_with_mcp": false,
  "mcp_server_url": null
}
```

The UI reads `response`, `traditional_rag.results[]`, `traditional_rag.assessment`,
`mcp_web_search`, `evaluation`, and `metadata` defensively.

### Upload — `POST /upload` (Bearer ID token)

```json
{
  "file_name": "policy.pdf",
  "mime_type": "application/pdf",
  "user_id": "<sub>",
  "file_content": "<base64 without a data: prefix>"
}
```

Expected response: `{ message, document_id, file_name }`.

---

## CORS

API Gateway must allow the browser origins that serve this app.

Recommended origins:

- `http://localhost:5173` — Vite dev server
- `http://localhost:4173` — `npm run preview`
- `https://your-production-domain.example` — deployed site

The current Terraform returns `Access-Control-Allow-Origin: *` for the configured
routes and allows `Content-Type` and `Authorization` headers. That works for
bearer-token requests, but lock it down to your real origins before production.

**Important:** API Gateway-generated `401`/`5XX` responses (for example from the
Cognito authorizer) do not always include CORS headers. When that happens the
browser reports a network error even though the API returned `401`. Add Gateway
Responses so auth failures stay readable:

```hcl
resource "aws_api_gateway_gateway_response" "cors_4xx" {
  rest_api_id   = aws_api_gateway_rest_api.main.id
  response_type = "DEFAULT_4XX"

  response_parameters = {
    "gatewayresponse.header.Access-Control-Allow-Origin"  = "'https://your-production-domain.example'"
    "gatewayresponse.header.Access-Control-Allow-Headers" = "'Content-Type,Authorization'"
  }
}
```

Repeat for `DEFAULT_5XX`. The client already refreshes tokens proactively and
retries once after a `401`, which removes most of these cases.

---

## Docker

The image builds the app, type-checks it, and serves `dist/` with Nginx. Because
Vite inlines `VITE_*` values at build time, pass configuration as build args:

```bash
docker build \
  --build-arg VITE_API_BASE_URL="$(terraform -chdir=../environments/dev output -raw api_endpoint)" \
  -t rag-frontend .

docker run --rm -p 8080:80 rag-frontend
```

Open <http://localhost:8080>. Health check: `GET /healthz`.

The Nginx config includes:

- SPA fallback to `index.html`
- immutable caching for hashed `/assets/`, no-cache for `index.html`
- CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`
- gzip for text, JS, JSON, and SVG

`connect-src` currently allows any HTTPS host so the same image works across
accounts. Tighten it to your API Gateway origin for a locked-down deployment.
Add HSTS at the TLS terminator (CloudFront, ALB, or your ingress), not here.

### Deploying the static build

The output in `dist/` can be hosted anywhere:

- **S3 + CloudFront** — configure 403/404 custom error responses to return
  `/index.html` with HTTP 200 so client-side routes work.
- **ECS / App Runner / EC2** — run the Docker image behind HTTPS.
- **Any static host** — serve `dist/` and fall back to `index.html`.

---

## Security notes

- Tokens are stored in `localStorage` under `rag.session.v1` so a refresh
  survives reloads and tabs stay in sync. This mirrors the session behaviour of
  the previous UI and makes the app XSS-sensitive; the CSP and lack of
  `dangerouslySetInnerHTML` reduce that surface. A production hardening step is
  to move tokens to HttpOnly cookies via a small BFF.
- ID tokens are decoded for `sub`, `email`, `exp`, `aud`, and `iss` but are
  **not** cryptographically verified in the browser. The API Gateway Cognito
  authorizer performs the real verification; optional Cognito env vars enable an
  additional issuer/audience sanity check.
- Sign-out clears local state only. There is no revoke endpoint in the Auth
  Handler, so the refresh token remains valid until it expires or is revoked in
  Cognito.
- No document content is stored in the browser; only file metadata and upload
  history.

---

## Limitations

- No backend document inventory or status route (see above).
- No Prompt Guard is implemented in the backend. The UI recognises common
  `400/403/422` safety-filter codes and messages, but cannot guarantee detection
  of every future rejection format.
- API Gateway's integration timeout is typically 30 seconds. Very slow queries
  may return `504`; the client renders a retryable timeout message.
- Supported upload types are limited to what the Document Processor handles:
  PDF, TXT, CSV, MD, JSON.

---

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Configuration screen | `VITE_API_BASE_URL` missing, relative, or malformed. Restart Vite after editing `.env.local`. |
| Browser shows a network error on sign-in/query | CORS or an API Gateway authorizer response without CORS headers. Check the browser console and Gateway Responses. |
| `MCP server URL` warning | Web search is enabled but the MCP server URL is empty or not `http(s)`. |
| Upload fails with a size message | File exceeds `VITE_MAX_UPLOAD_MB` or the API Gateway 10 MB payload limit. |
| `401` after being idle | Refresh failed or the refresh token expired. Sign in again. |
| Status stuck at Processing | Expected when `VITE_DOCUMENT_STATUS_URL` is unset; check the Document Processor logs and DynamoDB. |
