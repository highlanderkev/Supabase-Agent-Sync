import os
import sys
import time
from dotenv import load_dotenv

# Add libs/python to path so we can import agent_sync
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../libs/python")))
from agent_sync import AgentSyncManager

# Load .env file if it exists
load_dotenv()

def run_mock_agent():
    print("--- Starting Supabase Agent Sync Python Demo ---")
    
    # 1. Initialize Sync Manager
    try:
        sync_manager = AgentSyncManager()
        print("Successfully connected to Supabase client.")
    except Exception as e:
        print(f"Error initializing Supabase client: {e}")
        print("Please set SUPABASE_URL and SUPABASE_KEY environment variables.")
        print("You can run this demo by setting them inline, for example:")
        print("  SUPABASE_URL=https://your-proj.supabase.co SUPABASE_KEY=your-key python python_demo.py")
        sys.exit(1)

    # 2. Define the Agent ID and details
    agent_id = "a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1" # Matches seed data or auto-creates
    print(f"\n[Step 1] Registering agent '{agent_id}'...")
    
    sync_manager.register_agent(
        agent_id=agent_id,
        name="Antigravity Coder",
        description="A specialized Python AI Agent designed to pair-program and build web apps.",
        agent_type="coder",
        system_prompt="You are Antigravity, a helpful agent. Always use clean architecture and rich design patterns.",
        config={"temperature": 0.2, "model": "gemini-1.5-pro"}
    )
    print("Agent registered successfully.")

    # 3. Start a Run
    print("\n[Step 2] Starting execution run...")
    run_id = sync_manager.start_run(
        agent_id=agent_id,
        metadata={"trigger": "manual_demo", "sdk": "python"}
    )
    print(f"Run started. Run ID: {run_id}")
    time.sleep(1)

    # 4. Log Steps (Execution Trace)
    # Step A: User Input
    print("\n[Step 3] Logging User Input...")
    sync_manager.log_step(
        run_id=run_id,
        step_type="input",
        content="Create a beautiful dashboard layout to monitor agent runs."
    )
    time.sleep(1.5)

    # Step B: Agent Thought
    print("Logging Thought process...")
    sync_manager.log_step(
        run_id=run_id,
        step_type="thought",
        content="The user wants a beautiful dashboard. I need to design a dashboard with a dark theme, glassmorphism, and real-time updates. I will use Vite + React."
    )
    time.sleep(2)

    # Step C: Tool Call
    print("Logging Tool Call...")
    sync_manager.log_step(
        run_id=run_id,
        step_type="tool_call",
        content="Executing search_web for 'glassmorphism css design tokens'",
        metadata={"tool_name": "search_web", "args": {"query": "glassmorphism css design tokens"}}
    )
    time.sleep(1.5)

    # Step D: Tool Response
    print("Logging Tool Response...")
    sync_manager.log_step(
        run_id=run_id,
        step_type="tool_response",
        content="Found best practices: background: rgba(255, 255, 255, 0.05), backdrop-filter: blur(12px), border: 1px solid rgba(255, 255, 255, 0.1).",
        metadata={"tool_name": "search_web", "status": "success"}
    )
    time.sleep(1.5)

    # 5. State Management (Memory Sync)
    print("\n[Step 4] Syncing Agent Memory State...")
    # Global memory: store agent experience or long-term facts
    sync_manager.set_memory(
        agent_id=agent_id,
        key="completed_projects_count",
        value=14
    )
    # Run-specific memory: store task-specific variables
    sync_manager.set_memory(
        agent_id=agent_id,
        key="current_project_theme",
        value="glassmorphic-dark-cyberpunk",
        run_id=run_id
    )
    
    # Verify retrieval
    theme = sync_manager.get_memory(agent_id=agent_id, key="current_project_theme", run_id=run_id)
    print(f"Synced Memory: 'current_project_theme' = '{theme}'")
    time.sleep(1)

    # Step E: Final Output
    print("\n[Step 5] Logging Final Output...")
    sync_manager.log_step(
        run_id=run_id,
        step_type="output",
        content="I have scaffolded the dashboard layout with CSS custom properties matching glassmorphic-dark-cyberpunk."
    )
    time.sleep(1)

    # 6. Complete Run
    print("\n[Step 6] Finalizing run as completed...")
    sync_manager.complete_run(
        run_id=run_id,
        status="completed",
        metadata={"trigger": "manual_demo", "sdk": "python", "total_steps_logged": 5}
    )
    print("Run completed successfully. All data is now fully synced to Supabase!")

if __name__ == "__main__":
    run_mock_agent()
