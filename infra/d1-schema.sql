-- Personas table stores persona metadata and visualization attributes
CREATE TABLE IF NOT EXISTS personas (
  persona_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  traits TEXT,
  vector_space TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  metadata TEXT
);

CREATE INDEX IF NOT EXISTS idx_personas_name ON personas(name);

-- Interaction log captures conversations and cross-persona edges
CREATE TABLE IF NOT EXISTS interactions (
  interaction_id TEXT PRIMARY KEY,
  source_persona TEXT NOT NULL REFERENCES personas(persona_id),
  target_persona TEXT REFERENCES personas(persona_id),
  topic TEXT,
  sentiment REAL,
  context_refs TEXT,
  vector_ref TEXT,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_interactions_source ON interactions(source_persona);
CREATE INDEX IF NOT EXISTS idx_interactions_target ON interactions(target_persona);
CREATE INDEX IF NOT EXISTS idx_interactions_topic ON interactions(topic);

-- Embedding reference map back to vector store identifiers
CREATE TABLE IF NOT EXISTS embedding_refs (
  vector_id TEXT PRIMARY KEY,
  reference_type TEXT NOT NULL,
  reference_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_embedding_refs_reference ON embedding_refs(reference_id);

-- Conversation tracking for user sessions
CREATE TABLE IF NOT EXISTS conversations (
  conversation_id TEXT PRIMARY KEY,
  persona_id TEXT NOT NULL REFERENCES personas(persona_id),
  user_id TEXT,
  title TEXT,
  summary_ref TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_conversations_persona ON conversations(persona_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id);

-- Background job queue (replacement for Cloudflare Queues on free plan)
CREATE TABLE IF NOT EXISTS jobs (
  job_id TEXT PRIMARY KEY,
  job_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  payload TEXT NOT NULL,
  run_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  attempts INTEGER DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_jobs_status_run_at ON jobs(status, run_at);
CREATE INDEX IF NOT EXISTS idx_jobs_type ON jobs(job_type);

-- Simple view for monitoring active personas
CREATE VIEW IF NOT EXISTS persona_activity AS
SELECT
  p.persona_id,
  p.name,
  COUNT(i.interaction_id) AS interaction_count,
  MAX(i.timestamp) AS last_interaction_at
FROM personas p
LEFT JOIN interactions i ON i.source_persona = p.persona_id
GROUP BY p.persona_id, p.name;


