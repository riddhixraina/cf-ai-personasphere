// Core types for PersonaSphere

export interface Persona {
  persona_id: string;
  name: string;
  description?: string;
  traits?: string;
  vector_space: string;
  created_at: string;
  metadata?: string;
}

export interface CreatePersonaRequest {
  name: string;
  description?: string;
  traits?: string;
  metadata?: Record<string, any>;
}

export interface Interaction {
  interaction_id: string;
  source_persona: string;
  target_persona?: string;
  topic?: string;
  sentiment?: number;
  context_refs?: string;
  vector_ref?: string;
  timestamp: string;
  user_id?: string;
}

export interface Conversation {
  conversation_id: string;
  persona_id: string;
  user_id?: string;
  title?: string;
  summary_ref?: string;
  created_at: string;
}

export interface Message {
  message_id: string;
  conversation_id: string;
  sender_type: 'user' | 'persona';
  sender_id: string;
  content: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface Job {
  job_id: string;
  job_type: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  payload: string;
  run_at: string;
  attempts: number;
  last_error?: string;
  created_at: string;
}

export interface PersonaRelationship {
  source_id: string;
  target_id: string;
  interaction_count: number;
  last_interaction: string;
  topics: string[];
  avg_sentiment: number;
}

export interface NetworkGraph {
  nodes: Array<{
    id: string;
    name: string;
    description?: string;
    traits?: string;
    interaction_count: number;
  }>;
  edges: Array<{
    source: string;
    target: string;
    weight: number;
    topics: string[];
    sentiment: number;
  }>;
}

export interface EmbeddingRef {
  vector_id: string;
  reference_type: 'persona' | 'interaction' | 'conversation';
  reference_id: string;
  created_at: string;
}

export interface AIResponse {
  content: string;
  metadata?: {
    sentiment?: number;
    topics?: string[];
    reasoning?: string;
  };
}

