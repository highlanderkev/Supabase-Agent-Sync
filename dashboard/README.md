# Agent Sync Monitor Dashboard

This is the real-time visualization interface for the Supabase AI Agent Sync project. It is built as a single-page React application powered by Vite, CSS variables, and Lucide React.

## Features

1. **Zero-Backend Client Design**: Connects directly from your browser to Supabase.
2. **Persistent Settings**: Project URL and Anon/Service-Role API Key are saved in your local browser storage (`localStorage`), so you don't need to commit credentials or run a local API gateway.
3. **Pulsing Real-time Traces**: Subscribes to Supabase Realtime Channels (`agent_runs`, `agent_steps`, and `agent_memory`) to update the dashboard instantly as your agents process steps.
4. **Active/Past Execution Timeline**: Renders distinct timeline layouts for different step types (`input`, `thought`, `tool_call`, `tool_response`, `output`, `error`).
5. **Interactive Agent Simulator**: Includes a simulator widget in the right sidebar to test subscriptions and database trigger logic by generating synthetic agent loops directly through your browser client.

## Getting Started

### 1. Install Dependencies

Ensure you have run `npm install --legacy-peer-deps` inside this directory to load Vite and React 19 dependencies:

```bash
npm install --legacy-peer-deps
```

### 2. Start Dev Server

Start Vite dev server:

```bash
npm run dev
```

Visit the dashboard at `http://localhost:5173`.

### 3. Build for Production

Compile the production-ready static bundle:

```bash
npm run build
```

The compiled assets will be placed in the `dist/` directory and can be deployed directly to Netlify, Vercel, Supabase Hosting, or GitHub Pages.
