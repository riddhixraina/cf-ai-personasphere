// API client for PersonaSphere

import { getApiUrl } from '../utils/api-url';

const API_BASE = getApiUrl();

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

export interface Conversation {
  conversation_id: string;
  persona_id: string;
  user_id?: string;
  title?: string;
  summary_ref?: string;
  created_at: string;
  messages?: Message[];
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

export interface Interaction {
  interaction_id: string;
  source_persona: string;
  target_persona?: string;
  topic?: string;
  sentiment?: number;
  context_refs?: string;
  timestamp: string;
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

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE) {
    this.baseUrl = baseUrl;
  }

  protected async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    console.log(`[API] ${options.method || 'GET'} ${url}`);
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    console.log(`[API] Response status: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.statusText }));
      console.error(`[API] Error:`, error);
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    // Handle empty responses (like DELETE)
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const text = await response.text();
      if (text) {
        return JSON.parse(text) as T;
      }
    }
    
    // Return undefined for empty responses (DELETE typically returns 200 with no body)
    return undefined as T;
  }

  // Personas
  async listPersonas(limit = 100, offset = 0): Promise<Persona[]> {
    return this.request<Persona[]>(`/api/personas?limit=${limit}&offset=${offset}`);
  }

  async getPersona(persona_id: string): Promise<Persona> {
    return this.request<Persona>(`/api/personas/${persona_id}`);
  }

  async createPersona(data: CreatePersonaRequest): Promise<Persona> {
    return this.request<Persona>('/api/personas', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updatePersona(persona_id: string, data: Partial<CreatePersonaRequest>): Promise<Persona> {
    return this.request<Persona>(`/api/personas/${persona_id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deletePersona(persona_id: string): Promise<void> {
    console.log(`[API] Deleting persona: ${persona_id}`);
    await this.request<void>(`/api/personas/${persona_id}`, {
      method: 'DELETE',
    });
    console.log(`[API] Persona deleted successfully`);
  }

  // Conversations
  async listConversations(user_id?: string, persona_id?: string): Promise<Conversation[]> {
    const params = new URLSearchParams();
    if (user_id) params.set('user_id', user_id);
    if (persona_id) params.set('persona_id', persona_id);
    return this.request<Conversation[]>(`/api/conversations?${params}`);
  }

  async getConversation(conversation_id: string): Promise<Conversation> {
    return this.request<Conversation>(`/api/conversations/${conversation_id}`);
  }

  async createConversation(data: {
    persona_id: string;
    user_id?: string;
    title?: string;
  }): Promise<Conversation> {
    return this.request<Conversation>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async sendMessage(
    conversation_id: string,
    content: string,
    user_id?: string
  ): Promise<{ user_message: Message; persona_message: Message }> {
    return this.request(`/api/conversations/${conversation_id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, user_id }),
    });
  }

  // Interactions
  async getPersonaInteractions(persona_id: string, limit = 50): Promise<Interaction[]> {
    return this.request<Interaction[]>(`/api/interactions?persona_id=${persona_id}&limit=${limit}`);
  }

  async triggerPersonaToPersona(data: {
    source_persona_id: string;
    target_persona_id: string;
    topic: string;
  }): Promise<{ job_id: string; status: string; message: string }> {
    return this.request('/api/interactions/persona-to-persona', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Network
  async getNetworkGraph(): Promise<NetworkGraph> {
    return this.request<NetworkGraph>('/api/network/graph');
  }

  async getNetworkStats(): Promise<{
    total_personas: number;
    total_interactions: number;
    active_personas: number;
    total_relationships: number;
  }> {
    return this.request('/api/network/stats');
  }

  // Health
  async healthCheck(): Promise<{ status: string; service: string }> {
    return this.request('/api/health');
  }

}

export const api = new ApiClient();

