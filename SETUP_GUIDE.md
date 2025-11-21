# Cloudflare Services Setup Guide

This guide walks you through configuring all Cloudflare services for PersonaSphere.

## 📋 Prerequisites

- Cloudflare account (sign up at [cloudflare.com](https://www.cloudflare.com))
- Wrangler CLI installed: `npm install -g wrangler`
- Authenticated with Cloudflare: `wrangler login`

## 1. 🤖 Workers AI Setup (Recommended - FREE!)

**Workers AI is automatically available!** No setup needed - it's built into Cloudflare Workers.

### What is Workers AI?

Workers AI runs AI models directly on Cloudflare's edge network:
- ✅ **FREE tier**: 10,000 requests/day
- ✅ **No API keys needed**
- ✅ **Low latency** (runs on edge)
- ✅ **Built-in models**: Llama, Mistral, embeddings, etc.

### Available Models

**Text Generation (Chat):**
- `@cf/meta/llama-3.1-8b-instruct-awq` (recommended - fast & capable)
- `@cf/meta/llama-3.2-3b-instruct` (smaller, faster)
- `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (larger, more capable)
- `@cf/mistral/mistral-7b-instruct-v0.1`

**Embeddings:**
- `@cf/baai/bge-base-en-v1.5` (384 dimensions - recommended)
- `@cf/baai/bge-large-en-v1.5` (1024 dimensions)
- `@cf/baai/bge-small-en-v1.5` (384 dimensions, smaller)

### Configuration

**No configuration needed!** Workers AI is automatically available via `env.AI` binding.

The code will automatically use Workers AI. If you want to use a different model, edit `persona-workers/src/utils/ai.ts`:

```typescript
// Change the model name here
const response = await this.ai.run('@cf/meta/llama-3.2-3b-instruct', {
  messages: conversationMessages,
  // ...
});
```

### Testing Workers AI

```bash
cd persona-workers
npm run dev

# Test in browser: http://localhost:8787/api/health
```

---

## 2. 🔐 AI Gateway Setup (Optional - Fallback)

AI Gateway routes your LLM requests through Cloudflare for caching, rate limiting, and analytics. **Only needed if you want to use external providers like OpenAI.**

### Step 1: Create AI Gateway

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **AI** → **AI Gateway** (or search for "AI Gateway" in the dashboard)
3. Click **Create Gateway**
4. Give it a name (e.g., "persona-sphere-gateway")
5. Select your LLM provider:
   - **OpenAI** (recommended for GPT models)
   - **Anthropic** (for Claude models)
   - **Google** (for Gemini models)
   - Or **Custom** for other providers

### Step 2: Configure Provider

**For OpenAI:**
1. Enter your OpenAI API key
2. Select default model (e.g., `gpt-4o-mini` or `gpt-4`)
3. Configure rate limits if needed

**For Anthropic:**
1. Enter your Anthropic API key
2. Select default model (e.g., `claude-3-haiku-20240307`)

### Step 3: Get Endpoint and Token

1. After creating the gateway, you'll see:
   - **Endpoint URL**: `https://gateway.ai.cloudflare.com/v1/ACCOUNT_TAG/GATEWAY_NAME/openai/...`
   - **API Token**: Click "Generate Token" or use your Cloudflare API token

2. **Update `wrangler.toml`:**
   ```toml
   [vars]
   AI_GATEWAY_ENDPOINT = "https://gateway.ai.cloudflare.com/v1/YOUR_ACCOUNT_TAG/YOUR_GATEWAY_NAME/openai/chat/completions"
   AI_GATEWAY_TOKEN = "your-api-token-here"
   ```

### Alternative: Use Direct Provider API

If you prefer to use OpenAI/Anthropic directly (without AI Gateway):

```toml
[vars]
AI_GATEWAY_ENDPOINT = "https://api.openai.com/v1/chat/completions"
AI_GATEWAY_TOKEN = "sk-your-openai-api-key"
```

**Note:** The code will automatically fallback to AI Gateway if Workers AI fails. Workers AI is used first (preferred).

---

## 2. 🪣 R2 Bucket Setup (Optional)

R2 is Cloudflare's object storage for large files, persona metadata, and media.

### Step 1: Create R2 Bucket

**Via Wrangler CLI:**
```bash
cd persona-workers
wrangler r2 bucket create persona-sphere
```

**Via Dashboard:**
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **R2** → **Create bucket**
3. Name it `persona-sphere`
4. Choose a location (or leave default)

### Step 2: Configure in wrangler.toml

1. Get your account ID:
   ```bash
   wrangler whoami
   ```

2. **Update `wrangler.toml`:**
   ```toml
   [[r2_buckets]]
   binding = "PERSONA_R2"
   bucket_name = "persona-sphere"
   ```

3. **For local development**, you may need to add:
   ```toml
   [dev]
   r2_buckets = [
     { binding = "PERSONA_R2", bucket_name = "persona-sphere" }
   ]
   ```

### Step 3: Verify Setup

```bash
# List buckets
wrangler r2 bucket list

# Test upload (optional)
echo "test" > test.txt
wrangler r2 object put persona-sphere/test.txt --file=test.txt
```

---

## 3. 🔍 Vectorize Index Setup (Optional)

Vectorize provides semantic search using vector embeddings for finding similar personas and interactions.

### Step 1: Create Vectorize Index

**Via Dashboard (Recommended):**
1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Navigate to **AI** → **Vectorize**
3. Click **Create Index**
4. Configure:
   - **Index Name**: `persona-space`
   - **Dimensions**: `384` (or `1536` for OpenAI embeddings)
   - **Metric**: `cosine` (recommended for text similarity)
   - **Description**: "Persona embeddings and interaction vectors"

**Via Wrangler CLI:**
```bash
wrangler vectorize create persona-space \
  --dimensions=384 \
  --metric=cosine
```

### Step 2: Get Index ID

After creation, you'll see the index ID in the dashboard or via:
```bash
wrangler vectorize list
```

### Step 3: Configure in wrangler.toml

**Update `wrangler.toml`:**
```toml
[vectorize]
binding = "PERSONA_VECTORIZE"
index_name = "persona-space"
```

**Note:** For local development, Vectorize may not be fully supported. You can test without it, and the code will gracefully handle its absence.

### Step 4: Update Embedding Dimensions

The code automatically uses Workers AI embeddings (`@cf/baai/bge-base-en-v1.5`) which are **384 dimensions**.

If you want to use a different embedding model, update `persona-workers/src/utils/vectorize.ts`:

```typescript
// Current: BGE base (384 dimensions)
const response = await ai.run('@cf/baai/bge-base-en-v1.5', {
  text: [text],
});

// Alternative: BGE large (1024 dimensions) - update Vectorize index dimensions too!
const response = await ai.run('@cf/baai/bge-large-en-v1.5', {
  text: [text],
});
```

**Note:** If you change embedding dimensions, you must recreate your Vectorize index with matching dimensions!

---

## 4. ✅ Complete Configuration Checklist

### Required Services

- [x] **D1 Database** - Already configured in `wrangler.toml`
- [x] **KV Namespaces** - Already configured in `wrangler.toml`
- [x] **Workers AI** - Automatically available! No setup needed.
- [ ] **AI Gateway** - Optional (only if you want external providers as fallback)

### Optional Services

- [ ] **R2 Bucket** - Uncomment in `wrangler.toml` and create bucket
- [ ] **Vectorize Index** - Uncomment in `wrangler.toml` and create index

### Final wrangler.toml Example

```toml
name = "persona-workers"
main = "src/index.ts"
compatibility_date = "2025-11-09"
workers_dev = true

[[d1_databases]]
binding = "PERSONA_D1"
database_name = "persona_db"
database_id = "bd8f56a0-4244-4f28-8b2b-94d47eda4c5e"

[[kv_namespaces]]
binding = "PERSONA_STATES"
id = "4017b57938b0447f961ec1ea28a26d10"

[[kv_namespaces]]
binding = "SESSION_STATES"
id = "4b746b0bc5bf48c4820ce1ff335866af"

# R2 Bucket (uncomment after creating)
[[r2_buckets]]
binding = "PERSONA_R2"
bucket_name = "persona-sphere"

# Vectorize Index (uncomment after creating)
[vectorize]
binding = "PERSONA_VECTORIZE"
index_name = "persona-space"

# Scheduled event for processing background jobs
[[triggers.crons]]
cron = "*/5 * * * *"

[vars]
# Workers AI is automatically available via env.AI (no config needed!)
# Optional: AI Gateway for external providers (fallback)
AI_GATEWAY_ENDPOINT = ""
AI_GATEWAY_TOKEN = ""

# JWT Configuration (for future auth)
JWT_AUDIENCE = "persona-sphere"
JWT_ISSUER = "persona-sphere"

[dev]
port = 8787
```

---

## 5. 🧪 Testing Your Configuration

### Test AI Gateway

```bash
# In persona-workers directory
npm run dev

# In another terminal
curl http://localhost:8787/api/health
```

### Test R2 (if enabled)

```typescript
// Add to a test route temporarily
const testR2 = async (env: Env) => {
  if (env.PERSONA_R2) {
    await env.PERSONA_R2.put('test.txt', 'Hello R2!');
    const obj = await env.PERSONA_R2.get('test.txt');
    return obj?.text();
  }
  return 'R2 not configured';
};
```

### Test Vectorize (if enabled)

```typescript
// Add to a test route temporarily
const testVectorize = async (env: Env) => {
  if (env.PERSONA_VECTORIZE) {
    const testEmbedding = new Array(384).fill(0.1);
    await env.PERSONA_VECTORIZE.upsert([{
      id: 'test-1',
      values: testEmbedding,
      metadata: { type: 'test' }
    }]);
    return 'Vectorize working!';
  }
  return 'Vectorize not configured';
};
```

---

## 6. 🚨 Troubleshooting

### AI Gateway Issues

**Problem:** "AI Gateway error: 401 Unauthorized"
- **Solution:** Check your API token is correct in `wrangler.toml`

**Problem:** "AI Gateway error: 404 Not Found"
- **Solution:** Verify the endpoint URL matches your gateway configuration

### R2 Issues

**Problem:** "R2 bucket not found"
- **Solution:** Ensure bucket name matches exactly in `wrangler.toml`

**Problem:** "Permission denied"
- **Solution:** Run `wrangler login` to authenticate

### Vectorize Issues

**Problem:** "Vectorize index not found"
- **Solution:** Verify index name matches in `wrangler.toml`

**Problem:** "Dimension mismatch"
- **Solution:** Ensure embedding dimensions match index dimensions

---

## 7. 📚 Additional Resources

- [Cloudflare AI Gateway Docs](https://developers.cloudflare.com/ai-gateway/)
- [Cloudflare R2 Docs](https://developers.cloudflare.com/r2/)
- [Cloudflare Vectorize Docs](https://developers.cloudflare.com/vectorize/)
- [Wrangler CLI Docs](https://developers.cloudflare.com/workers/wrangler/)

---

## 8. 💰 Cost Considerations

### Free Tier Limits

- **D1**: 5GB storage, 5M reads/day, 100K writes/day
- **KV**: 100K reads/day, 1K writes/day
- **R2**: 10GB storage, 1M Class A ops/month
- **Vectorize**: 5M vector operations/month
- **Workers**: 100K requests/day
- **AI Gateway**: Pay-as-you-go for LLM API calls

### Recommended for MVP

All services fit comfortably within free tier limits for development and small-scale testing.

---

**Need Help?** Check the [main README](./README.md) or open an issue!

