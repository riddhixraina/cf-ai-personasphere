/**
 * Real-time streaming endpoint for agent interactions
 * Uses Server-Sent Events (SSE) to stream agent messages in real-time
 */

import type { Env } from '../index';
import { D1Service } from '../utils/d1';
import { AIService } from '../utils/ai';
import { WebSearchService } from '../utils/web-search';

export async function handleInteractionStream(
  request: Request,
  env: Env,
  interactionId: string
): Promise<Response> {
  console.log(`[STREAM] Starting SSE stream for interaction: ${interactionId}`);
  
  // Set up SSE headers
  const headers = new Headers({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'X-Accel-Buffering': 'no', // Disable buffering in nginx/proxy
  });

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      
      const sendEvent = (type: string, data: any) => {
        const message = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
        console.log(`[STREAM] Sending event: ${type}`, data);
        controller.enqueue(encoder.encode(message));
      };

      try {
        console.log(`[STREAM] Initializing services...`);
        const d1Service = new D1Service(env.PERSONA_D1);
        const aiService = new AIService(env.AI, env.AI_GATEWAY_ENDPOINT, env.AI_GATEWAY_TOKEN);
        const webSearch = new WebSearchService();

        // Get interaction details
        console.log(`[STREAM] Fetching job: ${interactionId}`);
        const job = await d1Service.getJob(interactionId);
        if (!job) {
          console.error(`[STREAM] Job not found: ${interactionId}`);
          sendEvent('error', { message: 'Interaction not found' });
          controller.close();
          return;
        }

        console.log(`[STREAM] Job found: ${JSON.stringify({ job_id: job.job_id, status: job.status, type: job.job_type })}`);
        
        // Update job status to processing
        await d1Service.updateJobStatus(interactionId, 'processing');
        console.log(`[STREAM] Job status updated to 'processing'`);

        const payload = JSON.parse(job.payload);
        console.log(`[STREAM] Payload: ${JSON.stringify(payload)}`);

        const sourcePersona = await d1Service.getPersona(payload.source_persona_id);
        const targetPersona = await d1Service.getPersona(payload.target_persona_id);

        if (!sourcePersona || !targetPersona) {
          console.error(`[STREAM] Persona not found - source: ${payload.source_persona_id}, target: ${payload.target_persona_id}`);
          sendEvent('error', { message: 'Persona not found' });
          controller.close();
          return;
        }

        console.log(`[STREAM] Personas found - Source: ${sourcePersona.name}, Target: ${targetPersona.name}`);
        sendEvent('status', { message: 'Starting agent collaboration...' });

        // Simulate multi-turn conversation with web research
        const turns = 3; // Number of back-and-forth exchanges
        console.log(`[STREAM] Starting ${turns} turns of conversation`);
        
        for (let turn = 0; turn < turns; turn++) {
          console.log(`[STREAM] Turn ${turn + 1}/${turns}`);
          
          // Source agent speaks
          sendEvent('status', { message: `${sourcePersona.name} is thinking...` });
          console.log(`[STREAM] ${sourcePersona.name} is thinking...`);
          
          // Perform web research if needed
          let webContext = '';
          if (turn === 0) {
            try {
              console.log(`[STREAM] Performing web research on topic: ${payload.topic}`);
              webContext = await webSearch.researchTopic(payload.topic);
              console.log(`[STREAM] Web research completed, context length: ${webContext.length}`);
              sendEvent('message', {
                type: 'discovery',
                from: sourcePersona.name,
                to: targetPersona.name,
                content: `Researching "${payload.topic}"...`,
                metadata: { task: 'web_research' },
              });
            } catch (error) {
              console.error(`[STREAM] Web search error:`, error);
            }
          }

          // Generate response with context
          console.log(`[STREAM] Generating AI response for ${sourcePersona.name}...`);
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
            payload.topic,
            webContext
          );
          console.log(`[STREAM] AI response generated (length: ${response.content.length})`);

          sendEvent('message', {
            type: turn === 0 ? 'discovery' : 'message',
            from: sourcePersona.name,
            to: targetPersona.name,
            content: response.content,
            metadata: {
              sentiment: response.metadata?.sentiment,
              topics: response.metadata?.topics,
            },
          });

          // Small delay for realism
          await new Promise((resolve) => setTimeout(resolve, 1500));

          // Target agent responds
          sendEvent('status', { message: `${targetPersona.name} is thinking...` });
          console.log(`[STREAM] ${targetPersona.name} is thinking...`);

          console.log(`[STREAM] Generating AI response for ${targetPersona.name}...`);
          const targetResponse = await aiService.generatePersonaToPersonaResponse(
            {
              name: targetPersona.name,
              description: targetPersona.description || undefined,
              traits: targetPersona.traits || undefined,
            },
            {
              name: sourcePersona.name,
              description: sourcePersona.description || undefined,
              traits: sourcePersona.traits || undefined,
            },
            payload.topic,
            `Previous message from ${sourcePersona.name}: ${response.content}`
          );
          console.log(`[STREAM] AI response generated (length: ${targetResponse.content.length})`);

          sendEvent('message', {
            type: 'message',
            from: targetPersona.name,
            to: sourcePersona.name,
            content: targetResponse.content,
            metadata: {
              sentiment: targetResponse.metadata?.sentiment,
              topics: targetResponse.metadata?.topics,
            },
          });

          await new Promise((resolve) => setTimeout(resolve, 1500));
        }

        console.log(`[STREAM] All turns completed`);
        sendEvent('complete', { message: 'Interaction complete' });
        
        // Update job status
        await d1Service.updateJobStatus(interactionId, 'completed');
        console.log(`[STREAM] Job status updated to 'completed'`);

      } catch (error) {
        console.error(`[STREAM] Stream error:`, error);
        console.error(`[STREAM] Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
        sendEvent('error', {
          message: error instanceof Error ? error.message : 'Unknown error',
          details: error instanceof Error ? error.stack : undefined,
        });
      } finally {
        console.log(`[STREAM] Closing stream`);
        controller.close();
      }
    },
  });

  return new Response(stream, { headers });
}

