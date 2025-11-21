import type { R2Bucket, R2ObjectBody } from '@cloudflare/workers-types';

export class R2Service {
  constructor(private bucket: R2Bucket | undefined) {}

  async storePersonaMetadata(persona_id: string, metadata: Record<string, any>): Promise<string | null> {
    if (!this.bucket) return null;
    const key = `personas/${persona_id}/metadata.json`;
    await this.bucket.put(key, JSON.stringify(metadata), {
      httpMetadata: {
        contentType: 'application/json',
      },
    });
    return key;
  }

  async getPersonaMetadata(persona_id: string): Promise<Record<string, any> | null> {
    if (!this.bucket) return null;
    const key = `personas/${persona_id}/metadata.json`;
    const object = await this.bucket.get(key);
    if (!object) return null;
    return await object.json();
  }

  async storeConversationExport(conversation_id: string, data: any): Promise<string | null> {
    if (!this.bucket) return null;
    const key = `conversations/${conversation_id}/export.json`;
    await this.bucket.put(key, JSON.stringify(data), {
      httpMetadata: {
        contentType: 'application/json',
      },
    });
    return key;
  }

  async storeMedia(persona_id: string, filename: string, data: ArrayBuffer, contentType: string): Promise<string | null> {
    if (!this.bucket) return null;
    const key = `personas/${persona_id}/media/${filename}`;
    await this.bucket.put(key, data, {
      httpMetadata: {
        contentType,
      },
    });
    return key;
  }

  async getMedia(key: string): Promise<R2ObjectBody | null> {
    if (!this.bucket) return null;
    return await this.bucket.get(key);
  }

  async deletePersonaData(persona_id: string): Promise<void> {
    if (!this.bucket) return;
    // List and delete all objects for this persona
    const objects = await this.bucket.list({ prefix: `personas/${persona_id}/` });
    for (const object of objects.objects) {
      await this.bucket.delete(object.key);
    }
  }
}

