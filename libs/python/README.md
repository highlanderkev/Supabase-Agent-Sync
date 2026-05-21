# Supabase Agent Sync Python SDK

Python SDK for tracking and syncing the lifecycle, execution traces (logs), and state memory of AI Agents using a Supabase/PostgreSQL backend database.

## Installation

### From Local Folder (Development)
```bash
pip install -e .
```

### From GitHub Repository
```bash
pip install git+https://github.com/YOUR_USERNAME/Supabase-Agent-Sync.git#subdirectory=libs/python
```

## Usage

```python
from supabase_agent_sync import AgentSyncManager

# Initialize the manager (automatically loads SUPABASE_URL and SUPABASE_KEY from environment)
sync = AgentSyncManager()

# Start an execution run
run_id = sync.start_run(agent_id="YOUR_AGENT_UUID")

# Log execution steps
sync.log_step(run_id, step_type="thought", content="I should check server status.")

# Manage state memory
sync.set_memory(agent_id="YOUR_AGENT_UUID", key="status", value="active", run_id=run_id)

# Complete the run
sync.complete_run(run_id, status="completed")
```
