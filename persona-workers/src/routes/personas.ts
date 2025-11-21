import type { Env } from '../index';
import { D1Service } from '../utils/d1';
import { KVService } from '../utils/kv';
import { R2Service } from '../utils/r2';
import { VectorizeService, generateEmbedding } from '../utils/vectorize';
import type { CreatePersonaRequest } from '../types';

export async function handlePersonas(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/personas', '');
  const method = request.method;

  const d1Service = new D1Service(env.PERSONA_D1);
  const kvService = new KVService(env.PERSONA_STATES, env.SESSION_STATES);
  const r2Service = new R2Service(env.PERSONA_R2);

  // GET /api/personas - List all personas
  if (method === 'GET' && path === '') {
    const limit = parseInt(url.searchParams.get('limit') || '100');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const personas = await d1Service.listPersonas(limit, offset);
    return jsonResponse(personas);
  }

  // GET /api/personas/:id - Get specific persona
  if (method === 'GET' && path.startsWith('/')) {
    const persona_id = path.slice(1);
    const persona = await d1Service.getPersona(persona_id);
    if (!persona) {
      return jsonResponse({ error: 'Persona not found' }, 404);
    }

    // Get state from KV if available
    const state = await kvService.getPersonaState(persona_id);
    const metadata = env.PERSONA_R2 ? await r2Service.getPersonaMetadata(persona_id) : null;

    return jsonResponse({
      ...persona,
      state,
      extended_metadata: metadata,
    });
  }

  // POST /api/personas - Create new persona
  if (method === 'POST' && path === '') {
    const body = await request.json<CreatePersonaRequest>();

    if (!body.name) {
      return jsonResponse({ error: 'Name is required' }, 400);
    }

    const persona_id = crypto.randomUUID();
    const vector_space = `persona:${persona_id}`;

    // Create persona in D1
    const persona = await d1Service.createPersona({
      persona_id,
      name: body.name,
      description: body.description,
      traits: body.traits,
      vector_space,
      metadata: body.metadata ? JSON.stringify(body.metadata) : undefined,
    });

    // Generate embedding if Vectorize is available
    if (env.PERSONA_VECTORIZE) {
      const text = `${body.name} ${body.description || ''} ${body.traits || ''}`;
      const embedding = await generateEmbedding(text, env.AI);
      const vectorizeService = new VectorizeService(env.PERSONA_VECTORIZE);
      await vectorizeService.upsertPersonaEmbedding(persona_id, embedding, {
        name: body.name,
        description: body.description,
      });
    }

    // Store extended metadata in R2 if available
    if (env.PERSONA_R2 && body.metadata) {
      await r2Service.storePersonaMetadata(persona_id, body.metadata);
    }

    // Initialize state in KV
    await kvService.setPersonaState(persona_id, {
      created_at: new Date().toISOString(),
      interaction_count: 0,
    });

    return jsonResponse(persona, 201);
  }

  // PUT /api/personas/:id - Update persona
  if (method === 'PUT' && path.startsWith('/')) {
    const persona_id = path.slice(1);
    const body = await request.json<Partial<CreatePersonaRequest>>();

    const persona = await d1Service.updatePersona(persona_id, {
      name: body.name,
      description: body.description,
      traits: body.traits,
      metadata: body.metadata ? JSON.stringify(body.metadata) : undefined,
    });

    if (!persona) {
      return jsonResponse({ error: 'Persona not found' }, 404);
    }

    // Update embedding if Vectorize is available and content changed
    if (env.PERSONA_VECTORIZE && (body.name || body.description || body.traits)) {
      const text = `${persona.name} ${persona.description || ''} ${persona.traits || ''}`;
      const embedding = await generateEmbedding(text, env.AI);
      const vectorizeService = new VectorizeService(env.PERSONA_VECTORIZE);
      await vectorizeService.upsertPersonaEmbedding(persona_id, embedding);
    }

    return jsonResponse(persona);
  }

  // DELETE /api/personas/:id - Delete persona
  if (method === 'DELETE' && path.startsWith('/')) {
    const persona_id = path.slice(1);
    const persona = await d1Service.getPersona(persona_id);
    if (!persona) {
      return jsonResponse({ error: 'Persona not found' }, 404);
    }

    // Delete from D1 (cascade will handle related records)
    await env.PERSONA_D1.prepare('DELETE FROM personas WHERE persona_id = ?').bind(persona_id).run();

    // Clean up KV state
    await kvService.deletePersonaState(persona_id);

    // Clean up R2 data
    if (env.PERSONA_R2) {
      await r2Service.deletePersonaData(persona_id);
    }

    return jsonResponse({ success: true });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

