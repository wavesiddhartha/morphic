# Morphic

Morphic is a local-first generative workspace built with React, TypeScript, and Vite. It features a local Dexie.js database, dynamic intent classification, and the interactive Danger Writer editor.

## Features
- **Local-first Dexie DB:** Fast, offline-first data persistence.
- **Intent Classification Fallback:** Local regex parsing and classification of user queries.
- **Danger Writer:** Interactive workspace that logs user productivity, WPM, and triggers an armed auto-purge system if you stop writing.
- **Polished CSS:** Smooth transitions and adaptive neutral-grey context selection pills.
- **Testing Suite:** Fully integrated Vitest testing for database configurations, intent classifier, and derived DangerWriter stats.

## Development

Install dependencies:
```bash
npm install
```

Start dev server:
```bash
npm run dev
```

Run tests:
```bash
npm run test
```

Build:
```bash
npm run build
```
