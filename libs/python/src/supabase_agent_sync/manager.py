import os
import uuid
from datetime import datetime
from typing import Dict, Any, Optional
from supabase import create_client, Client

class AgentSyncManager:
    """
    Manager for syncing AI Agent execution status, tracing logs, and memory variables
    to a Supabase/PostgreSQL backend database.
    """
    def __init__(self, supabase_url: Optional[str] = None, supabase_key: Optional[str] = None):
        # Fallback to environment variables if not provided
        self.url = supabase_url or os.environ.get("SUPABASE_URL")
        self.key = supabase_key or os.environ.get("SUPABASE_KEY")
        
        if not self.url or not self.key:
            raise ValueError(
                "Supabase URL and Key must be provided either via arguments or "
                "SUPABASE_URL and SUPABASE_KEY environment variables."
            )
            
        self.client: Client = create_client(self.url, self.key)

    def register_agent(
        self,
        agent_id: str,
        name: str,
        description: Optional[str] = None,
        agent_type: str = "general",
        system_prompt: Optional[str] = None,
        config: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Upserts an agent definition in the database.
        """
        data = {
            "id": agent_id,
            "name": name,
            "description": description,
            "type": agent_type,
            "system_prompt": system_prompt,
            "config": config or {}
        }
        
        response = self.client.table("agents").upsert(data).execute()
        return response.data[0] if response.data else {}

    def start_run(
        self,
        agent_id: str,
        run_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Creates a new agent run (session) in the database with status 'running'.
        Returns the run ID.
        """
        # Generate UUID if not provided
        active_run_id = run_id or str(uuid.uuid4())
        
        data = {
            "id": active_run_id,
            "agent_id": agent_id,
            "status": "running",
            "metadata": metadata or {},
            "created_at": datetime.utcnow().isoformat()
        }
        
        self.client.table("agent_runs").insert(data).execute()
        return active_run_id

    def log_step(
        self,
        run_id: str,
        step_type: str,
        content: str,
        metadata: Optional[Dict[str, Any]] = None
    ) -> str:
        """
        Logs a specific action or event (thought, tool use, message) in the execution flow.
        Returns the step ID.
        """
        step_id = str(uuid.uuid4())
        
        data = {
            "id": step_id,
            "run_id": run_id,
            "type": step_type, # e.g., 'input', 'thought', 'tool_call', 'tool_response', 'output', 'error'
            "content": content,
            "metadata": metadata or {},
            "created_at": datetime.utcnow().isoformat()
        }
        
        self.client.table("agent_steps").insert(data).execute()
        return step_id

    def set_memory(
        self,
        agent_id: str,
        key: str,
        value: Any,
        run_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sets a persistent state variable in the key-value memory store.
        Memory can be global to the agent (run_id=None) or scoped to a specific run.
        """
        data = {
            "agent_id": agent_id,
            "key": key,
            "value": value,
            "updated_at": datetime.utcnow().isoformat()
        }
        
        if run_id:
            data["run_id"] = run_id
            
        # We perform an upsert. Note: unique constraint rules handle global vs run-specific keys.
        response = self.client.table("agent_memory").upsert(data, on_conflict="agent_id,run_id,key" if run_id else "agent_id,key").execute()
        return response.data[0] if response.data else {}

    def get_memory(
        self,
        agent_id: str,
        key: str,
        run_id: Optional[str] = None
    ) -> Optional[Any]:
        """
        Retrieves a persistent memory variable. Looks for run-scoped key first, falls back to global.
        """
        # Try finding run-specific memory first if run_id is supplied
        if run_id:
            res = self.client.table("agent_memory")\
                .select("value")\
                .eq("agent_id", agent_id)\
                .eq("run_id", run_id)\
                .eq("key", key)\
                .execute()
            if res.data:
                return res.data[0]["value"]

        # Fallback to global memory
        res = self.client.table("agent_memory")\
            .select("value")\
            .eq("agent_id", agent_id)\
            .is_("run_id", "null")\
            .eq("key", key)\
            .execute()
            
        return res.data[0]["value"] if res.data else None

    def complete_run(
        self,
        run_id: str,
        status: str = "completed",
        metadata: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        Finalizes an execution run, updating the status and setting completed_at timestamp.
        """
        data = {
            "status": status,
            "completed_at": datetime.utcnow().isoformat()
        }
        
        if metadata:
            # We can merge metadata if we want, but simple override is standard
            data["metadata"] = metadata
            
        response = self.client.table("agent_runs").update(data).eq("id", run_id).execute()
        return response.data[0] if response.data else {}
