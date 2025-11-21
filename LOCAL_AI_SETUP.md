# Local AI Setup for Testing

To test with **real AI responses** (not mock) in local development, you need to configure AI Gateway with a real provider.

## Quick Setup: OpenAI (Recommended)

### Step 1: Get OpenAI API Key

1. Go to [OpenAI API Keys](https://platform.openai.com/api-keys)
2. Create a new API key
3. Copy the key (starts with `sk-`)

### Step 2: Configure in wrangler.toml

Edit `persona-workers/wrangler.toml`:

```toml
[vars]
# For local testing with real AI (OpenAI)
AI_GATEWAY_ENDPOINT = "https://api.openai.com/v1/chat/completions"
AI_GATEWAY_TOKEN = "sk-your-openai-api-key-here"

# ... rest of config
```

### Step 3: Restart Dev Server

```bash
# Stop the current dev server (Ctrl+C)
# Then restart:
cd persona-workers
npm run dev
```

### Step 4: Test

Now when you chat with personas, you'll get real AI responses from OpenAI!

---

## Alternative: Use Cloudflare AI Gateway

If you prefer to use Cloudflare AI Gateway (which provides caching, rate limiting, etc.):

### Step 1: Create AI Gateway

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com/) → **AI** → **AI Gateway**
2. Click **Create Gateway**
3. Name it (e.g., "persona-sphere-dev")
4. Select **OpenAI** as provider
5. Enter your OpenAI API key
6. Copy the endpoint URL and token

### Step 2: Configure in wrangler.toml

```toml
[vars]
AI_GATEWAY_ENDPOINT = "https://gateway.ai.cloudflare.com/v1/YOUR_ACCOUNT/YOUR_GATEWAY/openai/chat/completions"
AI_GATEWAY_TOKEN = "your-cloudflare-token-here"
```

---

## Cost Considerations

**OpenAI Pricing:**
- `gpt-4o-mini`: ~$0.15 per 1M input tokens, $0.60 per 1M output tokens
- Very affordable for testing (a few cents per conversation)

**Free Alternatives:**
- Workers AI (free tier: 10K requests/day) - but only works in production
- For local dev, you'll need to use a paid provider or accept mock responses

---

## Verify It's Working

When you send a message, check the console. You should see:
- ✅ Real AI responses (no warning messages)
- ❌ If you see "⚠️ No AI service configured", check your `wrangler.toml` configuration

---

## Troubleshooting

**Problem:** Still getting mock responses
- Check that `AI_GATEWAY_ENDPOINT` and `AI_GATEWAY_TOKEN` are set in `wrangler.toml`
- Restart the dev server after changing `wrangler.toml`
- Check the console for error messages

**Problem:** "AI Gateway error: 401 Unauthorized"
- Your API key is incorrect or expired
- Regenerate the key and update `wrangler.toml`

**Problem:** "AI Gateway error: 429 Too Many Requests"
- You've hit rate limits
- Wait a moment and try again
- Consider using Cloudflare AI Gateway for better rate limiting

---

## Production Note

When you deploy to production, Workers AI will automatically work (no configuration needed), and you won't need OpenAI API keys. This setup is only for local development testing.


