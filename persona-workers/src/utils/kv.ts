import type { KVNamespace } from '@cloudflare/workers-types';

export class KVService {
  constructor(
    private personaStates: KVNamespace,
    private sessionStates: KVNamespace
  ) {}

  // Persona state operations
  async getPersonaState(persona_id: string): Promise<any | null> {
    const data = await this.personaStates.get(persona_id, 'json');
    return data;
  }

  async setPersonaState(persona_id: string, state: any, ttl?: number): Promise<void> {
    const options: { expirationTtl?: number } = {};
    if (ttl) options.expirationTtl = ttl;

    await this.personaStates.put(persona_id, JSON.stringify(state), options);
  }

  async deletePersonaState(persona_id: string): Promise<void> {
    await this.personaStates.delete(persona_id);
  }

  // Session state operations
  async getSessionState(session_id: string): Promise<any | null> {
    const data = await this.sessionStates.get(session_id, 'json');
    return data;
  }

  async setSessionState(session_id: string, state: any, ttl = 3600): Promise<void> {
    await this.sessionStates.put(session_id, JSON.stringify(state), { expirationTtl: ttl });
  }

  async deleteSessionState(session_id: string): Promise<void> {
    await this.sessionStates.delete(session_id);
  }

  // Conversation state (active conversations)
  async getConversationState(conversation_id: string): Promise<any | null> {
    return await this.getSessionState(`conv:${conversation_id}`);
  }

  async setConversationState(conversation_id: string, state: any): Promise<void> {
    await this.setSessionState(`conv:${conversation_id}`, state, 7200); // 2 hours
  }

  // Active persona-to-persona interaction state
  async getInteractionState(interaction_id: string): Promise<any | null> {
    return await this.getSessionState(`interaction:${interaction_id}`);
  }

  async setInteractionState(interaction_id: string, state: any): Promise<void> {
    await this.setSessionState(`interaction:${interaction_id}`, state, 1800); // 30 minutes
  }
}

