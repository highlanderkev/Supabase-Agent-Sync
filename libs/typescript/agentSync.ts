import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

export class AgentSyncManager {
  private client: SupabaseClient;

  /**
   * Manager for syncing AI Agent execution status, tracing logs, and memory variables
   * to a Supabase/PostgreSQL backend database.
   */
  constructor(supabaseUrl?: string, supabaseKey?: string) {
    const url = supabaseUrl || process.env.SUPABASE_URL;
    const key = supabaseKey || process.env.SUPABASE_KEY;

    if (!url || !key) {
      throw new Error(
        'Supabase URL and Key must be provided either via constructor arguments or ' +
        'SUPABASE_URL and SUPABASE_KEY environment variables.'
      );
    }

    this.client = createClient(url, key);
  }

  /**
   * Registers or updates an agent definition in the database.
   */
  async registerAgent(params: {
    agentId: string;
    name: string;
    description?: string;
    agentType?: string;
    systemPrompt?: string;
    config?: Record<string, any>;
  }): Promise<any> {
    const { agentId, name, description, agentType = 'general', systemPrompt, config = {} } = params;

    const { data, error } = await this.client
      .from('agents')
      .upsert({
        id: agentId,
        name,
        description,
        type: agentType,
        system_prompt: systemPrompt,
        config,
      })
      .select();

    if (error) throw error;
    return data?.[0] || null;
  }

  /**
   * Creates a new agent run (session) in the database with status 'running'.
   * Returns the run ID.
   */
  async startRun(params: {
    agentId: string;
    runId?: string;
    metadata?: Record<string, any>;
  }): Promise<string> {
    const { agentId, runId = uuidv4(), metadata = {} } = params;

    const { error } = await this.client
      .from('agent_runs')
      .insert({
        id: runId,
        agent_id: agentId,
        status: 'running',
        metadata,
        created_at: new Date().toISOString(),
      });

    if (error) throw error;
    return runId;
  }

  /**
   * Logs a specific action or event (thought, tool use, message) in the execution flow.
   * Returns the step ID.
   */
  async logStep(params: {
    runId: string;
    type: string; // 'input' | 'thought' | 'tool_call' | 'tool_response' | 'output' | 'error'
    content: string;
    metadata?: Record<string, any>;
  }): Promise<string> {
    const { runId, type, content, metadata = {} } = params;
    const stepId = uuidv4();

    const { error } = await this.client
      .from('agent_steps')
      .insert({
        id: stepId,
        run_id: runId,
        type,
        content,
        metadata,
        created_at: new Date().toISOString(),
      });

    if (error) throw error;
    return stepId;
  }

  /**
   * Sets a persistent state variable in the key-value memory store.
   * Memory can be global to the agent (runId undefined) or scoped to a specific run.
   */
  async setMemory(params: {
    agentId: string;
    key: string;
    value: any;
    runId?: string;
  }): Promise<any> {
    const { agentId, key, value, runId } = params;

    const upsertData: Record<string, any> = {
      agent_id: agentId,
      key,
      value,
      updated_at: new Date().toISOString(),
    };

    if (runId) {
      upsertData.run_id = runId;
    }

    const { data, error } = await this.client
      .from('agent_memory')
      .upsert(upsertData, {
        onConflict: runId ? 'agent_id,run_id,key' : 'agent_id,key'
      })
      .select();

    if (error) throw error;
    return data?.[0] || null;
  }

  /**
   * Retrieves a persistent memory variable. Looks for run-scoped key first, falls back to global.
   */
  async getMemory(params: {
    agentId: string;
    key: string;
    runId?: string;
  }): Promise<any> {
    const { agentId, key, runId } = params;

    // Try finding run-specific memory first if runId is supplied
    if (runId) {
      const { data, error } = await this.client
        .from('agent_memory')
        .select('value')
        .eq('agent_id', agentId)
        .eq('run_id', runId)
        .eq('key', key)
        .maybeSingle();

      if (error) throw error;
      if (data) return data.value;
    }

    // Fallback to global memory
    const { data, error } = await this.client
      .from('agent_memory')
      .select('value')
      .eq('agent_id', agentId)
      .is('run_id', null)
      .eq('key', key)
      .maybeSingle();

    if (error) throw error;
    return data ? data.value : null;
  }

  /**
   * Finalizes an execution run, updating the status and setting completed_at timestamp.
   */
  async completeRun(params: {
    runId: string;
    status?: 'completed' | 'failed' | 'paused';
    metadata?: Record<string, any>;
  }): Promise<any> {
    const { runId, status = 'completed', metadata } = params;

    const updateData: Record<string, any> = {
      status,
      completed_at: new Date().toISOString(),
    };

    if (metadata) {
      updateData.metadata = metadata;
    }

    const { data, error } = await this.client
      .from('agent_runs')
      .update(updateData)
      .eq('id', runId)
      .select();

    if (error) throw error;
    return data?.[0] || null;
  }
}
