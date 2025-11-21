# Debugging Guide - Agent Collaboration System

## 🔍 Backend Logging

The system now includes comprehensive logging throughout the backend. All logs are prefixed with tags for easy filtering:

### Log Tags

- `[INTERACTIONS]` - Interaction route handlers
- `[STREAM]` - Server-Sent Events streaming
- `[AI]` - AI service calls
- `[WEB_SEARCH]` - Web search operations

### Viewing Logs

**Local Development:**
```bash
cd persona-workers
npm run dev
# Logs will appear in the terminal
```

**Production (Cloudflare Workers):**
- Logs appear in Cloudflare Dashboard → Workers → Your Worker → Logs
- Or use `wrangler tail` command:
```bash
wrangler tail
```

## 🐛 Common Issues & Solutions

### Issue 1: "Status: pending" - No Messages Appearing

**Symptoms:**
- UI shows "Connection error - polling for updates..."
- Network tab shows many requests to `/api/interactions/:job_id/messages` returning `{"messages":[],"status":"pending"}`

**Causes:**
1. SSE endpoint not being hit correctly
2. Job not being processed
3. AI service not configured

**Debugging Steps:**

1. **Check if job is created:**
   Look for logs like:
   ```
   [INTERACTIONS] Creating job: <job_id>
   [INTERACTIONS] Job created successfully: <job_id>
   ```

2. **Check if SSE endpoint is hit:**
   Look for logs like:
   ```
   [INTERACTIONS] SSE stream requested for job_id: <job_id>
   [STREAM] Starting SSE stream for interaction: <job_id>
   ```

3. **Check if AI service is available:**
   Look for logs like:
   ```
   [AI] Using Workers AI (Llama 3.3)
   [AI] Workers AI response received
   ```
   OR
   ```
   [AI] ⚠️ No AI service configured - using development mock response
   ```

**Solutions:**

1. **If SSE endpoint not hit:**
   - Check browser console for CORS errors
   - Verify the URL: `http://localhost:8787/api/interactions/:job_id/stream`
   - Check network tab to see if request is being made

2. **If AI service not configured:**
   - For local development, configure AI Gateway in `wrangler.toml`:
   ```toml
   [vars]
   AI_GATEWAY_ENDPOINT = "https://api.openai.com/v1/chat/completions"
   AI_GATEWAY_TOKEN = "sk-your-api-key"
   ```
   - Or use an open-source model endpoint (see below)

3. **If job status stuck on "pending":**
   - The stream endpoint should automatically process the job
   - Check logs for: `[STREAM] Job status updated to 'processing'`

### Issue 2: Connection Errors

**Symptoms:**
- "Connection error - polling for updates..." message
- SSE connection fails immediately

**Debugging:**

1. **Check browser console:**
   - Look for EventSource errors
   - Check CORS errors
   - Verify EventSource readyState (should be 1 for OPEN)

2. **Check backend logs:**
   ```
   [STREAM] Starting SSE stream for interaction: <job_id>
   [STREAM] Initializing services...
   [STREAM] Fetching job: <job_id>
   ```

3. **Check CORS headers:**
   SSE endpoint should return:
   ```
   Access-Control-Allow-Origin: *
   Content-Type: text/event-stream
   ```

**Solutions:**

1. **CORS Issues:**
   - Verify `Access-Control-Allow-Origin: *` header is set
   - Check if request is being blocked by browser

2. **Network Issues:**
   - Verify worker is running: `http://localhost:8787/api/health`
   - Check firewall/antivirus blocking connections

### Issue 3: AI Service Not Working

**Symptoms:**
- Mock responses instead of real AI
- Errors in logs about AI service

**Debugging:**

Check logs for:
```
[AI] Using Workers AI (Llama 3.3)
[AI] Workers AI error: <error>
[AI] Falling back to AI Gateway
```

**Solutions:**

1. **Workers AI (Production):**
   - Automatically available in production
   - No configuration needed
   - Check if model name is correct: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`

2. **AI Gateway (Local Development):**
   - Configure in `wrangler.toml`:
   ```toml
   [vars]
   AI_GATEWAY_ENDPOINT = "https://api.openai.com/v1/chat/completions"
   AI_GATEWAY_TOKEN = "sk-your-key"
   ```

3. **Open-Source Models:**
   - Use Hugging Face Inference API:
   ```toml
   AI_GATEWAY_ENDPOINT = "https://api-inference.huggingface.co/models/meta-llama/Llama-3.1-8B-Instruct"
   AI_GATEWAY_TOKEN = "hf_your_token"
   ```
   - Or use Ollama (local):
   ```toml
   AI_GATEWAY_ENDPOINT = "http://localhost:11434/api/generate"
   AI_GATEWAY_TOKEN = ""  # Not needed for Ollama
   ```

## 📊 Log Flow Example

Here's what a successful interaction should look like in logs:

```
[INTERACTIONS] Creating job: abc-123-def
[INTERACTIONS] Job created successfully: abc-123-def
[INTERACTIONS] SSE stream requested for job_id: abc-123-def
[STREAM] Starting SSE stream for interaction: abc-123-def
[STREAM] Initializing services...
[STREAM] Fetching job: abc-123-def
[STREAM] Job found: {"job_id":"abc-123-def","status":"pending","type":"persona_to_persona"}
[STREAM] Job status updated to 'processing'
[STREAM] Payload: {"source_persona_id":"...","target_persona_id":"...","topic":"..."}
[STREAM] Personas found - Source: Dr. Sarah Chen, Target: Alex Developer
[STREAM] Starting 3 turns of conversation
[STREAM] Turn 1/3
[STREAM] Performing web research on topic: ...
[STREAM] Web research completed, context length: 500
[STREAM] Generating AI response for Dr. Sarah Chen...
[AI] Using Workers AI (Llama 3.3)
[AI] Workers AI response received (length: 250)
[STREAM] AI response generated (length: 250)
[STREAM] Alex Developer is thinking...
[STREAM] Generating AI response for Alex Developer...
[AI] Using Workers AI (Llama 3.3)
[AI] Workers AI response received (length: 200)
[STREAM] AI response generated (length: 200)
[STREAM] All turns completed
[STREAM] Job status updated to 'completed'
[STREAM] Closing stream
```

## 🔧 Using Open-Source Models

### Option 1: Hugging Face Inference API

1. Get API token from [Hugging Face](https://huggingface.co/settings/tokens)
2. Update `wrangler.toml`:
```toml
[vars]
AI_GATEWAY_ENDPOINT = "https://api-inference.huggingface.co/models/meta-llama/Llama-3.1-8B-Instruct"
AI_GATEWAY_TOKEN = "hf_your_token_here"
```

Note: You'll need to modify `callAIGateway` to handle Hugging Face's API format.

### Option 2: Ollama (Local)

1. Install Ollama: https://ollama.ai
2. Run model: `ollama run llama3.1:8b`
3. Update `wrangler.toml`:
```toml
[vars]
AI_GATEWAY_ENDPOINT = "http://localhost:11434/api/generate"
AI_GATEWAY_TOKEN = ""
```

### Option 3: LocalAI

1. Run LocalAI: https://localai.io
2. Configure endpoint in `wrangler.toml`

## 📝 Adding More Logging

To add logging to a new component:

```typescript
console.log(`[TAG] Your log message`, { data: 'value' });
console.error(`[TAG] Error message`, error);
```

Replace `[TAG]` with your component tag (e.g., `[COORDINATOR]`, `[WEB_SEARCH]`).

## 🎯 Quick Debug Checklist

- [ ] Worker is running (`npm run dev` in `persona-workers`)
- [ ] Frontend is running (`npm run dev` in `persona-pages`)
- [ ] Check browser console for errors
- [ ] Check worker terminal for logs
- [ ] Verify job is created (look for `[INTERACTIONS] Creating job`)
- [ ] Verify SSE endpoint is hit (look for `[STREAM] Starting SSE stream`)
- [ ] Verify AI service is configured (look for `[AI] Using...`)
- [ ] Check network tab for failed requests
- [ ] Verify CORS headers are set correctly


