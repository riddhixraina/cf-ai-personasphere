import type { D1Database, KVNamespace, R2Bucket, VectorizeIndex, DurableObjectNamespace } from '@cloudflare/workers-types';
import { handlePersonas } from './routes/personas';
import { handleConversations } from './routes/conversations';
import { handleInteractions } from './routes/interactions';
import { handleNetwork } from './routes/network';
import { handleJobs } from './routes/jobs';
import { InteractionCoordinator } from './durable-objects/InteractionCoordinator';

import type { Ai } from '@cloudflare/workers-types';

export interface Env {
  PERSONA_D1: D1Database;
  PERSONA_STATES: KVNamespace;
  SESSION_STATES: KVNamespace;
  PERSONA_R2?: R2Bucket;
  PERSONA_VECTORIZE?: VectorizeIndex;
  AI: Ai; // Workers AI binding
  // Optional: AI Gateway for external providers
  AI_GATEWAY_ENDPOINT?: string;
  AI_GATEWAY_TOKEN?: string;
  JWT_AUDIENCE: string;
  JWT_ISSUER: string;
  INTERACTION_COORDINATOR?: DurableObjectNamespace; // Optional - only available after deployment
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // Log AI binding status on first request
    if (!(globalThis as any).aiBindingLogged) {
      console.log(`[APP] Workers AI binding status: ${env.AI ? '✅ Available' : '❌ NOT Available'}`);
      if (!env.AI) {
        console.error(`[APP] ⚠️ Workers AI is not available!`);
        console.error(`[APP] 💡 Make sure you're logged in: wrangler login`);
        console.error(`[APP] 💡 Workers AI should be automatically available in production`);
        console.error(`[APP] 💡 For local dev, try: wrangler dev --remote`);
      } else {
        console.log(`[APP] ✅ Workers AI is ready to use`);
      }
      (globalThis as any).aiBindingLogged = true;
    }

    const { pathname } = new URL(request.url);

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    // Handle preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // Health check
      if (pathname === '/api/health') {
        return jsonResponse({ 
          status: 'ok', 
          service: 'PersonaSphere API',
          workers_ai_available: !!env.AI,
          message: env.AI 
            ? 'Workers AI is available ✅' 
            : 'Workers AI is NOT available. Enable it in Cloudflare Dashboard: Workers & Pages → Workers AI'
        }, 200, corsHeaders);
      }

      // Route handlers
      if (pathname.startsWith('/api/personas')) {
        const response = await handlePersonas(request, env);
        return addCorsHeaders(response, corsHeaders);
      }

      if (pathname.startsWith('/api/conversations')) {
        const response = await handleConversations(request, env);
        return addCorsHeaders(response, corsHeaders);
      }

      if (pathname.startsWith('/api/interactions')) {
        const response = await handleInteractions(request, env);
        // Don't add CORS headers to SSE streams (they have their own)
        if (pathname.includes('/stream')) {
          return response;
        }
        return addCorsHeaders(response, corsHeaders);
      }

      if (pathname.startsWith('/api/network')) {
        const response = await handleNetwork(request, env);
        return addCorsHeaders(response, corsHeaders);
      }

      if (pathname.startsWith('/api/jobs')) {
        const response = await handleJobs(request, env);
        return addCorsHeaders(response, corsHeaders);
      }

      // Durable Object route for coordinated interactions
      // Note: Only available if Durable Object is deployed
      if (pathname.startsWith('/api/coordinated-interactions')) {
        if (!env.INTERACTION_COORDINATOR) {
          return jsonResponse({ 
            error: 'Durable Object not available. Deploy the worker first: wrangler deploy' 
          }, 503, corsHeaders);
        }
        const id = env.INTERACTION_COORDINATOR.idFromName('coordinator');
        const obj = env.INTERACTION_COORDINATOR.get(id);
        // Clone request to avoid type issues
        const doRequest = request.clone();
        const response = await obj.fetch(doRequest as any);
        // Convert through unknown to handle type mismatch
        return addCorsHeaders(response as unknown as Response, corsHeaders);
      }

      return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
    } catch (error) {
      console.error('Error:', error);
      return jsonResponse(
        {
          error: 'Internal server error',
          message: error instanceof Error ? error.message : 'Unknown error',
        },
        500,
        corsHeaders
      );
    }
  },

  // Scheduled event for processing jobs (can be configured in wrangler.toml)
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    const { JobProcessor } = await import('./utils/jobs');
    const processor = new JobProcessor(env);
    await processor.processPendingJobs();
  },
};

// Export Durable Object class
export { InteractionCoordinator };

function jsonResponse(data: any, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  });
}

function addCorsHeaders(response: Response, corsHeaders: Record<string, string>): Response {
  const newHeaders = new Headers(response.headers);
  Object.entries(corsHeaders).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}

