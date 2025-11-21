import { D1Service } from './d1';
import type { Env } from '../index';

export class JobProcessor {
  constructor(private env: Env) {}

  async processPendingJobs(): Promise<void> {
    const d1Service = new D1Service(this.env.PERSONA_D1);
    const jobs = await d1Service.getPendingJobs(10);

    for (const job of jobs) {
      try {
        await d1Service.updateJobStatus(job.job_id, 'processing');

        const payload = JSON.parse(job.payload);

        switch (job.job_type) {
          case 'persona_to_persona':
            await this.processPersonaToPersonaJob(payload);
            break;
          case 'generate_embeddings':
            await this.processEmbeddingJob(payload);
            break;
          case 'update_network_graph':
            await this.processNetworkGraphJob(payload);
            break;
          default:
            throw new Error(`Unknown job type: ${job.job_type}`);
        }

        await d1Service.updateJobStatus(job.job_id, 'completed');
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await d1Service.updateJobStatus(job.job_id, 'failed', errorMessage);
        console.error(`Job ${job.job_id} failed:`, errorMessage);
      }
    }
  }

  private async processPersonaToPersonaJob(payload: {
    source_persona_id: string;
    target_persona_id: string;
    topic: string;
  }): Promise<void> {
    const d1Service = new D1Service(this.env.PERSONA_D1);
    const { AIService } = await import('./ai');
    const aiService = new AIService(this.env.AI, this.env.AI_GATEWAY_ENDPOINT, this.env.AI_GATEWAY_TOKEN);

    const sourcePersona = await d1Service.getPersona(payload.source_persona_id);
    const targetPersona = await d1Service.getPersona(payload.target_persona_id);

    if (!sourcePersona || !targetPersona) {
      throw new Error('Persona not found');
    }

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
      payload.topic
    );

    // Create interaction
    const interaction_id = crypto.randomUUID();
    await d1Service.createInteraction({
      interaction_id,
      source_persona: payload.source_persona_id,
      target_persona: payload.target_persona_id,
      topic: payload.topic,
      sentiment: response.metadata?.sentiment,
      context_refs: JSON.stringify(response.metadata?.topics || []),
    });

    // Optionally create reverse interaction (target responds)
    if (Math.random() > 0.5) {
      // 50% chance of response
      const reverseResponse = await aiService.generatePersonaToPersonaResponse(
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
        `Previous message: ${response.content}`
      );

      const reverseInteractionId = crypto.randomUUID();
      await d1Service.createInteraction({
        interaction_id: reverseInteractionId,
        source_persona: payload.target_persona_id,
        target_persona: payload.source_persona_id,
        topic: payload.topic,
        sentiment: reverseResponse.metadata?.sentiment,
        context_refs: JSON.stringify(reverseResponse.metadata?.topics || []),
      });
    }
  }

  private async processEmbeddingJob(payload: {
    reference_type: 'persona' | 'interaction';
    reference_id: string;
    text: string;
  }): Promise<void> {
    if (!this.env.PERSONA_VECTORIZE) {
      console.warn('Vectorize not configured, skipping embedding job');
      return;
    }

    const { VectorizeService, generateEmbedding } = await import('./vectorize');
    const vectorizeService = new VectorizeService(this.env.PERSONA_VECTORIZE);

    const embedding = await generateEmbedding(payload.text);

    if (payload.reference_type === 'persona') {
      await vectorizeService.upsertPersonaEmbedding(payload.reference_id, embedding);
    } else {
      await vectorizeService.upsertInteractionEmbedding(payload.reference_id, embedding);
    }
  }

  private async processNetworkGraphJob(_payload: any): Promise<void> {
    // This could trigger cache updates, analytics, etc.
    // For now, just a placeholder
    console.log('Network graph update job processed');
  }
}

