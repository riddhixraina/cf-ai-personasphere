import type { Env } from '../index';
import { D1Service } from '../utils/d1';

export async function handleNetwork(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/network', '');
  const method = request.method;

  const d1Service = new D1Service(env.PERSONA_D1);

  // GET /api/network/graph - Get full network graph
  if (method === 'GET' && path === '/graph') {
    const graph = await d1Service.getNetworkGraph();
    return jsonResponse(graph);
  }

  // GET /api/network/stats - Get network statistics
  if (method === 'GET' && path === '/stats') {
    const personas = await d1Service.listPersonas(1000);
    
    // Get interaction counts
    const interactionsResult = await env.PERSONA_D1
      .prepare('SELECT COUNT(*) as total FROM interactions')
      .first<{ total: number }>();

    const personaInteractionsResult = await env.PERSONA_D1
      .prepare('SELECT COUNT(DISTINCT source_persona) as count FROM interactions')
      .first<{ count: number }>();

    const relationshipsResult = await env.PERSONA_D1
      .prepare('SELECT COUNT(DISTINCT source_persona || "-" || target_persona) as count FROM interactions WHERE target_persona IS NOT NULL')
      .first<{ count: number }>();

    return jsonResponse({
      total_personas: personas.length,
      total_interactions: interactionsResult?.total || 0,
      active_personas: personaInteractionsResult?.count || 0,
      total_relationships: relationshipsResult?.count || 0,
    });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

