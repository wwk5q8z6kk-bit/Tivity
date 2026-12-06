# MindVault Architecture Overview

> This diagram describes the current local runtime. The target product
> architecture is governed by the [Interoperability Constitution](../../INTEROPERABILITY_CONSTITUTION.md) and [ADR 011](../adr/011-sovereign-interoperability-fabric.md):
> a logically central, physically decentralized network of Context Nodes.

## High-Level Components

```mermaid
graph TD
  subgraph UI["Frontend Layer"]
    UIWeb[SvelteKit Command Center]
    Delivery[Embedded Delivery UI]
    DeliveryLocal[(Delivery browser local storage)]
    UITauri[Tauri Desktop Shell]
  end

  subgraph API["Server Layer"]
    REST[REST API]
    GRPC[gRPC API]
    WS[WebSocket Streams]
    UDS[Unix Socket HTTP]
  end

  subgraph ENG["Engine Layer"]
    ENGCore[MindVault Engine]
    Relay[Relay + Adapters]
    Auto[Autonomy + Reflection]
    Sync[Sync + Conflicts]
  end

  subgraph STORE["Storage Layer"]
    Workspace[(Mounted Markdown Workspaces)]
    SQLite[(SQLite Records and Receipts)]
    Lance[(LanceDB Vectors)]
    Tantivy[(Tantivy Index)]
    Graph[(Graph Store)]
    Files[(File Storage)]
    Keychain[(Keychain)]
  end

  subgraph INT["Integration Layer"]
    MCP[MCP Server]
    Plugins[Plugin Registry]
    Clipper[Web Clipper Extension]
  end

  UITauri -->|Hosts| UIWeb
  UIWeb -->|Embeds| Delivery
  Delivery --> DeliveryLocal
  UIWeb -->|Vault access| REST
  UIWeb --> WS
  REST --> ENGCore
  GRPC --> ENGCore
  WS --> ENGCore
  UDS --> REST
  ENGCore --> Workspace
  ENGCore --> SQLite
  ENGCore --> Lance
  ENGCore --> Tantivy
  ENGCore --> Graph
  ENGCore --> Files
  ENGCore --> Keychain
  MCP --> ENGCore
  REST --> Plugins
  Clipper --> REST
```

## Data Flow Summary

- **Mounted documents**: Markdown files and their directory tree are the
  source of truth for mounted workspaces. The Engine maintains their manifest
  and projects their content into vault records and indexes.
- **Delivery tasks**: The embedded board stores its own local records. Sharing a
  task copies a snapshot into the vault; it does not move the board's storage
  into the vault or enable continuous two-way sync.
- **Structured ingest**: UI/Adapters submit entities, claims, tasks, evidence,
  relationships, and other structured nodes to the REST API. The Engine
  normalizes and stores them in SQLite, then updates derived indexes.
- **Recall/Search**: Queries hit the Engine, which blends vector search, full-text search, and graph traversal to return ranked results.
- **Agentic Loop**: The Engine emits events to the Proactive/Intent systems, which generate insights and suggestions for the UI.
- **Run review**: The command center reads an evidence revision through the
  work-order API. An eligible reviewer can append a decision receipt to the
  local SQLite ledger; later evidence does not inherit that decision.
- **Attachments**: Files are stored on disk, metadata stored in SQLite, and content chunks indexed for search.
- **Observability**: Metrics are recorded in-process and exposed via `/metrics` and `/api/v1/metrics/*`.

## Boundaries & Ownership

- **mv-core**: Domain models + storage traits.
- **mv-storage**: SQLite and LanceDB implementations.
- **mv-engine**: Business logic and orchestration.
- **mv-server**: REST, WebSocket, gRPC, and Unix-socket HTTP, plus auth and middleware.
- **mv-mcp**: MCP stdio server for agent interoperability.
- **mv-plugin**: plugin registry and optional WASM runtime; default server builds do not enable WASM execution.
- **frontend/** and **frontend/src-tauri/**: combined UI and desktop shell. Start the vault server separately.
- **web/**: standalone static admin UI.

The accepted file-first Library contract, identity and mutation boundary,
migration boundary, and delivery stages are defined in
`knowledge-workspace.md`, ADR 008, and ADR 009. Mounted workspaces do not
replace the existing database-backed Notes implementation.

ADR 010 defines a second, orthogonal boundary: sovereign Personal Vaults plus
governed Collaborative Spaces. The diagram above describes the current local
runtime and does not make relay channels or namespaces equivalent to Spaces.
Work-order reads and review writes check Space membership where required. The
repository baseline and migration seams are recorded in
`collaborative-spaces-baseline.md`.

The `INTEROPERABILITY_CONSTITUTION.md` and ADR 011 now govern both domains. They
extend MindVault into a logically central, physically decentralized context
fabric whose nodes preserve source authority, expose open protocol boundaries,
and support portable Context Capsules. The present runtime diagram describes
the implemented core; the staged transition is recorded in
`interoperability-baseline.md`.
