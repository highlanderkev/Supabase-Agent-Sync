import * as dotenv from 'dotenv';
import * as path from 'path';
import { AgentSyncManager } from '@supabase-agent-sync/sdk';

// Load environmental variables from .env
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function runMockAgent() {
  console.log('--- Starting Supabase Agent Sync TypeScript Demo ---');

  // 1. Initialize Sync Manager
  let syncManager: AgentSyncManager;
  try {
    syncManager = new AgentSyncManager();
    console.log('Successfully connected to Supabase client.');
  } catch (error: any) {
    console.error(`Error initializing Supabase client: ${error.message}`);
    console.log('Please set SUPABASE_URL and SUPABASE_KEY environment variables.');
    console.log('You can run this demo by setting them inline, for example:');
    console.log('  SUPABASE_URL=https://your-proj.supabase.co SUPABASE_KEY=your-key npx ts-node typescript-demo.ts');
    process.exit(1);
  }

  // 2. Define the Agent ID and details
  const agentId = 'a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1'; // Matches seed data or auto-creates
  console.log(`\n[Step 1] Registering agent '${agentId}'...`);

  await syncManager.registerAgent({
    agentId,
    name: 'Antigravity Coder',
    description: 'A specialized TypeScript AI Agent designed to pair-program and build web apps.',
    agentType: 'coder',
    systemPrompt: 'You are Antigravity, a helpful agent. Always use clean architecture and rich design patterns.',
    config: { temperature: 0.2, model: 'gemini-1.5-pro' },
  });
  console.log('Agent registered successfully.');

  // 3. Start a Run
  console.log('\n[Step 2] Starting execution run...');
  const runId = await syncManager.startRun({
    agentId,
    metadata: { trigger: 'manual_demo', sdk: 'typescript' },
  });
  console.log(`Run started. Run ID: ${runId}`);
  await delay(1000);

  // 4. Log Steps (Execution Trace)
  // Step A: User Input
  console.log('\n[Step 3] Logging User Input...');
  await syncManager.logStep({
    runId,
    type: 'input',
    content: 'Add an API endpoint for agent control loops.',
  });
  await delay(1500);

  // Step B: Agent Thought
  console.log('Logging Thought process...');
  await syncManager.logStep({
    runId,
    type: 'thought',
    content: 'I need to design an API endpoint. I should write an Express route in Node.js that interfaces with Supabase and triggers the agent loop.',
  });
  await delay(2000);

  // Step C: Tool Call
  console.log('Logging Tool Call...');
  await syncManager.logStep({
    runId,
    type: 'tool_call',
    content: 'Executing run_command for "npm install express"',
    metadata: { tool_name: 'run_command', args: { command: 'npm install express' } },
  });
  await delay(1500);

  // Step D: Tool Response
  console.log('Logging Tool Response...');
  await syncManager.logStep({
    runId,
    type: 'tool_response',
    content: 'Added 64 packages, and audited 65 packages in 1.2s.',
    metadata: { tool_name: 'run_command', status: 'success' },
  });
  await delay(1500);

  // 5. State Management (Memory Sync)
  console.log('\n[Step 4] Syncing Agent Memory State...');
  // Global memory: store agent experience or long-term facts
  await syncManager.setMemory({
    agentId,
    key: 'framework_preference',
    value: 'express',
  });
  // Run-specific memory: store task-specific variables
  await syncManager.setMemory({
    agentId,
    key: 'active_routes',
    value: ['/api/agent/run', '/api/agent/status'],
    runId,
  });

  // Verify retrieval
  const routes = await syncManager.getMemory({ agentId, key: 'active_routes', runId });
  console.log(`Synced Memory: 'active_routes' = ${JSON.stringify(routes)}`);
  await delay(1000);

  // Step E: Final Output
  console.log('\n[Step 5] Logging Final Output...');
  await syncManager.logStep({
    runId,
    type: 'output',
    content: 'The Express endpoint has been successfully registered under /api/agent/run.',
  });
  await delay(1000);

  // 6. Complete Run
  console.log('\n[Step 6] Finalizing run as completed...');
  await syncManager.completeRun({
    runId,
    status: 'completed',
    metadata: { trigger: 'manual_demo', sdk: 'typescript', total_steps_logged: 5 },
  });
  console.log('Run completed successfully. All data is now fully synced to Supabase!');
}

runMockAgent().catch((error) => {
  console.error('Run failed:', error);
});
