# Supabase Setup

This directory contains the database schema to enable AI Agents to sync their lifecycle, logs, and memory state.

## Option A: Local Development (Supabase CLI)

If you are developing locally, you can use the Supabase CLI to run a local database instance.

### 1. Install & Initialize Supabase CLI

Make sure you have Docker running on your system, then run:

```bash
# Initialize Supabase configuration (if not already done)
npx supabase init
```

### 2. Apply the Schema

You can link this schema as a migration or execute it directly:

```bash
# Start local supabase container services
npx supabase start

# Apply the schema to the local instance
npx supabase db execute --file schema.sql
```

This will run Postgres locally at `http://localhost:54321` and provide you with local API credentials.

---

## Option B: Supabase Cloud (supabase.com)

If you are using a cloud-hosted Supabase project:

1. Open your project dashboard at [supabase.com](https://supabase.com).
2. Navigate to the **SQL Editor** in the left sidebar.
3. Click **New Query**.
4. Copy the entire contents of [schema.sql](schema.sql) and paste it into the editor.
5. Click **Run** at the bottom right.

---

## Realtime Configurations

The schema enables Supabase Realtime on the following tables:
- `agent_runs`
- `agent_steps`
- `agent_memory`

This allows our live monitoring dashboard to subscribe to execution events and render agent state shifts instantly as they happen in your agent loop.
