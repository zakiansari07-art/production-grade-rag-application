# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Build stage
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build

WORKDIR /app

# Install dependencies first so Docker can cache this layer.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Vite inlines VITE_* values at build time. These are public, never secrets.
ARG VITE_API_BASE_URL
ARG VITE_AUTH_ENDPOINT=/auth
ARG VITE_QUERY_ENDPOINT=/query
ARG VITE_UPLOAD_ENDPOINT=/upload
ARG VITE_DOCUMENT_STATUS_URL
ARG VITE_COGNITO_USER_POOL_ID
ARG VITE_COGNITO_CLIENT_ID
ARG VITE_DEFAULT_MODEL=gemini-2.0-flash
ARG VITE_ENABLE_EVALUATION_DEFAULT=true
ARG VITE_MAX_UPLOAD_MB=5

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_AUTH_ENDPOINT=$VITE_AUTH_ENDPOINT \
    VITE_QUERY_ENDPOINT=$VITE_QUERY_ENDPOINT \
    VITE_UPLOAD_ENDPOINT=$VITE_UPLOAD_ENDPOINT \
    VITE_DOCUMENT_STATUS_URL=$VITE_DOCUMENT_STATUS_URL \
    VITE_COGNITO_USER_POOL_ID=$VITE_COGNITO_USER_POOL_ID \
    VITE_COGNITO_CLIENT_ID=$VITE_COGNITO_CLIENT_ID \
    VITE_DEFAULT_MODEL=$VITE_DEFAULT_MODEL \
    VITE_ENABLE_EVALUATION_DEFAULT=$VITE_ENABLE_EVALUATION_DEFAULT \
    VITE_MAX_UPLOAD_MB=$VITE_MAX_UPLOAD_MB

# Runs `tsc --noEmit` before `vite build`, so type errors fail the image build.
RUN npm run build

# ---------------------------------------------------------------------------
# Runtime stage
# ---------------------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime

RUN rm /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/app.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O - http://127.0.0.1/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
