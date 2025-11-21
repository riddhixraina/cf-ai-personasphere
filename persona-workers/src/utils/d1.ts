import type { D1Database } from '@cloudflare/workers-types';
import type { Persona, Interaction, Conversation, Job, Message, PersonaRelationship } from '../types';

export class D1Service {
  constructor(private db: D1Database) {}

  // Persona operations
  async createPersona(persona: Omit<Persona, 'created_at'>): Promise<Persona> {
    const result = await this.db
      .prepare(
        `INSERT INTO personas (persona_id, name, description, traits, vector_space, metadata)
         VALUES (?, ?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(
        persona.persona_id,
        persona.name,
        persona.description || null,
        persona.traits || null,
        persona.vector_space,
        persona.metadata ? JSON.stringify(persona.metadata) : null
      )
      .first<Persona>();

    if (!result) throw new Error('Failed to create persona');
    return result;
  }

  async getPersona(persona_id: string): Promise<Persona | null> {
    return await this.db
      .prepare('SELECT * FROM personas WHERE persona_id = ?')
      .bind(persona_id)
      .first<Persona>();
  }

  async listPersonas(limit = 100, offset = 0): Promise<Persona[]> {
    const result = await this.db
      .prepare('SELECT * FROM personas ORDER BY created_at DESC LIMIT ? OFFSET ?')
      .bind(limit, offset)
      .all<Persona>();

    return result.results || [];
  }

  async updatePersona(persona_id: string, updates: Partial<Persona>): Promise<Persona | null> {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.traits !== undefined) {
      fields.push('traits = ?');
      values.push(updates.traits);
    }
    if (updates.metadata) {
      fields.push('metadata = ?');
      values.push(JSON.stringify(updates.metadata));
    }

    if (fields.length === 0) return await this.getPersona(persona_id);

    values.push(persona_id);

    const result = await this.db
      .prepare(`UPDATE personas SET ${fields.join(', ')} WHERE persona_id = ? RETURNING *`)
      .bind(...values)
      .first<Persona>();

    return result || null;
  }

  // Interaction operations
  async createInteraction(interaction: Omit<Interaction, 'timestamp'>): Promise<Interaction> {
    const result = await this.db
      .prepare(
        `INSERT INTO interactions (interaction_id, source_persona, target_persona, topic, sentiment, context_refs, vector_ref, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(
        interaction.interaction_id,
        interaction.source_persona,
        interaction.target_persona || null,
        interaction.topic || null,
        interaction.sentiment || null,
        interaction.context_refs || null,
        interaction.vector_ref || null,
        interaction.user_id || null
      )
      .first<Interaction>();

    if (!result) throw new Error('Failed to create interaction');
    return result;
  }

  async getPersonaInteractions(persona_id: string, limit = 50): Promise<Interaction[]> {
    const result = await this.db
      .prepare(
        `SELECT * FROM interactions 
         WHERE source_persona = ? OR target_persona = ?
         ORDER BY timestamp DESC
         LIMIT ?`
      )
      .bind(persona_id, persona_id, limit)
      .all<Interaction>();

    return result.results || [];
  }

  async getPersonaRelationships(persona_id: string): Promise<PersonaRelationship[]> {
    const result = await this.db
      .prepare(
        `SELECT 
          COALESCE(target_persona, 'user') as target_id,
          COUNT(*) as interaction_count,
          MAX(timestamp) as last_interaction,
          GROUP_CONCAT(DISTINCT topic) as topics,
          AVG(sentiment) as avg_sentiment
         FROM interactions
         WHERE source_persona = ?
         GROUP BY target_id
         ORDER BY interaction_count DESC`
      )
      .bind(persona_id)
      .all<any>();

    return (result.results || []).map((row: any) => ({
      source_id: persona_id,
      target_id: row.target_id,
      interaction_count: row.interaction_count,
      last_interaction: row.last_interaction,
      topics: row.topics ? row.topics.split(',') : [],
      avg_sentiment: row.avg_sentiment || 0,
    }));
  }

  // Conversation operations
  async createConversation(conversation: Omit<Conversation, 'created_at'>): Promise<Conversation> {
    const result = await this.db
      .prepare(
        `INSERT INTO conversations (conversation_id, persona_id, user_id, title, summary_ref)
         VALUES (?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(
        conversation.conversation_id,
        conversation.persona_id,
        conversation.user_id || null,
        conversation.title || null,
        conversation.summary_ref || null
      )
      .first<Conversation>();

    if (!result) throw new Error('Failed to create conversation');
    return result;
  }

  async getConversation(conversation_id: string): Promise<Conversation | null> {
    return await this.db
      .prepare('SELECT * FROM conversations WHERE conversation_id = ?')
      .bind(conversation_id)
      .first<Conversation>();
  }

  async getUserConversations(user_id: string, limit = 50): Promise<Conversation[]> {
    const result = await this.db
      .prepare(
        `SELECT * FROM conversations 
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .bind(user_id, limit)
      .all<Conversation>();

    return result.results || [];
  }

  async getPersonaConversations(persona_id: string, limit = 50): Promise<Conversation[]> {
    const result = await this.db
      .prepare(
        `SELECT * FROM conversations 
         WHERE persona_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
      )
      .bind(persona_id, limit)
      .all<Conversation>();

    return result.results || [];
  }

  // Job operations
  async createJob(job: Omit<Job, 'created_at' | 'attempts'>): Promise<Job> {
    const result = await this.db
      .prepare(
        `INSERT INTO jobs (job_id, job_type, status, payload, run_at)
         VALUES (?, ?, ?, ?, ?)
         RETURNING *`
      )
      .bind(
        job.job_id,
        job.job_type,
        job.status || 'pending',
        job.payload,
        job.run_at || new Date().toISOString()
      )
      .first<Job>();

    if (!result) throw new Error('Failed to create job');
    return result;
  }

  async getJob(job_id: string): Promise<Job | null> {
    return await this.db
      .prepare('SELECT * FROM jobs WHERE job_id = ?')
      .bind(job_id)
      .first<Job>();
  }

  async getPendingJobs(limit = 10): Promise<Job[]> {
    const result = await this.db
      .prepare(
        `SELECT * FROM jobs 
         WHERE status = 'pending' AND run_at <= datetime('now')
         ORDER BY run_at ASC
         LIMIT ?`
      )
      .bind(limit)
      .all<Job>();

    return result.results || [];
  }

  async updateJobStatus(job_id: string, status: Job['status'], error?: string): Promise<void> {
    await this.db
      .prepare(
        `UPDATE jobs 
         SET status = ?, last_error = ?, attempts = attempts + 1
         WHERE job_id = ?`
      )
      .bind(status, error || null, job_id)
      .run();
  }

  // Network graph operations
  async getNetworkGraph(): Promise<{ nodes: any[]; edges: any[] }> {
    // Get all personas
    const personas = await this.listPersonas(1000);

    // Get all interactions
    const interactionsResult = await this.db
      .prepare(
        `SELECT 
          source_persona,
          target_persona,
          COUNT(*) as interaction_count,
          GROUP_CONCAT(DISTINCT topic) as topics,
          AVG(sentiment) as avg_sentiment
         FROM interactions
         WHERE target_persona IS NOT NULL
         GROUP BY source_persona, target_persona`
      )
      .all<any>();

    const nodes = personas.map((p) => ({
      id: p.persona_id,
      name: p.name,
      description: p.description,
      traits: p.traits,
      interaction_count: 0, // Will be calculated
    }));

    const edges = (interactionsResult.results || []).map((row: any) => ({
      source: row.source_persona,
      target: row.target_persona,
      weight: Number(row.interaction_count) || 1,
      topics: row.topics ? (typeof row.topics === 'string' ? row.topics.split(',') : []) : [],
      sentiment: Number(row.avg_sentiment) || 0,
    }));

    // Update node interaction counts
    const interactionCounts = await this.db
      .prepare(
        `SELECT persona_id, COUNT(*) as count
         FROM (
           SELECT source_persona as persona_id FROM interactions
           UNION ALL
           SELECT target_persona as persona_id FROM interactions WHERE target_persona IS NOT NULL
         )
         GROUP BY persona_id`
      )
      .all<any>();

    const countsMap = new Map(
      (interactionCounts.results || []).map((r: any) => [r.persona_id, r.count])
    );

    nodes.forEach((node) => {
      node.interaction_count = countsMap.get(node.id) || 0;
    });

    return { nodes, edges };
  }
}

