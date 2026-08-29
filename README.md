# Pharmacometrics AI Research Workspace

A local-first, browser-based research workspace for pharmacometrics and biomedical literature review. It lets you search PubMed, Drugs@FDA, ClinicalTrials.gov, and UniProt from one place, organize findings into projects and a personal library, and ask questions of your saved library using an AI assistant ("Ask Paul") that runs **entirely inside your browser** — no server, no API key, no data leaving your machine.

> Page title (browser tab): **Literature Search**
> App heading (in-app): **Pharmacometrics AI Research Workspace**

---

## Table of contents

- [Overview](#overview)
- [Key features](#key-features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Data flow](#data-flow)
- [Data model](#data-model)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment variables](#environment-variables)
- [Running the app (development)](#running-the-app-development)
- [Linting & type-checking](#linting--type-checking)
- [Building for production](#building-for-production)
- [Previewing the production build](#previewing-the-production-build)
- [Deployment](#deployment)
- [Browser requirements](#browser-requirements)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Data storage & privacy](#data-storage--privacy)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

This is a single-page application (SPA) built with **React**, **TypeScript**, and **Vite**. There is no custom backend server and no database server — every piece of application state (projects, saved searches, library items, activity log, saved articles) is persisted directly in the browser using **IndexedDB** via **Dexie.js**. External biomedical data is fetched client-side, directly from public APIs, on demand.

The app is organized around a simple mental model:

1. Create a **Project** (e.g. a specific compound, target, or indication you're researching).
2. **Search** one of four public biomedical data sources from inside the project.
3. **Save** interesting results into the project's **Library**.
4. Optionally save a query as a reusable **Search Set** to re-run later.
5. Every action is recorded to an **Activity Log** for that project.
6. Use the **AI panel ("Ask Paul")** to chat with a locally-run LLM that is grounded (RAG-style) on the items currently in your library.

## Key features

- **Multi-source biomedical search** — one unified search UI across:
  - **PubMed** (NCBI E-utilities: `esearch`, `esummary`, `efetch`, `elink`)
  - **Drugs@FDA** (openFDA `drugsfda` + `label` endpoints)
  - **ClinicalTrials.gov** (API v2, `studies` endpoint, cursor/token pagination)
  - **UniProtKB** (REST search + entry detail)
- **Project workspaces** — group searches, saved items, and activity per research project.
- **Personal library** — save results from any source into a project, tag them, rate relevance (`high` / `medium` / `low` / `unrated`), and annotate with notes.
- **Reusable search sets** — save a query + filters and re-run it later with one click.
- **Global saved articles** — star PubMed articles independent of any project.
- **Activity log** — an auditable trail of searches, saves, edits, and deletions per project.
- **In-browser AI assistant ("Ask Paul")** — powered by [WebLLM](https://github.com/mlc-ai/web-llm) running a small open-weight instruction-tuned model (Llama 3.2, Qwen 2.5, Phi-3.5 Mini, or Gemma 2, user-selectable) entirely on-device via **WebGPU**. The assistant is grounded on the top-ranked items in your current project's library and answers with numbered citations back to those items.
- **Command palette** (`⌘K` / `Ctrl+K`) — quick navigation between projects and views.
- **No backend, no accounts** — the app works fully offline after the first load (aside from live searches against the public APIs and the one-time AI model download).

## Tech stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool / dev server | Vite 5 |
| Styling | Tailwind CSS 3 |
| Icons | lucide-react |
| Client-side database | Dexie.js 4 (IndexedDB wrapper) + `dexie-react-hooks` (live queries) |
| In-browser LLM inference | `@mlc-ai/web-llm` (runs on WebGPU) |
| Linting | ESLint 9 (flat config) + `typescript-eslint` |
| Package manager | npm |

There is no server-side runtime, ORM, or REST API of its own — all "backend" behavior is either a direct client-side call to a third-party public API, or a read/write against the browser's local IndexedDB store.

> **Note on `.env`:** the project ships a `.env` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. These are not currently referenced anywhere in `src/` — the app does not use Supabase today and works fully without these values. They're carried over from the project's original scaffold ([bolt.new](https://bolt.new)) and can be safely ignored, removed, or repurposed if you later add a Supabase-backed sync layer.

## Architecture

```mermaid
graph TB
    subgraph Browser["User's Browser (client-only runtime)"]
        UI["React UI\n(App.tsx, components/*)"]
        Hooks["Hooks layer\nuseProjects, useSearchSets,\nuseProjectItems, useActivity,\nuseSavedArticles, useSearchDetail"]
        AIHook["useWebLLM hook"]
        Dexie["Dexie.js\n(AppDB)"]
        IDB[("IndexedDB\n'research-workspace' store")]
        ModelCache[("IndexedDB\n'webllm-model-cache'")]
        WebLLM["WebLLM Engine\n(WebGPU / WASM)"]
    end

    subgraph External["Public biomedical APIs (direct client-side fetch)"]
        PubMed["NCBI E-utilities\n(PubMed)"]
        FDA["openFDA\n(Drugs@FDA)"]
        CT["ClinicalTrials.gov\nAPI v2"]
        UniProt["UniProt REST API"]
    end

    CDN["Model weights CDN\n(Hugging Face, via MLC)"]

    UI --> Hooks
    Hooks --> Dexie
    Dexie --> IDB
    UI --> AIHook
    AIHook --> WebLLM
    WebLLM --> ModelCache
    WebLLM -. "one-time model download" .-> CDN

    UI -- "fetch() search/detail calls" --> PubMed
    UI -- "fetch() search/detail calls" --> FDA
    UI -- "fetch() search/detail calls" --> CT
    UI -- "fetch() search/detail calls" --> UniProt

    style Browser fill:#eef4ff,stroke:#3b5bdb
    style External fill:#f3f9f0,stroke:#2f9e44
```

Everything inside the "Browser" box runs client-side, in the tab. There is no application server between the browser and the four public APIs, and no application server between the browser and the LLM — inference happens on-device.

## Data flow

### Searching and saving a result

```mermaid
sequenceDiagram
    actor User
    participant UI as SearchResultsPanel
    participant Search as lib/search.ts
    participant API as External API\n(PubMed / FDA / CT.gov / UniProt)
    participant Items as useProjectItems
    participant DB as Dexie (IndexedDB)
    participant Activity as useActivity

    User->>UI: Enter query, pick source, submit
    UI->>Search: searchPubMed / searchDrugsFda /\nsearchClinicalTrials / searchUniProt(query, page, ...)
    Search->>API: fetch(...)
    API-->>Search: JSON results
    Search-->>UI: { results, total }
    UI-->>User: Render result cards + pagination

    User->>UI: Select a result
    UI->>Search: fetch detail (abstract / label / sequence)
    Search->>API: fetch(...)
    API-->>Search: detail JSON
    Search-->>UI: merged detail object
    UI-->>User: Render detail panel

    User->>UI: Click "Save to library"
    UI->>Items: addItem(buildItemFrom*(projectId, result))
    Items->>DB: projectItems.add(item)
    Items->>Activity: logActivity('item_saved', ...)
    Activity->>DB: activityEvents.add(event)
    DB-->>UI: live query updates (dexie-react-hooks)
```

### Asking the AI assistant a question (RAG over your library)

```mermaid
sequenceDiagram
    actor User
    participant Panel as AIPanel ("Ask Paul")
    participant RAG as buildRAGContext()
    participant Hook as useWebLLM
    participant Engine as WebLLM Engine
    participant GPU as WebGPU (on-device)

    Note over Panel: On first use, model must be loaded
    Panel->>Hook: loadModel(selectedModelId)
    Hook->>Engine: CreateMLCEngine(modelId)
    Engine->>GPU: Download (if uncached) + compile + load weights
    GPU-->>Engine: progress callbacks (%)
    Engine-->>Hook: engine ready
    Hook-->>Panel: status = 'ready'

    User->>Panel: Type a question, press Enter
    Panel->>RAG: buildRAGContext(projectItems)
    RAG-->>Panel: top ~20 items formatted as context,\nsorted by relevance rating
    Panel->>Hook: generate([system+context, ...history, userMsg], onToken)
    Hook->>Engine: chat.completions.create({ stream: true })
    Engine->>GPU: run inference locally
    GPU-->>Engine: token stream
    Engine-->>Hook: onToken(delta) per chunk
    Hook-->>Panel: streamed tokens appended to UI
    Panel-->>User: Answer rendered with [n] citations\nback to library items
```

## Data model

All application data lives in a single Dexie (IndexedDB) database named **`research-workspace`**, defined in `src/lib/db.ts`.

```mermaid
erDiagram
    PROJECT ||--o{ SEARCH_SET : "has"
    PROJECT ||--o{ PROJECT_ITEM : "has"
    PROJECT ||--o{ ACTIVITY_EVENT : "has"

    PROJECT {
        string id PK
        string name
        string description
        string created_at
        string updated_at
    }
    SEARCH_SET {
        string id PK
        string project_id FK
        string name
        string source "pubmed|drug|clinicaltrials|uniprot"
        string query
        object filters
        number result_count
        string created_at
        string last_run_at
    }
    PROJECT_ITEM {
        string id PK
        string project_id FK
        string source
        string external_id "pmid / application_number / nctId / accession"
        string title
        string_array authors
        string url
        string doi
        string abstract
        string_array keywords
        string publish_date
        string_array tags
        string relevance "high|medium|low|unrated"
        string notes
        object metadata
        string created_at
    }
    ACTIVITY_EVENT {
        string id PK
        string project_id FK
        string event_type
        string description
        object metadata
        string created_at
    }
    SAVED_ARTICLE {
        string id PK
        string pmid
        string title
        string_array authors
        string journal
        string created_at
    }
```

Note: `SAVED_ARTICLE` is a **global** table (starred PubMed articles), independent of any project — it is not linked by `project_id`.

A second, separate IndexedDB database, **`webllm-model-cache`**, is used purely to track which local LLM weight files have already been downloaded and cached by the browser's Cache API, so returning users don't re-download multi-hundred-megabyte model files.

## Project structure

```text
project/
├── index.html                 # Vite entry HTML (title: "Literature Search")
├── package.json                # scripts + dependencies
├── vite.config.ts              # Vite config (React plugin, @/ alias -> src/, worker format)
├── tailwind.config.js          # Tailwind content globs
├── postcss.config.js
├── tsconfig.json                # project references
├── tsconfig.app.json            # app compiler options
├── tsconfig.node.json           # config-file compiler options
├── eslint.config.js             # flat ESLint config
├── .env                         # VITE_SUPABASE_* (currently unused, see note above)
├── .bolt/                       # original bolt.new scaffold metadata
└── src/
    ├── main.tsx                 # React root / mount
    ├── App.tsx                  # Top-level app shell, views, tabs, routing state
    ├── index.css                # Tailwind base/components/utilities
    ├── types.ts                  # Shared TypeScript types (API + domain models)
    ├── vite-env.d.ts
    ├── lib/
    │   ├── db.ts                  # Dexie database + schema definition
    │   ├── search.ts               # Fetch wrappers for the 4 external APIs
    │   └── format.ts               # Date/text formatting helpers
    ├── hooks/
    │   ├── useProjects.ts           # CRUD for projects (Dexie live query)
    │   ├── useSearchSets.ts          # CRUD for saved search sets
    │   ├── useProjectItems.ts        # CRUD + builders for library items
    │   ├── useActivity.ts             # Append-only activity log
    │   ├── useSavedArticles.ts        # Global starred-article list
    │   ├── useSearchDetail.ts         # Detail-panel selection + on-demand fetch
    │   └── useWebLLM.ts                # WebLLM engine lifecycle, model cache, streaming
    └── components/
        ├── ProjectListView.tsx        # Projects grid, create/edit/delete modals
        ├── CommandPalette.tsx          # ⌘K command palette
        ├── SearchResultsPanel.tsx      # Search bar, source tabs, result list
        ├── SearchDetailPanel.tsx        # Right-hand detail panel
        ├── SearchSetsPanel.tsx           # Saved search sets list
        ├── LibraryPanel.tsx               # Project library (tags, relevance, notes)
        ├── ActivityLog.tsx                 # Activity feed
        ├── AIPanel.tsx                       # "Ask Paul" chat UI (RAG + WebLLM)
        ├── PubMedComponents.tsx               # PubMed result/detail rendering
        ├── DrugComponents.tsx                  # Drugs@FDA result/detail rendering
        ├── ClinicalTrialComponents.tsx          # ClinicalTrials.gov result/detail rendering
        ├── UniProtComponents.tsx                 # UniProt result/detail rendering
        ├── Pagination.tsx
        └── Toast.tsx                               # Toast notification provider
```

## Getting started

### Prerequisites

- **Node.js 18+** (Node 20/22 recommended). Verified against Node `v22.23.2` / npm `10.9.8`.
- **npm** (bundled with Node). The repo includes a `package-lock.json`, so `npm` is the expected package manager (yarn/pnpm should also work but are not what's committed).
- A **Chromium-based browser with WebGPU** (Chrome/Edge 113+) is required to actually *use* the "Ask Paul" AI panel — see [Browser requirements](#browser-requirements). The rest of the app works in any modern browser.

### Installation

Clone or open the project, then install dependencies from the project root (the folder containing `package.json`):

```bash
npm install
```

### Environment variables

Create a `.env` file in the project root if one doesn't already exist. The project currently defines (but does not use) the following, inherited from its original scaffold:

```bash
VITE_SUPABASE_URL=your-supabase-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

No environment variables are required to run the app today — it works with no `.env` file at all. All external API calls (PubMed, openFDA, ClinicalTrials.gov, UniProt) are made anonymously and need no API keys.

## Running the app (development)

Start the Vite dev server with hot module reload:

```bash
npm run dev
```

Vite will print a local URL (typically `http://localhost:5173`). Open it in a WebGPU-capable browser to use every feature, including the AI panel.

## Linting & type-checking

```bash
npm run lint       # ESLint over the whole project
npm run typecheck  # tsc --noEmit, using tsconfig.app.json
```

Run both before committing changes — CI/reviewers will expect a clean lint and a clean type-check.

## Building for production

```bash
npm run build
```

This runs `vite build` and emits a fully static, production-optimized bundle into `dist/`. The output is a plain set of static assets (HTML/CSS/JS) — there is nothing to run on a server; it can be hosted from any static file host or CDN.

## Previewing the production build

To sanity-check the production bundle locally before deploying:

```bash
npm run preview
```

This serves the contents of `dist/` on a local static server (default `http://localhost:4173`).

## Deployment

Because the app is 100% static (no server-side code, no server-side secrets), it deploys to any static hosting provider — e.g. Netlify, Vercel, GitHub Pages, Cloudflare Pages, or a plain S3/CDN bucket. Typical steps:

1. `npm run build`
2. Deploy the contents of `dist/` as your site root.

A couple of things worth knowing for this specific app:

- **HTTPS is effectively required.** Modern browsers only expose WebGPU (needed for the AI panel) on secure origins (`https://` or `localhost`). Any standard static host satisfies this.
- **Cross-origin isolation is *not* required** for this app's current WebLLM configuration (it's configured for the non-worker, non-SharedArrayBuffer code path), but if you later enable multithreaded WASM in `@mlc-ai/web-llm`, you would need to serve `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers.
- **Model weights are downloaded from a CDN at runtime** (not bundled in `dist/`), the first time a user opens the AI panel. Make sure your hosting/CSP setup allows outbound requests to the MLC/Hugging Face CDN the `@mlc-ai/web-llm` package points to, or model loading will fail.
- The app makes client-side requests to `eutils.ncbi.nlm.nih.gov`, `api.fda.gov`, `clinicaltrials.gov`, and `rest.uniprot.org`. If you deploy behind a restrictive CSP, allow these origins under `connect-src`.

## Browser requirements

| Feature | Requirement |
|---|---|
| Core app (search, projects, library, activity) | Any modern evergreen browser (Chrome, Edge, Firefox, Safari) with IndexedDB support |
| "Ask Paul" AI panel | A **WebGPU-capable** browser — Chrome or Edge 113+ (desktop) is the safest bet today. Firefox/Safari WebGPU support is still rolling out and may not work. |
| Storage | Browser must allow IndexedDB (private/incognito modes may restrict or clear storage) |
| First AI use | Downloads several hundred MB to ~2 GB of model weights (size depends on the model chosen) and caches them in IndexedDB/Cache Storage for next time |

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Open the command palette (jump to a project, create a new project, view saved articles) |
| `Enter` (in chat input) | Send message to the AI assistant |
| `Shift+Enter` (in chat input) | Insert a newline without sending |
| `Esc` (command palette open) | Close the command palette |
| `↑` / `↓` (command palette open) | Move selection up/down |

## Data storage & privacy

- All user-generated data (projects, search sets, library items, notes, tags, activity log, saved articles) is stored **only** in the browser's IndexedDB, under the origin the app is served from. Nothing is sent to any application server, because there is no application server.
- Clearing your browser's site data for this origin, or using a private/incognito window, will remove all locally stored projects and library data.
- The AI assistant's context is built **only** from items already saved in your project library — it does not phone home, and the model itself runs on-device once loaded.
- Search queries you type are sent directly from your browser to the relevant public API (NCBI, openFDA, ClinicalTrials.gov, or UniProt) — see each service's own terms/privacy policy for how they handle request logs.

## Troubleshooting

**"Ask Paul" panel is stuck on "loading" or errors out**
Your browser likely doesn't support WebGPU, or WebGPU is disabled. Try the latest Chrome or Edge, and check `chrome://gpu` (or `edge://gpu`) to confirm WebGPU is enabled. Also check the browser console for a specific error from `@mlc-ai/web-llm`.

**Model download seems to hang or is very slow**
The selected model can be 0.7–2.2 GB. Check your network connection and try a smaller model (e.g. "Llama 3.2 1B") from the model picker in the AI panel.

**A search returns no results / errors**
The app calls public third-party APIs directly from your browser; those services occasionally rate-limit or have outages. Check the browser dev tools Network tab for the failing request's status code, and retry after a moment.

**`npm run build` succeeds but `dist/` looks stale**
Delete `dist/` and rebuild (`rm -rf dist && npm run build`) to rule out a stale artifact.

**Type errors after pulling changes**
Run `npm install` again (dependency versions may have changed) and then `npm run typecheck`.

## License

No `LICENSE` file is currently included in this repository and `package.json` does not declare a `license` field. Treat the project as **all rights reserved** by default until a license is explicitly added. If you intend to open-source or share this project, add a `LICENSE` file and a corresponding `"license"` field in `package.json`.
