# MindVault Development Guide

## Building

```bash
cargo check -p mv-storage          # check a single crate
cargo check --workspace            # check all crates
cargo test -p mv-engine -- test_name  # run a specific test
cargo build -p mv-cli --release    # build CLI binary
```

## Workspace Layout

- `crates/` — Rust workspace crates (core, storage, index, graph, engine, server, CLI, plugins, MCP).
- `frontend/` — SvelteKit UI (Tauri shell lives here).
- `delivery/` — Project workspace built and embedded by the frontend.
- `web/` — Admin web UI (static, no framework).
- `extensions/` — Web clipper extension.
- `connectors/` — External connectors (MCP, OpenClaw).
- `config/` — Default config and examples.
- `docs/` — Architecture, ADRs, onboarding, security, performance.
- `migrations/` — SQLite schema migrations.

## Cargo Features (Common)

Defaults are set per package:

| Package | Default features | Other relevant features |
| --- | --- | --- |
| `mv-storage` | `local-embeddings` | |
| `mv-engine` | `local-embeddings` | `image-embeddings`, `local-llm`, `wip` |
| `mv-server` | `local-embeddings`, `image-embeddings` | `local-llm`, `wip` |
| `mv-cli` | `server` | `local-embeddings` |
| `mv-mcp` | None | `local-embeddings` |
| `mv-plugin` | None | `wasm-runtime` |

The default CLI's `server` feature pulls in `mv-server` with its defaults, so a default CLI server build includes FastEmbed.

## Configuration & Environment

Baseline config: `config/default.toml`.  
Most keys map to `MINDVAULT_*` environment variables.

Examples (see comments in `config/default.toml`):
- Auth: `MINDVAULT_AUTH_TOKEN`, `MINDVAULT_AUTH_ROLE`, `MINDVAULT_JWT_SECRET`
- Rate limits: `MINDVAULT_RATE_LIMIT_REQUESTS`, `MINDVAULT_RATE_LIMIT_WINDOW_SECS`
- Google Calendar: `MINDVAULT_GOOGLE_CALENDAR_*`
- Encryption: `MINDVAULT_ENCRYPTION_*`
- AI auto‑tagging: `MINDVAULT_AI_AUTO_TAGGING_*`
- Daily notes: `MINDVAULT_DAILY_NOTES_*`
- Recurrence: `MINDVAULT_RECURRENCE_*`
- AI sidecar (CLI override): `MINDVAULT_AI_SIDECAR_*`  
  (`crates/mv-cli/src/commands/mod.rs`)

## Testing Guidance

```bash
# run a single test
cargo test -p mv-server -- public_share_lifecycle
```

Integration tests may require `-- --test-threads=1` for determinism.

## Swagger UI Build Note

`utoipa-swagger-ui` downloads a release from GitHub during build. Offline builds
need `SWAGGER_UI_DOWNLOAD_URL` set to a local file or require network access.

## Known Build Constraints

- On low-RAM machines, avoid concurrent `cargo` builds (OOM risk on 16GB systems).
- `aws-lc-sys` can take several minutes to compile from scratch (native C build).
- Swagger UI assets may download during build; offline environments must set `SWAGGER_UI_DOWNLOAD_URL`.
- LanceDB is pinned to the compatible Arrow line in the current lockfile; avoid ad-hoc Arrow upgrades.

## Ports

- REST: 9470
- gRPC: 50051
- UDS: ~/.mindvault/mindvault.sock
