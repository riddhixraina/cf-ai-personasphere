# Cloudflare Workers AI Setup Guide

## ✅ Workers AI is Automatically Available!

Cloudflare Workers AI provides access to powerful AI models **for free** (with generous limits) and works in both **production** and **local development**.

## 🚀 Quick Start

### 1. Make Sure You're Logged In

```bash
cd persona-workers
wrangler login
```

This authenticates with Cloudflare and enables Workers AI access.

### 2. Verify Workers AI is Available

When you run `wrangler dev`, you should see in the logs:
```
[APP] Workers AI binding status: ✅ Available
[APP] ✅ Workers AI is ready to use
```

If you see `❌ NOT Available`, see troubleshooting below.

### 3. Run Your Worker

```bash
npm run dev
```

The AI service will automatically use Workers AI - **no configuration needed!**

## 📋 Available Models

The code is configured to use:
- **`@cf/meta/llama-3.3-70b-instruct-fp8-fast`** (Recommended - 70B model, fast inference)

Other available models you can use:
- `@cf/meta/llama-3.1-8b-instruct-awq` (8B model, faster, less capable)
- `@cf/meta/llama-3.2-3b-instruct` (3B model, fastest, least capable)
- `@cf/mistral/mistral-7b-instruct-v0.1` (Mistral model)

To change the model, edit `persona-workers/src/utils/ai.ts` and replace the model name.

## 🔍 How It Works

1. **No Configuration Needed**: Workers AI is automatically available via the `env.AI` binding
2. **Works Locally**: `wrangler dev` provides Workers AI access
3. **Free Tier**: 10,000 requests/day (more than enough for development)
4. **Production Ready**: Automatically works when deployed

## 🐛 Troubleshooting

### Issue: "Workers AI binding status: ❌ NOT Available"

**Solution 1: Login to Cloudflare**
```bash
wrangler login
```

**Solution 2: Use Remote Mode**
If local Workers AI isn't working, use remote mode (uses production Workers AI):
```bash
wrangler dev --remote
```

**Solution 3: Check Account**
- Make sure your Cloudflare account has Workers AI enabled
- Free accounts have Workers AI enabled by default
- Check: https://dash.cloudflare.com → Workers & Pages → AI

### Issue: "AI service unavailable" Error

**Check the logs:**
```
[AI] ❌ Workers AI error: <error message>
```

**Common causes:**
1. **Not logged in**: Run `wrangler login`
2. **Rate limit**: You've exceeded the free tier (10K requests/day)
3. **Model name typo**: Check the model name is correct
4. **Network issue**: Check your internet connection

**Solutions:**
- Run `wrangler login` again
- Wait a few minutes if rate limited
- Check model name in `ai.ts`
- Try `wrangler dev --remote`

### Issue: Still Getting Mock Responses

**Check logs for:**
```
[AI] ✅ Using Workers AI (Llama 3.3 70B)
```

If you see this, Workers AI is working! If you see:
```
[AI] ⚠️ No AI service configured - using development mock response
```

Then Workers AI is not available. Follow troubleshooting steps above.

## 📊 Monitoring Usage

### Check Your Usage

1. Go to [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Navigate to **Workers & Pages** → **AI**
3. View your usage and limits

### Free Tier Limits

- **10,000 requests/day** (resets daily)
- **No credit card required**
- **Automatic scaling** (pay-as-you-go after free tier)

## 🎯 Production Deployment

When you deploy to production:

```bash
wrangler deploy
```

Workers AI is **automatically available** - no additional configuration needed!

## 💡 Tips

1. **Always use `wrangler login`** before development
2. **Check logs** - they'll tell you if Workers AI is available
3. **Use `--remote` flag** if local AI isn't working: `wrangler dev --remote`
4. **Monitor usage** in Cloudflare dashboard to avoid rate limits

## 🔗 Resources

- [Workers AI Documentation](https://developers.cloudflare.com/workers-ai/)
- [Available Models](https://developers.cloudflare.com/workers-ai/models/)
- [Pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)

## ✅ Verification Checklist

- [ ] Run `wrangler login`
- [ ] See `✅ Workers AI is ready to use` in logs
- [ ] See `[AI] ✅ Using Workers AI` when making requests
- [ ] No mock responses in the UI
- [ ] Real AI responses from Llama 3.3

If all checked, you're good to go! 🎉


