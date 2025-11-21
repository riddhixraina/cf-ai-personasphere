var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// wrangler-modules-watch:wrangler:modules-watch
var init_wrangler_modules_watch = __esm({
  "wrangler-modules-watch:wrangler:modules-watch"() {
    init_modules_watch_stub();
  }
});

// node_modules/wrangler/templates/modules-watch-stub.js
var init_modules_watch_stub = __esm({
  "node_modules/wrangler/templates/modules-watch-stub.js"() {
    init_wrangler_modules_watch();
  }
});

// src/utils/d1.ts
var D1Service;
var init_d1 = __esm({
  "src/utils/d1.ts"() {
    "use strict";
    init_modules_watch_stub();
    D1Service = class {
      constructor(db) {
        this.db = db;
      }
      static {
        __name(this, "D1Service");
      }
      // Persona operations
      async createPersona(persona) {
        const result = await this.db.prepare(
          `INSERT INTO personas (persona_id, name, description, traits, vector_space, metadata)
         VALUES (?, ?, ?, ?, ?, ?)
         RETURNING *`
        ).bind(
          persona.persona_id,
          persona.name,
          persona.description || null,
          persona.traits || null,
          persona.vector_space,
          persona.metadata ? JSON.stringify(persona.metadata) : null
        ).first();
        if (!result) throw new Error("Failed to create persona");
        return result;
      }
      async getPersona(persona_id) {
        return await this.db.prepare("SELECT * FROM personas WHERE persona_id = ?").bind(persona_id).first();
      }
      async listPersonas(limit = 100, offset = 0) {
        const result = await this.db.prepare("SELECT * FROM personas ORDER BY created_at DESC LIMIT ? OFFSET ?").bind(limit, offset).all();
        return result.results || [];
      }
      async updatePersona(persona_id, updates) {
        const fields = [];
        const values = [];
        if (updates.name) {
          fields.push("name = ?");
          values.push(updates.name);
        }
        if (updates.description !== void 0) {
          fields.push("description = ?");
          values.push(updates.description);
        }
        if (updates.traits !== void 0) {
          fields.push("traits = ?");
          values.push(updates.traits);
        }
        if (updates.metadata) {
          fields.push("metadata = ?");
          values.push(JSON.stringify(updates.metadata));
        }
        if (fields.length === 0) return await this.getPersona(persona_id);
        values.push(persona_id);
        const result = await this.db.prepare(`UPDATE personas SET ${fields.join(", ")} WHERE persona_id = ? RETURNING *`).bind(...values).first();
        return result || null;
      }
      // Interaction operations
      async createInteraction(interaction) {
        const result = await this.db.prepare(
          `INSERT INTO interactions (interaction_id, source_persona, target_persona, topic, sentiment, context_refs, vector_ref, user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`
        ).bind(
          interaction.interaction_id,
          interaction.source_persona,
          interaction.target_persona || null,
          interaction.topic || null,
          interaction.sentiment || null,
          interaction.context_refs || null,
          interaction.vector_ref || null,
          interaction.user_id || null
        ).first();
        if (!result) throw new Error("Failed to create interaction");
        return result;
      }
      async getPersonaInteractions(persona_id, limit = 50) {
        const result = await this.db.prepare(
          `SELECT * FROM interactions 
         WHERE source_persona = ? OR target_persona = ?
         ORDER BY timestamp DESC
         LIMIT ?`
        ).bind(persona_id, persona_id, limit).all();
        return result.results || [];
      }
      async getPersonaRelationships(persona_id) {
        const result = await this.db.prepare(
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
        ).bind(persona_id).all();
        return (result.results || []).map((row) => ({
          source_id: persona_id,
          target_id: row.target_id,
          interaction_count: row.interaction_count,
          last_interaction: row.last_interaction,
          topics: row.topics ? row.topics.split(",") : [],
          avg_sentiment: row.avg_sentiment || 0
        }));
      }
      // Conversation operations
      async createConversation(conversation) {
        const result = await this.db.prepare(
          `INSERT INTO conversations (conversation_id, persona_id, user_id, title, summary_ref)
         VALUES (?, ?, ?, ?, ?)
         RETURNING *`
        ).bind(
          conversation.conversation_id,
          conversation.persona_id,
          conversation.user_id || null,
          conversation.title || null,
          conversation.summary_ref || null
        ).first();
        if (!result) throw new Error("Failed to create conversation");
        return result;
      }
      async getConversation(conversation_id) {
        return await this.db.prepare("SELECT * FROM conversations WHERE conversation_id = ?").bind(conversation_id).first();
      }
      async getUserConversations(user_id, limit = 50) {
        const result = await this.db.prepare(
          `SELECT * FROM conversations 
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
        ).bind(user_id, limit).all();
        return result.results || [];
      }
      async getPersonaConversations(persona_id, limit = 50) {
        const result = await this.db.prepare(
          `SELECT * FROM conversations 
         WHERE persona_id = ?
         ORDER BY created_at DESC
         LIMIT ?`
        ).bind(persona_id, limit).all();
        return result.results || [];
      }
      // Job operations
      async createJob(job) {
        const result = await this.db.prepare(
          `INSERT INTO jobs (job_id, job_type, status, payload, run_at)
         VALUES (?, ?, ?, ?, ?)
         RETURNING *`
        ).bind(
          job.job_id,
          job.job_type,
          job.status || "pending",
          job.payload,
          job.run_at || (/* @__PURE__ */ new Date()).toISOString()
        ).first();
        if (!result) throw new Error("Failed to create job");
        return result;
      }
      async getPendingJobs(limit = 10) {
        const result = await this.db.prepare(
          `SELECT * FROM jobs 
         WHERE status = 'pending' AND run_at <= datetime('now')
         ORDER BY run_at ASC
         LIMIT ?`
        ).bind(limit).all();
        return result.results || [];
      }
      async updateJobStatus(job_id, status, error) {
        await this.db.prepare(
          `UPDATE jobs 
         SET status = ?, last_error = ?, attempts = attempts + 1
         WHERE job_id = ?`
        ).bind(status, error || null, job_id).run();
      }
      // Network graph operations
      async getNetworkGraph() {
        const personas = await this.listPersonas(1e3);
        const interactionsResult = await this.db.prepare(
          `SELECT 
          source_persona,
          target_persona,
          COUNT(*) as interaction_count,
          GROUP_CONCAT(DISTINCT topic) as topics,
          AVG(sentiment) as avg_sentiment
         FROM interactions
         WHERE target_persona IS NOT NULL
         GROUP BY source_persona, target_persona`
        ).all();
        const nodes = personas.map((p) => ({
          id: p.persona_id,
          name: p.name,
          description: p.description,
          traits: p.traits,
          interaction_count: 0
          // Will be calculated
        }));
        const edges = (interactionsResult.results || []).map((row) => ({
          source: row.source_persona,
          target: row.target_persona,
          weight: row.interaction_count,
          topics: row.topics ? row.topics.split(",") : [],
          sentiment: row.avg_sentiment || 0
        }));
        const interactionCounts = await this.db.prepare(
          `SELECT persona_id, COUNT(*) as count
         FROM (
           SELECT source_persona as persona_id FROM interactions
           UNION ALL
           SELECT target_persona as persona_id FROM interactions WHERE target_persona IS NOT NULL
         )
         GROUP BY persona_id`
        ).all();
        const countsMap = new Map(
          (interactionCounts.results || []).map((r) => [r.persona_id, r.count])
        );
        nodes.forEach((node) => {
          node.interaction_count = countsMap.get(node.id) || 0;
        });
        return { nodes, edges };
      }
    };
  }
});

// src/utils/vectorize.ts
var vectorize_exports = {};
__export(vectorize_exports, {
  VectorizeService: () => VectorizeService,
  generateEmbedding: () => generateEmbedding
});
async function generateEmbedding(text, ai) {
  if (ai) {
    try {
      const response = await ai.run("@cf/baai/bge-base-en-v1.5", {
        text: [text]
      });
      return response.data[0];
    } catch (error) {
      console.error("Workers AI embedding error:", error);
    }
  }
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  const hashArray = Array.from(new Uint8Array(hash));
  const embedding = new Array(384).fill(0);
  hashArray.forEach((byte, i) => {
    embedding[i % 384] += byte / 255;
  });
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map((val) => val / magnitude);
}
var VectorizeService;
var init_vectorize = __esm({
  "src/utils/vectorize.ts"() {
    "use strict";
    init_modules_watch_stub();
    VectorizeService = class {
      constructor(index) {
        this.index = index;
      }
      static {
        __name(this, "VectorizeService");
      }
      async upsertPersonaEmbedding(persona_id, embedding, metadata) {
        await this.index.upsert([
          {
            id: persona_id,
            values: embedding,
            metadata: {
              type: "persona",
              persona_id,
              ...metadata
            }
          }
        ]);
      }
      async upsertInteractionEmbedding(interaction_id, embedding, metadata) {
        await this.index.upsert([
          {
            id: interaction_id,
            values: embedding,
            metadata: {
              type: "interaction",
              interaction_id,
              ...metadata
            }
          }
        ]);
      }
      async searchSimilar(queryEmbedding, topK = 10, filter) {
        const options = { topK };
        if (filter) {
          options.filter = filter;
        }
        const results = await this.index.query(queryEmbedding, options);
        return results.matches.map((match) => ({
          id: match.id,
          score: match.score,
          metadata: match.metadata
        }));
      }
      async findSimilarPersonas(queryEmbedding, topK = 5) {
        const results = await this.searchSimilar(queryEmbedding, topK, { type: "persona" });
        return results.map((r) => ({
          persona_id: r.id,
          score: r.score
        }));
      }
      async findSimilarInteractions(queryEmbedding, topK = 10) {
        const results = await this.searchSimilar(queryEmbedding, topK, { type: "interaction" });
        return results.map((r) => ({
          interaction_id: r.id,
          score: r.score
        }));
      }
    };
    __name(generateEmbedding, "generateEmbedding");
  }
});

// src/utils/ai.ts
var ai_exports = {};
__export(ai_exports, {
  AIService: () => AIService
});
var AIService;
var init_ai = __esm({
  "src/utils/ai.ts"() {
    "use strict";
    init_modules_watch_stub();
    AIService = class {
      constructor(ai, endpoint, token) {
        this.ai = ai;
        this.endpoint = endpoint;
        this.token = token;
      }
      static {
        __name(this, "AIService");
      }
      async generateResponse(persona, context, message, conversationHistory) {
        let personaPrompt = `You are ${persona.name}.`;
        if (persona.description) {
          personaPrompt += ` ${persona.description}`;
        }
        if (persona.traits) {
          personaPrompt += `

Your traits and characteristics: ${persona.traits}`;
        }
        personaPrompt += "\n\nStay in character and respond naturally.";
        const messages = [
          { role: "system", content: personaPrompt }
        ];
        if (context) {
          messages.push({ role: "system", content: `Context: ${context}` });
        }
        if (conversationHistory) {
          conversationHistory.forEach((msg) => {
            messages.push({
              role: msg.role === "user" ? "user" : "assistant",
              content: msg.content
            });
          });
        }
        messages.push({ role: "user", content: message });
        let content;
        if (this.ai) {
          try {
            const systemMessages = messages.filter((m) => m.role === "system").map((m) => m.content);
            const conversationMessages = messages.filter((m) => m.role !== "system").map((m) => ({
              role: m.role === "user" ? "user" : "assistant",
              content: m.content
            }));
            const response = await this.ai.run("@cf/meta/llama-3.1-8b-instruct-awq", {
              messages: conversationMessages,
              system: systemMessages.join("\n\n"),
              max_tokens: 500,
              temperature: 0.7
            });
            content = response.response || "I apologize, I cannot respond at this time.";
          } catch (error) {
            console.error("Workers AI error:", error);
            if (this.endpoint && this.token) {
              content = await this.callAIGateway(messages);
            } else {
              throw new Error("AI service unavailable");
            }
          }
        } else if (this.endpoint && this.token) {
          content = await this.callAIGateway(messages);
        } else {
          console.warn("\u26A0\uFE0F No AI service configured - using development mock response");
          console.warn("\u{1F4A1} To use real AI locally, set AI_GATEWAY_ENDPOINT and AI_GATEWAY_TOKEN in wrangler.toml");
          content = this.generateMockResponse(persona, message, conversationHistory);
        }
        const sentiment = this.analyzeSentiment(content);
        return {
          content,
          metadata: {
            sentiment,
            topics: this.extractTopics(content)
          }
        };
      }
      async generatePersonaToPersonaResponse(sourcePersona, targetPersona, topic, context) {
        const prompt = `You are ${sourcePersona.name}${sourcePersona.description ? `, ${sourcePersona.description}` : ""}${sourcePersona.traits ? `

Your traits: ${sourcePersona.traits}` : ""}

You are having a conversation with ${targetPersona.name}${targetPersona.description ? `, who is ${targetPersona.description}` : ""}${targetPersona.traits ? `

Their traits: ${targetPersona.traits}` : ""}

${context ? `Context: ${context}

` : ""}Topic: ${topic}

Respond naturally as ${sourcePersona.name} would, staying in character.`;
        let content;
        if (this.ai) {
          try {
            const response = await this.ai.run("@cf/meta/llama-3.1-8b-instruct-awq", {
              messages: [{ role: "user", content: prompt }],
              max_tokens: 300,
              temperature: 0.8
            });
            content = response.response || "...";
          } catch (error) {
            console.error("Workers AI error:", error);
            if (this.endpoint && this.token) {
              content = await this.callAIGateway([{ role: "user", content: prompt }]);
            } else {
              throw new Error("AI service unavailable");
            }
          }
        } else if (this.endpoint && this.token) {
          content = await this.callAIGateway([{ role: "user", content: prompt }]);
        } else {
          console.warn("No AI service configured - using development mock response");
          content = `As ${sourcePersona.name}, I would say: "That's an interesting perspective on ${topic}. Let me think about that..."`;
        }
        return {
          content,
          metadata: {
            sentiment: this.analyzeSentiment(content),
            topics: this.extractTopics(content)
          }
        };
      }
      analyzeSentiment(text) {
        const positiveWords = ["happy", "great", "excellent", "wonderful", "love", "amazing", "good", "positive"];
        const negativeWords = ["sad", "bad", "terrible", "hate", "awful", "negative", "disappointed", "angry"];
        const lowerText = text.toLowerCase();
        let score = 0;
        positiveWords.forEach((word) => {
          if (lowerText.includes(word)) score += 0.1;
        });
        negativeWords.forEach((word) => {
          if (lowerText.includes(word)) score -= 0.1;
        });
        return Math.max(-1, Math.min(1, score));
      }
      extractTopics(text) {
        const topics = [];
        const commonTopics = ["technology", "science", "art", "philosophy", "politics", "culture", "history", "future"];
        const lowerText = text.toLowerCase();
        commonTopics.forEach((topic) => {
          if (lowerText.includes(topic)) {
            topics.push(topic);
          }
        });
        return topics;
      }
      // Development mock response generator
      generateMockResponse(persona, message, conversationHistory) {
        const responses = [
          `That's a great question! As ${persona.name}, I'd say that ${message.toLowerCase().includes("?") ? "this is something I find fascinating." : "this is an interesting topic."}`,
          `Hmm, let me think about that. ${persona.description ? `As someone who ${persona.description.toLowerCase()}, ` : ""}I believe there are multiple perspectives to consider.`,
          `Interesting point! ${persona.traits ? `Given my background in ${persona.traits.split(",")[0]}, ` : ""}I'd approach this differently.`,
          `I appreciate you bringing that up. From my perspective as ${persona.name}, I think we should explore this further.`,
          `That's thought-provoking. ${persona.description || "As an expert in my field"}, I've often considered similar questions.`
        ];
        if (message.toLowerCase().includes("hello") || message.toLowerCase().includes("hi")) {
          return `Hello! I'm ${persona.name}. ${persona.description || "Nice to meet you!"} How can I help you today?`;
        }
        if (message.toLowerCase().includes("?")) {
          return responses[Math.floor(Math.random() * responses.length)];
        }
        return responses[Math.floor(Math.random() * responses.length)];
      }
      // Helper method for AI Gateway fallback
      async callAIGateway(messages) {
        if (!this.endpoint || !this.token) {
          throw new Error("AI Gateway not configured");
        }
        const response = await fetch(this.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.token}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages,
            temperature: 0.7,
            max_tokens: 500
          })
        });
        if (!response.ok) {
          throw new Error(`AI Gateway error: ${response.statusText}`);
        }
        const data = await response.json();
        return data.choices?.[0]?.message?.content || "I apologize, I cannot respond at this time.";
      }
    };
  }
});

// src/utils/jobs.ts
var jobs_exports = {};
__export(jobs_exports, {
  JobProcessor: () => JobProcessor
});
var JobProcessor;
var init_jobs = __esm({
  "src/utils/jobs.ts"() {
    "use strict";
    init_modules_watch_stub();
    init_d1();
    JobProcessor = class {
      constructor(env) {
        this.env = env;
      }
      static {
        __name(this, "JobProcessor");
      }
      async processPendingJobs() {
        const d1Service = new D1Service(this.env.PERSONA_D1);
        const jobs = await d1Service.getPendingJobs(10);
        for (const job of jobs) {
          try {
            await d1Service.updateJobStatus(job.job_id, "processing");
            const payload = JSON.parse(job.payload);
            switch (job.job_type) {
              case "persona_to_persona":
                await this.processPersonaToPersonaJob(payload);
                break;
              case "generate_embeddings":
                await this.processEmbeddingJob(payload);
                break;
              case "update_network_graph":
                await this.processNetworkGraphJob(payload);
                break;
              default:
                throw new Error(`Unknown job type: ${job.job_type}`);
            }
            await d1Service.updateJobStatus(job.job_id, "completed");
          } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Unknown error";
            await d1Service.updateJobStatus(job.job_id, "failed", errorMessage);
            console.error(`Job ${job.job_id} failed:`, errorMessage);
          }
        }
      }
      async processPersonaToPersonaJob(payload) {
        const d1Service = new D1Service(this.env.PERSONA_D1);
        const { AIService: AIService2 } = await Promise.resolve().then(() => (init_ai(), ai_exports));
        const aiService = new AIService2(this.env.AI, this.env.AI_GATEWAY_ENDPOINT, this.env.AI_GATEWAY_TOKEN);
        const sourcePersona = await d1Service.getPersona(payload.source_persona_id);
        const targetPersona = await d1Service.getPersona(payload.target_persona_id);
        if (!sourcePersona || !targetPersona) {
          throw new Error("Persona not found");
        }
        const response = await aiService.generatePersonaToPersonaResponse(
          {
            name: sourcePersona.name,
            description: sourcePersona.description || void 0,
            traits: sourcePersona.traits || void 0
          },
          {
            name: targetPersona.name,
            description: targetPersona.description || void 0,
            traits: targetPersona.traits || void 0
          },
          payload.topic
        );
        const interaction_id = crypto.randomUUID();
        await d1Service.createInteraction({
          interaction_id,
          source_persona: payload.source_persona_id,
          target_persona: payload.target_persona_id,
          topic: payload.topic,
          sentiment: response.metadata?.sentiment,
          context_refs: JSON.stringify(response.metadata?.topics || [])
        });
        if (Math.random() > 0.5) {
          const reverseResponse = await aiService.generatePersonaToPersonaResponse(
            {
              name: targetPersona.name,
              description: targetPersona.description || void 0,
              traits: targetPersona.traits || void 0
            },
            {
              name: sourcePersona.name,
              description: sourcePersona.description || void 0,
              traits: sourcePersona.traits || void 0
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
            context_refs: JSON.stringify(reverseResponse.metadata?.topics || [])
          });
        }
      }
      async processEmbeddingJob(payload) {
        if (!this.env.PERSONA_VECTORIZE) {
          console.warn("Vectorize not configured, skipping embedding job");
          return;
        }
        const { VectorizeService: VectorizeService2, generateEmbedding: generateEmbedding2 } = await Promise.resolve().then(() => (init_vectorize(), vectorize_exports));
        const vectorizeService = new VectorizeService2(this.env.PERSONA_VECTORIZE);
        const embedding = await generateEmbedding2(payload.text);
        if (payload.reference_type === "persona") {
          await vectorizeService.upsertPersonaEmbedding(payload.reference_id, embedding);
        } else {
          await vectorizeService.upsertInteractionEmbedding(payload.reference_id, embedding);
        }
      }
      async processNetworkGraphJob(_payload) {
        console.log("Network graph update job processed");
      }
    };
  }
});

// .wrangler/tmp/bundle-hGgIjK/middleware-loader.entry.ts
init_modules_watch_stub();

// .wrangler/tmp/bundle-hGgIjK/middleware-insertion-facade.js
init_modules_watch_stub();

// src/index.ts
init_modules_watch_stub();

// src/routes/personas.ts
init_modules_watch_stub();
init_d1();

// src/utils/kv.ts
init_modules_watch_stub();
var KVService = class {
  constructor(personaStates, sessionStates) {
    this.personaStates = personaStates;
    this.sessionStates = sessionStates;
  }
  static {
    __name(this, "KVService");
  }
  // Persona state operations
  async getPersonaState(persona_id) {
    const data = await this.personaStates.get(persona_id, "json");
    return data;
  }
  async setPersonaState(persona_id, state, ttl) {
    const options = {};
    if (ttl) options.expirationTtl = ttl;
    await this.personaStates.put(persona_id, JSON.stringify(state), options);
  }
  async deletePersonaState(persona_id) {
    await this.personaStates.delete(persona_id);
  }
  // Session state operations
  async getSessionState(session_id) {
    const data = await this.sessionStates.get(session_id, "json");
    return data;
  }
  async setSessionState(session_id, state, ttl = 3600) {
    await this.sessionStates.put(session_id, JSON.stringify(state), { expirationTtl: ttl });
  }
  async deleteSessionState(session_id) {
    await this.sessionStates.delete(session_id);
  }
  // Conversation state (active conversations)
  async getConversationState(conversation_id) {
    return await this.getSessionState(`conv:${conversation_id}`);
  }
  async setConversationState(conversation_id, state) {
    await this.setSessionState(`conv:${conversation_id}`, state, 7200);
  }
  // Active persona-to-persona interaction state
  async getInteractionState(interaction_id) {
    return await this.getSessionState(`interaction:${interaction_id}`);
  }
  async setInteractionState(interaction_id, state) {
    await this.setSessionState(`interaction:${interaction_id}`, state, 1800);
  }
};

// src/utils/r2.ts
init_modules_watch_stub();
var R2Service = class {
  constructor(bucket) {
    this.bucket = bucket;
  }
  static {
    __name(this, "R2Service");
  }
  async storePersonaMetadata(persona_id, metadata) {
    if (!this.bucket) return null;
    const key = `personas/${persona_id}/metadata.json`;
    await this.bucket.put(key, JSON.stringify(metadata), {
      httpMetadata: {
        contentType: "application/json"
      }
    });
    return key;
  }
  async getPersonaMetadata(persona_id) {
    if (!this.bucket) return null;
    const key = `personas/${persona_id}/metadata.json`;
    const object = await this.bucket.get(key);
    if (!object) return null;
    return await object.json();
  }
  async storeConversationExport(conversation_id, data) {
    if (!this.bucket) return null;
    const key = `conversations/${conversation_id}/export.json`;
    await this.bucket.put(key, JSON.stringify(data), {
      httpMetadata: {
        contentType: "application/json"
      }
    });
    return key;
  }
  async storeMedia(persona_id, filename, data, contentType) {
    if (!this.bucket) return null;
    const key = `personas/${persona_id}/media/${filename}`;
    await this.bucket.put(key, data, {
      httpMetadata: {
        contentType
      }
    });
    return key;
  }
  async getMedia(key) {
    if (!this.bucket) return null;
    return await this.bucket.get(key);
  }
  async deletePersonaData(persona_id) {
    if (!this.bucket) return;
    const objects = await this.bucket.list({ prefix: `personas/${persona_id}/` });
    for (const object of objects.objects) {
      await this.bucket.delete(object.key);
    }
  }
};

// src/routes/personas.ts
init_vectorize();
async function handlePersonas(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace("/api/personas", "");
  const method = request.method;
  const d1Service = new D1Service(env.PERSONA_D1);
  const kvService = new KVService(env.PERSONA_STATES, env.SESSION_STATES);
  const r2Service = new R2Service(env.PERSONA_R2);
  if (method === "GET" && path === "") {
    const limit = parseInt(url.searchParams.get("limit") || "100");
    const offset = parseInt(url.searchParams.get("offset") || "0");
    const personas = await d1Service.listPersonas(limit, offset);
    return jsonResponse(personas);
  }
  if (method === "GET" && path.startsWith("/")) {
    const persona_id = path.slice(1);
    const persona = await d1Service.getPersona(persona_id);
    if (!persona) {
      return jsonResponse({ error: "Persona not found" }, 404);
    }
    const state = await kvService.getPersonaState(persona_id);
    const metadata = env.PERSONA_R2 ? await r2Service.getPersonaMetadata(persona_id) : null;
    return jsonResponse({
      ...persona,
      state,
      extended_metadata: metadata
    });
  }
  if (method === "POST" && path === "") {
    const body = await request.json();
    if (!body.name) {
      return jsonResponse({ error: "Name is required" }, 400);
    }
    const persona_id = crypto.randomUUID();
    const vector_space = `persona:${persona_id}`;
    const persona = await d1Service.createPersona({
      persona_id,
      name: body.name,
      description: body.description,
      traits: body.traits,
      vector_space,
      metadata: body.metadata ? JSON.stringify(body.metadata) : void 0
    });
    if (env.PERSONA_VECTORIZE) {
      const text = `${body.name} ${body.description || ""} ${body.traits || ""}`;
      const embedding = await generateEmbedding(text, env.AI);
      const vectorizeService = new VectorizeService(env.PERSONA_VECTORIZE);
      await vectorizeService.upsertPersonaEmbedding(persona_id, embedding, {
        name: body.name,
        description: body.description
      });
    }
    if (env.PERSONA_R2 && body.metadata) {
      await r2Service.storePersonaMetadata(persona_id, body.metadata);
    }
    await kvService.setPersonaState(persona_id, {
      created_at: (/* @__PURE__ */ new Date()).toISOString(),
      interaction_count: 0
    });
    return jsonResponse(persona, 201);
  }
  if (method === "PUT" && path.startsWith("/")) {
    const persona_id = path.slice(1);
    const body = await request.json();
    const persona = await d1Service.updatePersona(persona_id, {
      name: body.name,
      description: body.description,
      traits: body.traits,
      metadata: body.metadata ? JSON.stringify(body.metadata) : void 0
    });
    if (!persona) {
      return jsonResponse({ error: "Persona not found" }, 404);
    }
    if (env.PERSONA_VECTORIZE && (body.name || body.description || body.traits)) {
      const text = `${persona.name} ${persona.description || ""} ${persona.traits || ""}`;
      const embedding = await generateEmbedding(text, env.AI);
      const vectorizeService = new VectorizeService(env.PERSONA_VECTORIZE);
      await vectorizeService.upsertPersonaEmbedding(persona_id, embedding);
    }
    return jsonResponse(persona);
  }
  if (method === "DELETE" && path.startsWith("/")) {
    const persona_id = path.slice(1);
    const persona = await d1Service.getPersona(persona_id);
    if (!persona) {
      return jsonResponse({ error: "Persona not found" }, 404);
    }
    await env.PERSONA_D1.prepare("DELETE FROM personas WHERE persona_id = ?").bind(persona_id).run();
    await kvService.deletePersonaState(persona_id);
    if (env.PERSONA_R2) {
      await r2Service.deletePersonaData(persona_id);
    }
    return jsonResponse({ success: true });
  }
  return jsonResponse({ error: "Not found" }, 404);
}
__name(handlePersonas, "handlePersonas");
function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(jsonResponse, "jsonResponse");

// src/routes/conversations.ts
init_modules_watch_stub();
init_d1();
init_ai();
async function handleConversations(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace("/api/conversations", "");
  const method = request.method;
  const d1Service = new D1Service(env.PERSONA_D1);
  const kvService = new KVService(env.PERSONA_STATES, env.SESSION_STATES);
  const aiService = new AIService(env.AI, env.AI_GATEWAY_ENDPOINT, env.AI_GATEWAY_TOKEN);
  if (method === "GET" && path === "") {
    const user_id = url.searchParams.get("user_id");
    const persona_id = url.searchParams.get("persona_id");
    let conversations;
    if (user_id) {
      conversations = await d1Service.getUserConversations(user_id);
    } else if (persona_id) {
      conversations = await d1Service.getPersonaConversations(persona_id);
    } else {
      return jsonResponse2({ error: "user_id or persona_id required" }, 400);
    }
    return jsonResponse2(conversations);
  }
  if (method === "GET" && path.startsWith("/")) {
    const conversation_id = path.slice(1);
    const conversation = await d1Service.getConversation(conversation_id);
    if (!conversation) {
      return jsonResponse2({ error: "Conversation not found" }, 404);
    }
    const state = await kvService.getConversationState(conversation_id);
    const messages = state?.messages || [];
    return jsonResponse2({
      ...conversation,
      messages
    });
  }
  if (method === "POST" && path === "") {
    const body = await request.json();
    if (!body.persona_id) {
      return jsonResponse2({ error: "persona_id is required" }, 400);
    }
    const persona = await d1Service.getPersona(body.persona_id);
    if (!persona) {
      return jsonResponse2({ error: "Persona not found" }, 404);
    }
    const conversation_id = crypto.randomUUID();
    const conversation = await d1Service.createConversation({
      conversation_id,
      persona_id: body.persona_id,
      user_id: body.user_id,
      title: body.title
    });
    await kvService.setConversationState(conversation_id, {
      messages: [],
      created_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    return jsonResponse2(conversation, 201);
  }
  if (method === "POST" && path.includes("/messages")) {
    const conversation_id = path.split("/")[1];
    const body = await request.json();
    if (!body.content) {
      return jsonResponse2({ error: "content is required" }, 400);
    }
    const conversation = await d1Service.getConversation(conversation_id);
    if (!conversation) {
      return jsonResponse2({ error: "Conversation not found" }, 404);
    }
    const persona = await d1Service.getPersona(conversation.persona_id);
    if (!persona) {
      return jsonResponse2({ error: "Persona not found" }, 404);
    }
    const state = await kvService.getConversationState(conversation_id);
    const messages = state?.messages || [];
    const userMessage = {
      message_id: crypto.randomUUID(),
      conversation_id,
      sender_type: "user",
      sender_id: body.user_id || "anonymous",
      content: body.content,
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    };
    messages.push(userMessage);
    const conversationHistory = messages.slice(-10).map((msg) => ({
      role: msg.sender_type === "user" ? "user" : "assistant",
      content: msg.content
    }));
    const aiResponse = await aiService.generateResponse(
      {
        name: persona.name,
        description: persona.description || void 0,
        traits: persona.traits || void 0
      },
      "",
      body.content,
      conversationHistory
    );
    const personaMessage = {
      message_id: crypto.randomUUID(),
      conversation_id,
      sender_type: "persona",
      sender_id: conversation.persona_id,
      content: aiResponse.content,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      metadata: aiResponse.metadata
    };
    messages.push(personaMessage);
    await kvService.setConversationState(conversation_id, {
      ...state,
      messages,
      last_updated: (/* @__PURE__ */ new Date()).toISOString()
    });
    await d1Service.createInteraction({
      interaction_id: crypto.randomUUID(),
      source_persona: conversation.persona_id,
      topic: extractTopic(body.content),
      sentiment: aiResponse.metadata?.sentiment,
      context_refs: JSON.stringify(aiResponse.metadata?.topics || []),
      user_id: body.user_id
    });
    return jsonResponse2({
      user_message: userMessage,
      persona_message: personaMessage
    });
  }
  return jsonResponse2({ error: "Not found" }, 404);
}
__name(handleConversations, "handleConversations");
function extractTopic(text) {
  const words = text.toLowerCase().split(/\s+/);
  const commonTopics = ["technology", "science", "art", "philosophy", "politics", "culture"];
  for (const topic of commonTopics) {
    if (words.some((w) => w.includes(topic))) return topic;
  }
  return "general";
}
__name(extractTopic, "extractTopic");
function jsonResponse2(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(jsonResponse2, "jsonResponse");

// src/routes/interactions.ts
init_modules_watch_stub();
init_d1();
async function handleInteractions(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace("/api/interactions", "");
  const method = request.method;
  const d1Service = new D1Service(env.PERSONA_D1);
  if (method === "GET" && path === "") {
    const persona_id = url.searchParams.get("persona_id");
    const limit = parseInt(url.searchParams.get("limit") || "50");
    if (persona_id) {
      const interactions = await d1Service.getPersonaInteractions(persona_id, limit);
      return jsonResponse3(interactions);
    }
    return jsonResponse3({ error: "persona_id required" }, 400);
  }
  if (method === "GET" && path.startsWith("/relationships/")) {
    const persona_id = path.replace("/relationships/", "");
    const relationships = await d1Service.getPersonaRelationships(persona_id);
    return jsonResponse3(relationships);
  }
  if (method === "POST" && path === "/persona-to-persona") {
    const body = await request.json();
    if (!body.source_persona_id || !body.target_persona_id || !body.topic) {
      return jsonResponse3({ error: "source_persona_id, target_persona_id, and topic are required" }, 400);
    }
    const sourcePersona = await d1Service.getPersona(body.source_persona_id);
    const targetPersona = await d1Service.getPersona(body.target_persona_id);
    if (!sourcePersona || !targetPersona) {
      return jsonResponse3({ error: "Persona not found" }, 404);
    }
    const job_id = crypto.randomUUID();
    await d1Service.createJob({
      job_id,
      job_type: "persona_to_persona",
      status: "pending",
      payload: JSON.stringify(body),
      run_at: (/* @__PURE__ */ new Date()).toISOString()
    });
    return jsonResponse3({
      job_id,
      status: "queued",
      message: "Persona-to-persona interaction queued"
    }, 202);
  }
  return jsonResponse3({ error: "Not found" }, 404);
}
__name(handleInteractions, "handleInteractions");
function jsonResponse3(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(jsonResponse3, "jsonResponse");

// src/routes/network.ts
init_modules_watch_stub();
init_d1();
async function handleNetwork(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace("/api/network", "");
  const method = request.method;
  const d1Service = new D1Service(env.PERSONA_D1);
  if (method === "GET" && path === "/graph") {
    const graph = await d1Service.getNetworkGraph();
    return jsonResponse4(graph);
  }
  if (method === "GET" && path === "/stats") {
    const personas = await d1Service.listPersonas(1e3);
    const interactionsResult = await env.PERSONA_D1.prepare("SELECT COUNT(*) as total FROM interactions").first();
    const personaInteractionsResult = await env.PERSONA_D1.prepare("SELECT COUNT(DISTINCT source_persona) as count FROM interactions").first();
    const relationshipsResult = await env.PERSONA_D1.prepare('SELECT COUNT(DISTINCT source_persona || "-" || target_persona) as count FROM interactions WHERE target_persona IS NOT NULL').first();
    return jsonResponse4({
      total_personas: personas.length,
      total_interactions: interactionsResult?.total || 0,
      active_personas: personaInteractionsResult?.count || 0,
      total_relationships: relationshipsResult?.count || 0
    });
  }
  return jsonResponse4({ error: "Not found" }, 404);
}
__name(handleNetwork, "handleNetwork");
function jsonResponse4(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(jsonResponse4, "jsonResponse");

// src/routes/jobs.ts
init_modules_watch_stub();
init_d1();
init_jobs();
async function handleJobs(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace("/api/jobs", "");
  const method = request.method;
  const d1Service = new D1Service(env.PERSONA_D1);
  if (method === "POST" && path === "/process") {
    const processor = new JobProcessor(env);
    await processor.processPendingJobs();
    return jsonResponse5({ success: true, message: "Jobs processed" });
  }
  if (method === "GET" && path === "/pending") {
    const jobs = await d1Service.getPendingJobs(50);
    return jsonResponse5(jobs);
  }
  return jsonResponse5({ error: "Not found" }, 404);
}
__name(handleJobs, "handleJobs");
function jsonResponse5(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
__name(jsonResponse5, "jsonResponse");

// src/index.ts
var src_default = {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }
    try {
      if (pathname === "/api/health") {
        return jsonResponse6({ status: "ok", service: "PersonaSphere API" }, 200, corsHeaders);
      }
      if (pathname.startsWith("/api/personas")) {
        const response = await handlePersonas(request, env);
        return addCorsHeaders(response, corsHeaders);
      }
      if (pathname.startsWith("/api/conversations")) {
        const response = await handleConversations(request, env);
        return addCorsHeaders(response, corsHeaders);
      }
      if (pathname.startsWith("/api/interactions")) {
        const response = await handleInteractions(request, env);
        return addCorsHeaders(response, corsHeaders);
      }
      if (pathname.startsWith("/api/network")) {
        const response = await handleNetwork(request, env);
        return addCorsHeaders(response, corsHeaders);
      }
      if (pathname.startsWith("/api/jobs")) {
        const response = await handleJobs(request, env);
        return addCorsHeaders(response, corsHeaders);
      }
      return jsonResponse6({ error: "Not found" }, 404, corsHeaders);
    } catch (error) {
      console.error("Error:", error);
      return jsonResponse6(
        {
          error: "Internal server error",
          message: error instanceof Error ? error.message : "Unknown error"
        },
        500,
        corsHeaders
      );
    }
  },
  // Scheduled event for processing jobs (can be configured in wrangler.toml)
  async scheduled(event, env, ctx) {
    const { JobProcessor: JobProcessor2 } = await Promise.resolve().then(() => (init_jobs(), jobs_exports));
    const processor = new JobProcessor2(env);
    await processor.processPendingJobs();
  }
};
function jsonResponse6(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...headers
    }
  });
}
__name(jsonResponse6, "jsonResponse");
function addCorsHeaders(response, corsHeaders) {
  const newHeaders = new Headers(response.headers);
  Object.entries(corsHeaders).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
}
__name(addCorsHeaders, "addCorsHeaders");

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
init_modules_watch_stub();
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
init_modules_watch_stub();
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    return Response.json(error, {
      status: 500,
      headers: { "MF-Experimental-Error-Stack": "true" }
    });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;

// .wrangler/tmp/bundle-hGgIjK/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = src_default;

// node_modules/wrangler/templates/middleware/common.ts
init_modules_watch_stub();
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-hGgIjK/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
