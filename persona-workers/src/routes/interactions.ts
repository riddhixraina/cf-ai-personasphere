import type { Env } from '../index';
import { D1Service } from '../utils/d1';
import { JobProcessor } from '../utils/jobs';

export async function handleInteractions(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/interactions', '');
  const method = request.method;

  const d1Service = new D1Service(env.PERSONA_D1);

  // GET /api/interactions - List interactions
  if (method === 'GET' && path === '') {
    const persona_id = url.searchParams.get('persona_id');
    const limit = parseInt(url.searchParams.get('limit') || '50');

    if (persona_id) {
      const interactions = await d1Service.getPersonaInteractions(persona_id, limit);
      return jsonResponse(interactions);
    }

    return jsonResponse({ error: 'persona_id required' }, 400);
  }

  // GET /api/interactions/relationships/:persona_id - Get persona relationships
  if (method === 'GET' && path.startsWith('/relationships/')) {
    const persona_id = path.replace('/relationships/', '');
    const relationships = await d1Service.getPersonaRelationships(persona_id);
    return jsonResponse(relationships);
  }

  // GET /api/interactions/:job_id/stream - Stream interaction in real-time (SSE)
  if (method === 'GET' && path.endsWith('/stream')) {
    const job_id = path.replace('/stream', '').replace(/^\//, '');
    console.log(`[INTERACTIONS] SSE stream requested for job_id: ${job_id}`);
    const { handleInteractionStream } = await import('./interactions-stream');
    return handleInteractionStream(request, env, job_id);
  }

  // GET /api/interactions/:job_id/messages - Get interaction messages (polling fallback)
  if (method === 'GET' && path.endsWith('/messages')) {
    const job_id = path.replace('/messages', '').replace(/^\//, '');
    console.log(`[INTERACTIONS] Messages polled for job_id: ${job_id}`);
    const job = await d1Service.getJob(job_id);
    
    if (!job) {
      return jsonResponse({ 
        messages: [], 
        status: 'not_found',
        error: 'Job not found',
        job_id 
      }, 404);
    }
    
    // Return job status and any error
    return jsonResponse({ 
      messages: [], // Messages are streamed via SSE, not stored for polling
      status: job.status,
      job_id,
      error: job.last_error || undefined,
      // Provide helpful message based on status
      message: job.status === 'failed' 
        ? 'Job failed. Check backend logs for details. Make sure Workers AI is available (use: wrangler dev --remote)'
        : job.status === 'pending'
        ? 'Job is pending. If stuck, Workers AI may not be available in local dev mode.'
        : job.status === 'processing'
        ? 'Job is processing...'
        : undefined
    });
  }

  // POST /api/interactions/persona-to-persona - Trigger persona-to-persona interaction
  if (method === 'POST' && path === '/persona-to-persona') {
    const body = await request.json<{
      source_persona_id: string;
      target_persona_id: string;
      topic: string;
    }>();

    if (!body.source_persona_id || !body.target_persona_id || !body.topic) {
      return jsonResponse({ error: 'source_persona_id, target_persona_id, and topic are required' }, 400);
    }

    // Verify personas exist
    const sourcePersona = await d1Service.getPersona(body.source_persona_id);
    const targetPersona = await d1Service.getPersona(body.target_persona_id);

    if (!sourcePersona || !targetPersona) {
      return jsonResponse({ error: 'Persona not found' }, 404);
    }

    // Create background job
    const job_id = crypto.randomUUID();
    console.log(`[INTERACTIONS] Creating job: ${job_id}`, {
      source: body.source_persona_id,
      target: body.target_persona_id,
      topic: body.topic,
    });
    
    await d1Service.createJob({
      job_id,
      job_type: 'persona_to_persona',
      status: 'pending',
      payload: JSON.stringify(body),
      run_at: new Date().toISOString(),
    });

    console.log(`[INTERACTIONS] Job created successfully: ${job_id}`);

    return jsonResponse({
      job_id,
      status: 'queued',
      message: 'Persona-to-persona interaction queued',
    }, 202);
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

