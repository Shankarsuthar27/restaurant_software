# Theme

## Compact Token Summary

- Framework: React 19 + Vite 6 + TypeScript 5.8
- Styling: Tailwind CSS 4 via @tailwindcss/vite
- Font: Inter with system fallbacks; monospace uses JetBrains Mono
- Colors: white/gray surfaces, navy accent #1e3a8a, teal #0f766e, danger #b91c1c, success #15803d, warning #b45309
- Radius: 6px, 10px, 14px, pill
- Shadows: subtle card shadow and larger popover/modal shadow
- Breakpoints: Tailwind defaults

## package.json

``json
{
  "name": "hospitflow-pos-pms",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "firebase": "^13.5.0",
    "lucide-react": "^0.511.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.4",
    "@types/react": "^19.1.2",
    "@types/react-dom": "^19.1.2",
    "@vitejs/plugin-react": "^4.4.1",
    "tailwindcss": "^4.1.4",
    "typescript": "~5.8.3",
    "vite": "^6.3.5"
  }
}

``

## vite.config.ts

``ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: false,
  },
});


``

## src/index.css

``css
@import "tailwindcss";

:root {
  --color-bg: #ffffff;
  --color-surface: #f4f6f9;
  --color-surface-raised: #ffffff;
  --color-surface-subtle: #eef1f6;
  --color-border: #dce1ea;
  --color-border-input: #7c8798;
  --color-text: #0f172a;
  --color-text-muted: #475569;
  --color-accent: #1e3a8a;
  --color-accent-hover: #172d6e;
  --color-on-accent: #ffffff;
  --color-accent-secondary: #0f766e;
  --color-on-accent-secondary: #ffffff;
  --color-danger: #b91c1c;
  --color-on-danger: #ffffff;
  --color-success: #15803d;
  --color-on-success: #ffffff;
  --color-warning: #b45309;
  --color-on-warning: #ffffff;
  --color-table-available-bg: #dcfce7;
  --color-table-available-text: #14532d;
  --color-table-running-bg: #1e3a8a;
  --color-table-running-text: #ffffff;
  --color-table-pending-bg: #134e4a;
  --color-table-pending-text: #ffffff;
  --color-veg: #15803d;
  --color-non-veg: #b91c1c;

  --font-sans: "Inter", system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-pill: 999px;

  --shadow-card: 0 1px 2px rgba(15, 23, 42, 0.06), 0 1px 3px rgba(15, 23, 42, 0.08);
  --shadow-pop: 0 12px 32px rgba(15, 23, 42, 0.16);
}

body {
  font-family: var(--font-sans);
  background: var(--color-surface);
  color: var(--color-text);
  margin: 0;
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.font-mono-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* Custom subtle scrollbars for dense POS panes */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: 999px;
}
::-webkit-scrollbar-thumb:hover {
  background: var(--color-border-input);
}

/* Dedicated print layout for 80mm thermal receipts & A4 GST invoices */
@media print {
  body * {
    visibility: hidden;
  }
  #printable-document,
  #printable-document * {
    visibility: visible;
  }
  #printable-document {
    position: fixed;
    left: 0;
    top: 0;
    width: 100%;
    background: #ffffff !important;
    color: #000000 !important;
    box-shadow: none !important;
    border: none !important;
  }
}


``
