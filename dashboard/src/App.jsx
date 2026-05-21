import React, { useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import { 
  Brain, 
  Terminal, 
  Cpu, 
  Settings, 
  Play, 
  CheckCircle, 
  XCircle, 
  Pause, 
  AlertCircle, 
  Activity, 
  Database, 
  Clock, 
  Key, 
  RefreshCw,
  Plus,
  Trash2,
  Code,
  User,
  ExternalLink
} from 'lucide-react';
import './App.css';

function App() {
  // Supabase Configuration
  const [supabaseUrl, setSupabaseUrl] = useState(
    import.meta.env.VITE_SUPABASE_URL || localStorage.getItem('agent_sync_supabase_url') || ''
  );
  const [supabaseKey, setSupabaseKey] = useState(
    import.meta.env.VITE_SUPABASE_ANON_KEY || localStorage.getItem('agent_sync_supabase_key') || ''
  );
  const [isConfigured, setIsConfigured] = useState(false);
  const [supabaseClient, setSupabaseClient] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Schema state
  const [agents, setAgents] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState('');
  const [runs, setRuns] = useState([]);
  const [selectedRunId, setSelectedRunId] = useState('');
  const [steps, setSteps] = useState([]);
  const [memory, setMemory] = useState([]);

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [mockPrompt, setMockPrompt] = useState('Build a clean microservice configuration');
  
  // Ref for scrolling timeline
  const timelineEndRef = useRef(null);

  // Initialize Supabase Client
  useEffect(() => {
    if (supabaseUrl && supabaseKey) {
      try {
        const client = createClient(supabaseUrl, supabaseKey);
        setSupabaseClient(client);
        setIsConfigured(true);
        // Verify connection by fetching agents
        checkConnection(client);
      } catch (err) {
        console.error('Failed to initialize Supabase client:', err);
        setIsConfigured(false);
      }
    }
  }, [supabaseUrl, supabaseKey]);

  // Check connection to database
  const checkConnection = async (client) => {
    setIsLoading(true);
    try {
      const { data, error } = await client.from('agents').select('*').limit(1);
      if (error) throw error;
      setIsConnected(true);
      fetchAgents(client);
    } catch (err) {
      console.error('Supabase connection check failed:', err);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch agents list
  const fetchAgents = async (client) => {
    const { data, error } = await client.from('agents').select('*').order('name');
    if (!error && data) {
      setAgents(data);
      if (data.length > 0 && !selectedAgentId) {
        setSelectedAgentId(data[0].id);
      }
    }
  };

  // Fetch runs when selected agent changes
  useEffect(() => {
    if (supabaseClient && isConnected && selectedAgentId) {
      fetchRuns();
      fetchMemory();
    }
  }, [selectedAgentId, supabaseClient, isConnected]);

  const fetchRuns = async () => {
    const { data, error } = await supabaseClient
      .from('agent_runs')
      .select('*')
      .eq('agent_id', selectedAgentId)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRuns(data);
      if (data.length > 0) {
        setSelectedRunId(data[0].id);
      } else {
        setSelectedRunId('');
        setSteps([]);
      }
    }
  };

  const fetchMemory = async () => {
    const { data, error } = await supabaseClient
      .from('agent_memory')
      .select('*')
      .eq('agent_id', selectedAgentId);

    if (!error && data) {
      setMemory(data);
    }
  };

  // Fetch steps when selected run changes
  useEffect(() => {
    if (supabaseClient && isConnected && selectedRunId) {
      fetchSteps();
    } else {
      setSteps([]);
    }
  }, [selectedRunId, supabaseClient, isConnected]);

  const fetchSteps = async () => {
    const { data, error } = await supabaseClient
      .from('agent_steps')
      .select('*')
      .eq('run_id', selectedRunId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      setSteps(data);
    }
  };

  // Setup Real-time Subscriptions
  useEffect(() => {
    if (!supabaseClient || !isConnected) return;

    // Subscription for new runs and run updates
    const runsSubscription = supabaseClient
      .channel('runs-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'agent_runs',
        filter: `agent_id=eq.${selectedAgentId}`
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setRuns(prev => [payload.new, ...prev]);
          setSelectedRunId(payload.new.id);
        } else if (payload.eventType === 'UPDATE') {
          setRuns(prev => prev.map(run => run.id === payload.new.id ? payload.new : run));
        } else if (payload.eventType === 'DELETE') {
          setRuns(prev => prev.filter(run => run.id !== payload.old.id));
        }
      })
      .subscribe();

    // Subscription for new steps
    const stepsSubscription = supabaseClient
      .channel('steps-changes')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'agent_steps'
      }, (payload) => {
        if (payload.new.run_id === selectedRunId) {
          setSteps(prev => [...prev, payload.new]);
        }
      })
      .subscribe();

    // Subscription for memory changes
    const memorySubscription = supabaseClient
      .channel('memory-changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'agent_memory',
        filter: `agent_id=eq.${selectedAgentId}`
      }, (payload) => {
        if (payload.eventType === 'INSERT') {
          setMemory(prev => [...prev, payload.new]);
        } else if (payload.eventType === 'UPDATE') {
          setMemory(prev => prev.map(item => item.id === payload.new.id ? payload.new : item));
        } else if (payload.eventType === 'DELETE') {
          setMemory(prev => prev.filter(item => item.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => {
      supabaseClient.removeChannel(runsSubscription);
      supabaseClient.removeChannel(stepsSubscription);
      supabaseClient.removeChannel(memorySubscription);
    };
  }, [supabaseClient, isConnected, selectedAgentId, selectedRunId]);

  // Scroll to bottom of timeline when steps change
  useEffect(() => {
    if (timelineEndRef.current) {
      timelineEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [steps]);

  // Save Supabase credentials from local form
  const handleConfigSubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target);
    const url = data.get('url');
    const key = data.get('key');
    
    localStorage.setItem('agent_sync_supabase_url', url);
    localStorage.setItem('agent_sync_supabase_key', key);
    
    setSupabaseUrl(url);
    setSupabaseKey(key);
  };

  const handleDisconnect = () => {
    localStorage.removeItem('agent_sync_supabase_url');
    localStorage.removeItem('agent_sync_supabase_key');
    setSupabaseUrl('');
    setSupabaseKey('');
    setIsConfigured(false);
    setIsConnected(false);
    setSupabaseClient(null);
  };

  // Mock Agent Simulation Loop
  const startSimulation = async () => {
    if (isSimulating || !supabaseClient || !selectedAgentId) return;
    setIsSimulating(true);
    
    try {
      // 1. Create a Run ID
      const newRunId = crypto.randomUUID();
      
      // 2. Insert new run into Supabase
      const { error: runErr } = await supabaseClient.from('agent_runs').insert({
        id: newRunId,
        agent_id: selectedAgentId,
        status: 'running',
        metadata: { trigger: 'dashboard_simulator', prompt: mockPrompt }
      });
      if (runErr) throw runErr;

      setSelectedRunId(newRunId);

      // Helper function to log steps
      const logMockStep = async (type, content, metadata = {}) => {
        await supabaseClient.from('agent_steps').insert({
          run_id: newRunId,
          type,
          content,
          metadata
        });
        await new Promise(r => setTimeout(r, 1500));
      };

      // Helper function to set memory
      const setMockMemory = async (key, value, isGlobal = false) => {
        const payload = {
          agent_id: selectedAgentId,
          key,
          value
        };
        if (!isGlobal) {
          payload.run_id = newRunId;
        }
        await supabaseClient.from('agent_memory').upsert(payload, {
          onConflict: isGlobal ? 'agent_id,key' : 'agent_id,run_id,key'
        });
      };

      // --- SIMULATED LOOP ---
      // A. Input Step
      await logMockStep('input', mockPrompt);

      // B. Thought Step
      await logMockStep('thought', 'Parsing instructions. Determining variables and database connection parameters.');
      await setMockMemory('target_db', 'postgresql');

      // C. Tool Call Step
      await logMockStep('tool_call', 'Calling get_db_schema for active schema config', {
        tool_name: 'get_db_schema',
        args: { database: 'supabase' }
      });

      // D. Tool Response Step
      await logMockStep('tool_response', 'Database schema contains tables: agents, agent_runs, agent_steps, agent_memory.', {
        tool_name: 'get_db_schema',
        status: 'success'
      });

      // E. Thought Step
      await logMockStep('thought', 'Tables verified. Generating script logic utilizing the connection URL.');

      // F. Memory Update
      await setMockMemory('schema_verified', true);
      await setMockMemory('active_step', 'generating_code');
      await setMockMemory('runs_counter', (memory.find(m => m.key === 'runs_counter')?.value || 0) + 1, true);

      // G. Output Step
      await logMockStep('output', `Here is the setup script:\n\n\`\`\`javascript\nconst client = createClient(url, key);\nawait client.from('agent_runs').insert({ ... });\n\`\`\`\n\nScaffold generated successfully.`);

      // H. Update Run to Completed
      await supabaseClient.from('agent_runs')
        .update({ status: 'completed', completed_at: new Date().toISOString() })
        .eq('id', newRunId);

      // Refresh runs lists
      fetchRuns();
      fetchMemory();
    } catch (err) {
      console.error('Simulation failed:', err);
      alert('Simulation failed. Check console or verify your database table permissions.');
    } finally {
      setIsSimulating(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running':
        return <Activity className="w-4 h-4 animate-pulse-green" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case 'paused':
        return <Pause className="w-4 h-4 text-amber-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Clock className="w-4 h-4 text-zinc-500" />;
    }
  };

  const getStepIcon = (type) => {
    switch (type) {
      case 'input':
        return <User className="w-4 h-4" />;
      case 'thought':
        return <Brain className="w-4 h-4" />;
      case 'tool_call':
        return <Cpu className="w-4 h-4" />;
      case 'tool_response':
        return <Terminal className="w-4 h-4" />;
      case 'output':
        return <Code className="w-4 h-4" />;
      case 'error':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Terminal className="w-4 h-4" />;
    }
  };

  // Helper to format date
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div className="dashboard-container">
      {/* 1. SETUP OVERLAY (Credential configuration) */}
      {!isConfigured && (
        <div className="setup-overlay">
          <div className="glass-panel setup-card">
            <div>
              <div className="brand-section" style={{ marginBottom: '8px' }}>
                <Brain className="brand-icon w-8 h-8" />
                <h1 className="brand-title gradient-text">Agent Sync Controller</h1>
              </div>
              <p className="setup-desc">
                Welcome to the Agent Sync controller dashboard. Set your Supabase API credentials to begin tracking real-time status and memory of your AI Agents.
              </p>
            </div>
            
            <form onSubmit={handleConfigSubmit} className="setup-form">
              <div className="form-group">
                <label htmlFor="url">Supabase Project URL</label>
                <input 
                  type="url" 
                  id="url"
                  name="url" 
                  className="control-input" 
                  placeholder="https://your-project.supabase.co" 
                  required
                  defaultValue={supabaseUrl}
                />
              </div>
              <div className="form-group">
                <label htmlFor="key">Supabase Anon Key or Service Role Key</label>
                <input 
                  type="password" 
                  id="key"
                  name="key" 
                  className="control-input" 
                  placeholder="eyJhbGciOi..." 
                  required
                  defaultValue={supabaseKey}
                />
              </div>
              <button type="submit" className="control-btn" style={{ marginTop: '8px' }}>
                <Database className="w-4 h-4" /> Connect Database
              </button>
            </form>

            <div className="setup-footer-info">
              Credentials are saved only in your local browser storage (<span style={{ fontFamily: 'monospace' }}>localStorage</span>). No backend logs or stores them.
            </div>
          </div>
        </div>
      )}

      {/* 2. MAIN HEADER */}
      <header className="dashboard-header">
        <div className="brand-section">
          <Brain className="brand-icon w-6 h-6 animate-pulse-violet" />
          <h1 className="brand-title gradient-text-accent">Agent Sync // Controller</h1>
        </div>
        
        <div className="connection-status">
          {isConnected ? (
            <>
              <span className="status-dot running"></span>
              <span>Connected to Supabase</span>
              <button 
                onClick={handleDisconnect} 
                className="control-btn" 
                style={{ padding: '4px 10px', fontSize: '0.75rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }}
              >
                Disconnect
              </button>
            </>
          ) : (
            <>
              <span className="status-dot failed"></span>
              <span>Disconnected / Error</span>
              <button onClick={() => checkConnection(supabaseClient)} className="control-btn" style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                Retry
              </button>
            </>
          )}
        </div>
      </header>

      {/* 3. MAIN DASHBOARD SPLIT VIEW */}
      {isConfigured && (
        <main className="dashboard-main">
          {/* COLUMN A: AGENTS & RUNS LIST */}
          <section className="sidebar">
            <div className="column-header">
              <h2><Cpu className="w-4 h-4" /> Agent Profiles</h2>
            </div>
            <div className="column-content">
              {agents.map(agent => (
                <div 
                  key={agent.id} 
                  className={`agent-selector-card ${selectedAgentId === agent.id ? 'active' : ''}`}
                  onClick={() => setSelectedAgentId(agent.id)}
                >
                  <h3 style={{ fontSize: '0.95rem', marginBottom: '4px' }}>{agent.name}</h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{agent.description}</p>
                  <div style={{ marginTop: '8px', display: 'flex', gap: '6px' }}>
                    <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: '4px' }}>
                      TYPE: {agent.type.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}

              <div style={{ marginTop: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em' }}>Execution Runs</h4>
                <div className="runs-list">
                  {runs.map(run => (
                    <div 
                      key={run.id}
                      className={`run-card ${selectedRunId === run.id ? 'active' : ''}`}
                      onClick={() => setSelectedRunId(run.id)}
                    >
                      <div className="run-card-header">
                        <span className={`status-badge ${run.status}`}>
                          {getStatusIcon(run.status)}
                          <span style={{ marginLeft: '4px' }}>{run.status}</span>
                        </span>
                        <span className="run-time">{formatDate(run.created_at)}</span>
                      </div>
                      <div className="run-id">ID: {run.id}</div>
                    </div>
                  ))}
                  {runs.length === 0 && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: '20px' }}>
                      No execution runs found.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* COLUMN B: WORKSPACE TIMELINE */}
          <section className="workspace">
            <div className="column-header">
              <h2><Terminal className="w-4 h-4" /> Step Execution Trace</h2>
              {selectedRunId && (
                <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  RUN_ID: {selectedRunId}
                </span>
              )}
            </div>
            
            <div className="column-content" style={{ paddingBottom: '40px' }}>
              <div className="timeline-list">
                {steps.map(step => (
                  <div key={step.id} className={`step-card ${step.type}`}>
                    <div className="step-icon-wrapper">
                      {getStepIcon(step.type)}
                    </div>
                    <div className="step-details">
                      <div className="step-header">
                        <span className="step-title-text">{step.type}</span>
                        <span className="step-time">{formatDate(step.created_at)}</span>
                      </div>
                      <div className="step-content">
                        {step.content}
                      </div>
                      {step.metadata && Object.keys(step.metadata).length > 0 && (
                        <pre className="step-meta-pre">
                          {JSON.stringify(step.metadata, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                ))}

                {steps.length === 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '40px 0', color: 'var(--text-muted)' }}>
                    <Activity className="w-8 h-8 animate-spin-slow" style={{ marginBottom: '12px', color: 'var(--border-color)' }} />
                    <p style={{ fontSize: '0.9rem' }}>Awaiting execution trace data...</p>
                    <p style={{ fontSize: '0.8rem', marginTop: '6px' }}>Run a client script or trigger a simulation to generate logs.</p>
                  </div>
                )}
                
                <div ref={timelineEndRef} />
              </div>
            </div>
          </section>

          {/* COLUMN C: MEMORY INSPECT & SIMULATOR */}
          <section className="right-sidebar">
            <div className="column-header">
              <h2><Brain className="w-4 h-4" /> State Memory</h2>
            </div>
            <div className="column-content">
              {/* Simulator Card */}
              <div className="glass-panel control-card" style={{ background: 'rgba(139, 92, 246, 0.03)' }}>
                <h3 style={{ fontSize: '0.9rem', color: '#a78bfa', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Play className="w-4 h-4" /> Agent Simulator
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  Trigger a mock agent execution directly in Supabase to test your real-time listener updates.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                  <input 
                    type="text" 
                    value={mockPrompt}
                    onChange={(e) => setMockPrompt(e.target.value)}
                    className="control-input"
                    placeholder="Enter simulation task..."
                    disabled={isSimulating}
                  />
                  <button 
                    onClick={startSimulation} 
                    className="control-btn"
                    disabled={isSimulating || !isConnected}
                  >
                    {isSimulating ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Simulating...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Run Simulation
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Memory Key-Value Store */}
              <div style={{ marginTop: '10px' }}>
                <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: '12px' }}>
                  Key-Value Variables ({memory.length})
                </h4>
                
                <div className="memory-grid">
                  {memory.map(item => (
                    <div key={item.id} className="memory-item">
                      <div className="memory-header">
                        <span className="memory-key">{item.key}</span>
                        <span className={`memory-scope ${item.run_id ? 'run' : 'global'}`}>
                          {item.run_id ? 'Run Scope' : 'Global'}
                        </span>
                      </div>
                      <div className="memory-value">
                        {typeof item.value === 'object' ? JSON.stringify(item.value, null, 2) : String(item.value)}
                      </div>
                    </div>
                  ))}

                  {memory.length === 0 && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: '20px' }}>
                      No memory states synced yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
