# Performance Guide

## SQLite Tuning

### Connection Pooling
`SqliteNodeStore` opens four connections for the normal writable store and
selects them round-robin. Each connection has its own mutex. Pool size is not
a config setting.

### WAL Mode
SQLite runs in WAL (Write-Ahead Logging) mode by default:
- Allows concurrent readers alongside a single writer
- `PRAGMA busy_timeout=5000` prevents immediate lock failures

### Tips
- Keep the database on an SSD for best performance
- The `PRAGMA journal_mode=WAL` is set automatically on open
- For bulk imports, consider batching inserts in transactions

## LanceDB Vector Search

### Table Caching
The vector store caches the LanceDB table handle via `OnceCell` to avoid re-opening on every query.

### Indexing
The `mv db rebuild-vectors` command calls this helper after rebuilding the vector table:
```rust
vector_store.ensure_index().await?;
```

The helper asks LanceDB to create an index when there are at least 256 rows.
Normal upserts do not create the index when the table crosses that threshold.

### Batch Operations
Use `upsert_batch()` for bulk embedding updates (e.g., during import or re-indexing).

## Embedding Provider Selection

Local FastEmbed runs inference on-device. The OpenAI provider sends inputs to a
remote service. No-op mode skips embeddings. Compare latency and retrieval
quality on your own hardware, model, and corpus.

## Frontend Performance

### Virtualized Lists
The task list, advanced Notes workspace, and inbox use
`@tanstack/svelte-virtual` to render a window of rows rather than the full list.

### Dexie Offline Cache
IndexedDB via Dexie provides instant UI rendering from cache while API calls sync in the background:
- Tasks and notes are cached locally
- Optimistic updates show changes immediately
- Sync queue retries failed operations

## Watcher Agent

The watcher runs periodic cycles to detect intents and generate insights:

```toml
[watcher]
enabled = true
interval_secs = 300     # 5 minutes
lookback_hours = 24
max_nodes_per_cycle = 50
expiry_days = 7          # auto-expire stale proposals
```

Increase `interval_secs` if the watcher is consuming too many resources. Decrease `max_nodes_per_cycle` for faster cycles.

## Benchmarking

Run the benchmark suite:
```bash
cargo bench -p mv-storage   # SQLite + vector benchmarks
cargo bench -p mv-engine    # Engine pipeline benchmarks
```

For large-vault coverage, set one of:
```bash
MINDVAULT_BENCH_LARGE=1 cargo bench -p mv-storage
MINDVAULT_BENCH_SIZES=10000,100000,1000000 cargo bench -p mv-engine
```

Results are output as HTML reports in `target/criterion/`.
