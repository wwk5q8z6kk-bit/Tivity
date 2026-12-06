# MindVault Onboarding Guide

## 1) Build and start the server

```bash
cargo build --locked -p mv-cli
cargo run --locked -p mv-cli -- server start --foreground --config config/default.toml
```

REST defaults to `http://127.0.0.1:9470`. For the browser app or desktop
shell, see the [frontend setup](../README.md#run-the-combined-web-app).
The Tauri shell does not start the vault server.

Run the following commands from the repository root. If you have not
installed `mv` on your PATH, use `./target/debug/mv`.

## 2) Create your owner profile

Use the UI at `/settings/profile` or set config/env:

```toml
[profile]
display_name = "MindVault Owner"
primary_email = "me@example.com"
timezone = "UTC"
signature = "— Sent from MindVault"
```

## 3) Choose embeddings (default: local)

Local embeddings are the default provider:

```toml
[embedding]
provider = "local_fastembed"
model = "bge-small-en-v1.5"
```

The default CLI server build includes FastEmbed via `mv-server`'s default
features. If the local provider cannot initialize, the engine falls back to
no-op embeddings. Check the embedding diagnostics in step 11 to see the
active provider.

## 4) Optional: enable encryption at rest

```toml
[encryption]
enabled = true
```

Initialize and unseal the vault:

```bash
mv keychain init
mv keychain unseal
```

## 5) Optional: enable admin auth (recommended)

Set a shared admin token (or JWT) to lock down the API before issuing delegated credentials:

```bash
export MINDVAULT_AUTH_TOKEN="replace-with-a-long-random-token"
export MINDVAULT_AUTH_ROLE="admin"
```

Restart the server from the shell where you set the variables. With auth
enabled, send `Authorization: Bearer $MINDVAULT_AUTH_TOKEN` for authenticated
API requests in the examples below.

## 6) Issue access keys or OAuth clients

Use the UI at `/settings/profiles` to create scoped access keys or register
OAuth clients. The CLI's `mv profile create personal-agent` creates a consumer
profile, not an access key or OAuth client.

## 7) Optional: create a public share link

Create a read-only share URL for a node:

```bash
curl -X POST http://127.0.0.1:9470/api/v1/shares \
  -H "Authorization: Bearer $MINDVAULT_AUTH_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"node_id":"<UUID>"}'
```

The token is shown once; revoke and recreate to rotate.
Open the returned URL in a browser to view the read‑only page, or request JSON with `Accept: application/json`.

## 8) Enable adapters (email, Slack, Discord)

Email example:

```toml
[email]
enabled = true
imap_host = "imap.example.com"
smtp_host = "smtp.example.com"
```

Secrets:

```bash
mv secret set MINDVAULT_EMAIL_IMAP_PASSWORD
mv secret set MINDVAULT_EMAIL_SMTP_PASSWORD
```

## 9) Optional: Google Calendar sync

Configure OAuth credentials and calendar settings:

```toml
[google_calendar]
enabled = true
namespace = "calendar"
calendar_id = "primary"
import_events = true
export_events = false
```

Environment variables:

```bash
export MINDVAULT_GOOGLE_CALENDAR_CLIENT_ID="..."
export MINDVAULT_GOOGLE_CALENDAR_CLIENT_SECRET="..."
export MINDVAULT_GOOGLE_CALENDAR_REFRESH_TOKEN="..."
```

Run a manual sync and check status:

```bash
curl -X POST http://127.0.0.1:9470/api/v1/calendar/google/sync
curl http://127.0.0.1:9470/api/v1/calendar/google/status
```

## 10) Optional: AI sidecar proxy

Enable the AI sidecar proxy if you run a local OpenAI‑compatible service:

```toml
[ai_sidecar]
enabled = true
base_url = "http://127.0.0.1:8100"
timeout_secs = 30
```

Then check:

```bash
curl http://127.0.0.1:9470/api/v1/ai/health
```

## 11) Verify health + diagnostics

```bash
curl http://127.0.0.1:9470/api/v1/health
curl http://127.0.0.1:9470/api/v1/diagnostics/embedding
curl http://127.0.0.1:9470/api/v1/diagnostics/health
```

## 12) Explore API docs + metrics

Swagger UI and OpenAPI JSON are served by the API:

```bash
open http://127.0.0.1:9470/api/docs
curl http://127.0.0.1:9470/api/openapi.json
```

Prometheus-style metrics:

```bash
curl http://127.0.0.1:9470/metrics
curl http://127.0.0.1:9470/api/v1/metrics/summary
```

## 13) Optional: Meeting notes AI + comments

Meeting-style transforms:

```bash
curl -X POST http://127.0.0.1:9470/api/v1/assist/transform \
  -H "Content-Type: application/json" \
  -d '{"mode":"meeting","text":"Discussed launch risks. Decided to delay by 1 week. Next: update timeline?"}'
```

Node comments:

```bash
curl -X POST http://127.0.0.1:9470/api/v1/nodes/{node_id}/comments \
  -H "Content-Type: application/json" \
  -d '{"body":"Capture the decision rationale."}'
```
