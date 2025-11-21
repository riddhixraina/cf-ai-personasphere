import type { Env } from '../index';
import { D1Service } from '../utils/d1';
import { JobProcessor } from '../utils/jobs';

export async function handleJobs(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/jobs', '');
  const method = request.method;

  const d1Service = new D1Service(env.PERSONA_D1);

  // POST /api/jobs/process - Process pending jobs (can be called by cron or manually)
  if (method === 'POST' && path === '/process') {
    const processor = new JobProcessor(env);
    await processor.processPendingJobs();
    return jsonResponse({ success: true, message: 'Jobs processed' });
  }

  // GET /api/jobs/pending - Get pending jobs
  if (method === 'GET' && path === '/pending') {
    const jobs = await d1Service.getPendingJobs(50);
    return jsonResponse(jobs);
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

