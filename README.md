# Supabase AI Agent Sync & Lifecycle Controller

A complete, production-grade scaffold for tracking and syncing the lifecycle, execution traces (logs), and state memory of AI Agents using a Supabase/PostgreSQL backend database.

Includes a lightweight Python SDK, a TypeScript SDK, sample agent loops, and a premium real-time visualization dashboard.

```mermaid
graph TD
    A[AI Agent Loop] -->|Syncs Status & Logs| B[Supabase/PostgreSQL Database]
    A -->|Manages Key-Value State| B
    B -->|Realtime Channels| C[Dashboard Monitor SPA]
    C -->|Simulates Agent Execution| B
    style A fill:#8b5cf6,stroke:#fff,stroke-width:2px,color:#fff
    style B fill:#10b981,stroke:#fff,stroke-width:2px,color:#fff
    style C fill:#06b6d4,stroke:#fff,stroke-width:2px,color:#fff
```

## Features

- **Lifecycle Tracking**: Monitor agent run status shifts (e.g. `idle`, `running`, `paused`, `completed`, `failed`).
- **Execution Step Streams**: Log granular thought sequences, input prompts, tool calls with arguments, tool responses, output results, and errors.
- **State Memory Management**: Manage key-value state store variables scoped globally or to a specific run session.
- **Real-time Synchronization**: A dashboard utilizing Supabase Realtime for instant, pulsing UI updates.
- **Interactive Simulator**: Run simulated agent execution loops directly from the dashboard to verify setup.

---

## Directory Structure

```text
├── supabase/
│   ├── schema.sql           # Database schema (tables, triggers, publications)
│   └── README.md            # Detailed Supabase CLI & cloud setup guide
├── libs/
│   ├── python/
│   │   ├── agent_sync.py    # Python Sync Manager Class
│   │   └── requirements.txt # Python package requirements
│   └── typescript/
│       ├── agentSync.ts     # TypeScript Sync Manager Class
│       ├── package.json     # SDK dependencies
│       └── tsconfig.json    # TypeScript compiler configuration
├── examples/
│   ├── python_demo.py       # Simulated Python Agent execution script
│   ├── typescript-demo.ts   # Simulated TS Agent execution script
│   └── package.json         # Node.js dependencies for running TS examples
├── dashboard/
│   ├── src/                 # Dashboard source (Vite + React)
│   ├── package.json         # Dashboard dependencies
│   └── README.md            # Guide to run dashboard locally
└── README.md                # Root project documentation
```

---

## Getting Started

### 1. Set Up Database

First, set up your Supabase database schema by running the SQL script in [supabase/schema.sql](file:///Users/kevinwestropp/Source/Supabase-Agent-Sync/supabase/schema.sql) through the **Supabase SQL Editor** or via the CLI.

For local development setup instructions, see [supabase/README.md](file:///Users/kevinwestropp/Source/Supabase-Agent-Sync/supabase/README.md).

### 2. Configure Environment Variables

Create a `.env` file in the root directory (or set them directly in your shell):

```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_KEY=your-supabase-service-role-key-or-anon-key
```

> [!TIP]
> If your agents update memory keys or insert runs without authenticated users, use your Supabase **Service Role Key** (`service_role` secret) to bypass Row-Level Security (RLS) policies.

---

## SDK Usage & Installation Guides

### Python Client SDK

#### Installation
You can pull the Python SDK into any existing project using standard package installation methods:

* **Local Development Link**:
  ```bash
  pip install -e libs/python
  ```
* **Directly from Git/GitHub**:
  ```bash
  pip install git+https://github.com/YOUR_USERNAME/Supabase-Agent-Sync.git#subdirectory=libs/python
  ```
* **From a Private/Public PyPI Registry** (once published):
  ```bash
  pip install supabase-agent-sync
  ```

#### Example Usage
```python
from supabase_agent_sync import AgentSyncManager

# Initialize the manager (automatically loads SUPABASE_URL and SUPABASE_KEY from environment)
sync = AgentSyncManager()

# 1. Start execution run
run_id = sync.start_run(agent_id="YOUR_AGENT_UUID")

# 2. Log step events (thought / action)
sync.log_step(run_id, step_type="thought", content="I should check available servers.")
sync.log_step(run_id, step_type="tool_call", content="Executing list_servers()", metadata={"tool": "list_servers"})

# 3. Manage state memory (key-value variables)
sync.set_memory(agent_id="YOUR_AGENT_UUID", key="active_server", value="us-east-1", run_id=run_id)

# 4. Finalize run
sync.complete_run(run_id, status="completed")
```

To run the Python simulation demo:
```bash
# Set up virtual environment and install the SDK
python3 -m venv .venv
source .venv/bin/activate
pip install -e libs/python
pip install python-dotenv

# Run the demo
SUPABASE_URL="your_url" SUPABASE_KEY="your_key" python examples/python_demo.py
```

---

### TypeScript / Node.js SDK

#### Installation
You can pull the TypeScript SDK into existing JS/TS projects using npm/yarn/pnpm:

* **Local Dependency**:
  In your project's `package.json`, add:
  ```json
  "dependencies": {
    "@supabase-agent-sync/sdk": "file:relative/path/to/libs/typescript"
  }
  ```
* **Directly from Git/GitHub**:
  npm will automatically compile the TypeScript files on installation via the `prepare` script:
  ```bash
  npm install git+https://github.com/YOUR_USERNAME/Supabase-Agent-Sync.git#subdirectory=libs/typescript
  ```
* **From npm Registry** (once published):
  ```bash
  npm install @supabase-agent-sync/sdk
  ```

#### Example Usage
```typescript
import { AgentSyncManager } from '@supabase-agent-sync/sdk';

const sync = new AgentSyncManager();

// 1. Start execution run
const runId = await sync.startRun({ agentId: "YOUR_AGENT_UUID" });

// 2. Log steps
await sync.logStep({
  runId,
  type: 'thought',
  content: 'Analyzing the query parameters.'
});

// 3. Set state memory
await sync.setMemory({
  agentId: "YOUR_AGENT_UUID",
  key: "status_code",
  value: 200,
  runId
});

// 4. Finalize run
await sync.completeRun({ runId, status: 'completed' });
```

To run the TypeScript simulation demo:
```bash
# Build the SDK and install dependencies in the examples project
cd libs/typescript && npm run build
cd ../../examples && npm install

# Run the demo
SUPABASE_URL="your_url" SUPABASE_KEY="your_key" npm run demo:ts
```

---

## Live Monitoring Dashboard

To start the Vite + React controller dashboard locally:

```bash
cd dashboard
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

- Enter your **Supabase URL** and **API Key** in the configuration panel.
- The dashboard automatically saves credentials to your local browser storage (`localStorage`).
- You can watch agent runs, traces, and memory update in real-time as your Python or Node.js agents execute.
- Use the **Agent Simulator** in the right column to trigger a synthetic execution trace write directly from the dashboard!
