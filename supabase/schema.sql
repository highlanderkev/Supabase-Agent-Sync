-- Supabase Schema for AI Agent Sync and Lifecycle Tracking

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. AGENTS TABLE
-- Defines the configuration, prompts, and identity of agents.
CREATE TABLE IF NOT EXISTS agents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    type TEXT DEFAULT 'general', -- e.g., 'researcher', 'coder', 'assistant'
    system_prompt TEXT,
    config JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for searching/listing agents by name or type
CREATE INDEX IF NOT EXISTS idx_agents_type ON agents(type);
CREATE INDEX IF NOT EXISTS idx_agents_name ON agents(name);

-- 2. AGENT RUNS (SESSIONS) TABLE
-- Tracks execution sessions of agents, holding lifecycle status.
CREATE TABLE IF NOT EXISTS agent_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
    status TEXT NOT NULL DEFAULT 'idle', -- e.g., 'idle', 'running', 'paused', 'completed', 'failed', 'awaiting_input'
    metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    completed_at TIMESTAMPTZ
);

-- Index for filtering runs by agent or status
CREATE INDEX IF NOT EXISTS idx_agent_runs_agent_id ON agent_runs(agent_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_status ON agent_runs(status);
CREATE INDEX IF NOT EXISTS idx_agent_runs_created_at ON agent_runs(created_at DESC);

-- 3. AGENT STEPS (LOGS/TRACE) TABLE
-- Detailed stream of thoughts, inputs, tool calls, and execution steps inside a run.
CREATE TABLE IF NOT EXISTS agent_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    run_id UUID REFERENCES agent_runs(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL, -- e.g., 'input', 'output', 'thought', 'tool_call', 'tool_response', 'error'
    content TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb NOT NULL, -- e.g., { "tool_name": "search", "duration_ms": 120 }
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for retrieving steps chronologically per run
CREATE INDEX IF NOT EXISTS idx_agent_steps_run_id_created ON agent_steps(run_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_agent_steps_type ON agent_steps(type);

-- 4. AGENT MEMORY (STATE STORE) TABLE
-- Key-value persistent state for agents. Can be global to the agent or scoped to a specific run.
CREATE TABLE IF NOT EXISTS agent_memory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id UUID REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
    run_id UUID REFERENCES agent_runs(id) ON DELETE CASCADE, -- Nullable if global agent memory
    key TEXT NOT NULL,
    value JSONB DEFAULT 'null'::jsonb NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Unique index to enforce single key-value store per agent (and optionally per run)
CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_memory_unique_key_global 
ON agent_memory (agent_id, key) 
WHERE run_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_agent_memory_unique_key_run 
ON agent_memory (agent_id, run_id, key) 
WHERE run_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_agent_memory_run_id ON agent_memory(run_id);
CREATE INDEX IF NOT EXISTS idx_agent_memory_agent_id ON agent_memory(agent_id);

-- 5. TRIGGER FOR UPDATING updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to agents
CREATE TRIGGER set_updated_at_agents
BEFORE UPDATE ON agents
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Apply updated_at trigger to agent_runs
CREATE TRIGGER set_updated_at_agent_runs
BEFORE UPDATE ON agent_runs
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Apply updated_at trigger to agent_memory
CREATE TRIGGER set_updated_at_agent_memory
BEFORE UPDATE ON agent_memory
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();


-- 6. REALTIME SUBSCRIPTIONS SETUP
-- Enable Realtime for streaming updates to the dashboard.
-- Note: Supabase requires tables to be added to the 'supabase_realtime' publication.
begin;
  -- remove the tables if they were previously added
  alter publication supabase_realtime drop table if exists agent_runs, agent_steps, agent_memory;
  -- add tables to the publication
  alter publication supabase_realtime add table agent_runs, agent_steps, agent_memory;
commit;


-- 7. SEED DATA (MOCK AGENT FOR STARTER SETUP)
-- Insert a default agent to make local development immediately usable.
INSERT INTO agents (id, name, description, type, system_prompt, config)
VALUES (
    'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1',
    'Antigravity Coder',
    'A specialized AI Agent designed to pair-program and build premium web applications.',
    'coder',
    'You are Antigravity, a helpful agent. Always use clean architecture and rich design patterns.',
    '{"temperature": 0.2, "model": "gemini-1.5-pro"}'::jsonb
)
ON CONFLICT (id) DO NOTHING;
