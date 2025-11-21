import type { DurableObjectState, DurableObject, D1Database, Ai } from '@cloudflare/workers-types';

export interface InteractionCoordinatorEnv {
  PERSONA_D1: D1Database;
  AI: Ai;
  AI_GATEWAY_ENDPOINT?: string;
  AI_GATEWAY_TOKEN?: string;
}

/**
 * Durable Object for coordinating persona-to-persona interactions
 * Provides stateful coordination and workflow management
 */
export class InteractionCoordinator implements DurableObject {
  private state: DurableObjectState;
  private env: InteractionCoordinatorEnv;
  private interactionState: Map<string, any> = new Map();

  constructor(state: DurableObjectState, env: InteractionCoordinatorEnv) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      if (request.method === 'POST' && path === '/start-interaction') {
        return await this.handleStartInteraction(request);
      }

      if (request.method === 'GET' && path.startsWith('/status/')) {
        return await this.handleGetStatus(path);
      }

      if (request.method === 'POST' && path === '/continue-interaction') {
        return await this.handleContinueInteraction(request);
      }

      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: 'Internal server error',
          message: error instanceof Error ? error.message : 'Unknown error',
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }
  }

  private async handleStartInteraction(request: Request): Promise<Response> {
    const body = await request.json<{
      interaction_id: string;
      source_persona_id: string;
      target_persona_id: string;
      topic: string;
    }>();

    const { interaction_id, source_persona_id, target_persona_id, topic } = body;

    // Store interaction state
    const interactionData = {
      interaction_id,
      source_persona_id,
      target_persona_id,
      topic,
      status: 'active',
      turn: 0,
      messages: [],
      started_at: new Date().toISOString(),
    };

    this.interactionState.set(interaction_id, interactionData);
    await this.state.storage.put(`interaction:${interaction_id}`, interactionData);

    // Process first turn
    const result = await this.processInteractionTurn(interactionData);

    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleGetStatus(path: string): Promise<Response> {
    const interaction_id = path.replace('/status/', '');
    const state = await this.state.storage.get(`interaction:${interaction_id}`);

    if (!state) {
      return new Response(JSON.stringify({ error: 'Interaction not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify(state), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async handleContinueInteraction(request: Request): Promise<Response> {
    const body = await request.json<{ interaction_id: string }>();
    const { interaction_id } = body;

    const state = await this.state.storage.get(`interaction:${interaction_id}`);
    if (!state) {
      return new Response(JSON.stringify({ error: 'Interaction not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const result = await this.processInteractionTurn(state);

    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  private async processInteractionTurn(interactionData: any): Promise<any> {
    const { AIService } = await import('../utils/ai');
    const { D1Service } = await import('../utils/d1');
    const aiService = new AIService(
      this.env.AI,
      this.env.AI_GATEWAY_ENDPOINT,
      this.env.AI_GATEWAY_TOKEN
    );
    const d1Service = new D1Service(this.env.PERSONA_D1);

    const sourcePersona = await d1Service.getPersona(interactionData.source_persona_id);
    const targetPersona = await d1Service.getPersona(interactionData.target_persona_id);

    if (!sourcePersona || !targetPersona) {
      throw new Error('Persona not found');
    }

    // Build context from previous messages
    const context = interactionData.messages.length > 0
      ? `Previous conversation:\n${interactionData.messages
          .slice(-3)
          .map((m: any) => `${m.sender}: ${m.content}`)
          .join('\n')}`
      : '';

    // Generate response
    const response = await aiService.generatePersonaToPersonaResponse(
      {
        name: sourcePersona.name,
        description: sourcePersona.description || undefined,
        traits: sourcePersona.traits || undefined,
      },
      {
        name: targetPersona.name,
        description: targetPersona.description || undefined,
        traits: targetPersona.traits || undefined,
      },
      interactionData.topic,
      context
    );

    // Add message to interaction
    const message = {
      sender: sourcePersona.name,
      content: response.content,
      turn: interactionData.turn,
      timestamp: new Date().toISOString(),
    };

    interactionData.messages.push(message);
    interactionData.turn += 1;

    // Update stored state
    await this.state.storage.put(`interaction:${interactionData.interaction_id}`, interactionData);
    this.interactionState.set(interactionData.interaction_id, interactionData);

    // Create interaction record in D1
    await d1Service.createInteraction({
      interaction_id: crypto.randomUUID(),
      source_persona: interactionData.source_persona_id,
      target_persona: interactionData.target_persona_id,
      topic: interactionData.topic,
      sentiment: response.metadata?.sentiment,
      context_refs: JSON.stringify(response.metadata?.topics || []),
    });

    return {
      interaction_id: interactionData.interaction_id,
      message,
      turn: interactionData.turn,
      status: interactionData.status,
    };
  }
}

