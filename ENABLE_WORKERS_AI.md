# Enable Workers AI in Production

## 🚨 Issue
Workers AI is not available in your deployed Worker, even though it's deployed to production.

## ✅ Solution: Enable Workers AI in Cloudflare Dashboard

Workers AI needs to be **explicitly enabled** in your Cloudflare account. Here's how:

### Step 1: Enable Workers AI
1. Go to: https://dash.cloudflare.com
2. Navigate to: **Workers & Pages** → **Workers AI**
3. Click **"Enable Workers AI"** or **"Get Started"**
4. Accept any terms if prompted

### Step 2: Verify It's Enabled
1. Go to: **Workers & Pages** → **persona-workers** (your Worker)
2. Check the **Settings** tab
3. Look for **Workers AI** section
4. It should show as enabled

### Step 3: Redeploy Worker (if needed)
After enabling, redeploy:
```bash
cd persona-workers
wrangler deploy
```

## 🔍 Alternative: Check Account Limits

Some Cloudflare accounts (especially free tier) may have Workers AI enabled automatically, but you should verify:

1. Go to Cloudflare Dashboard
2. Check **Workers & Pages** → **Overview**
3. Look for **Workers AI** in the left sidebar
4. If it's not there, you may need to:
   - Upgrade your account, OR
   - Use AI Gateway as a fallback

## 🛠️ Temporary Workaround: Use AI Gateway

If Workers AI isn't available, you can use OpenAI or another provider:

1. Get an OpenAI API key: https://platform.openai.com/api-keys
2. Update `wrangler.toml`:
```toml
[vars]
AI_GATEWAY_ENDPOINT = "https://api.openai.com/v1/chat/completions"
AI_GATEWAY_TOKEN = "sk-your-openai-api-key-here"
```
3. Redeploy: `wrangler deploy`

## 📝 Check Current Status

Test if Workers AI is available:
```bash
curl https://persona-workers.rrp4822.workers.dev/api/health
```

Check Worker logs:
```bash
wrangler tail
```

Look for: `[APP] Workers AI binding status: ✅ Available` or `❌ NOT Available`

## 🎯 Most Likely Fix

**Enable Workers AI in Cloudflare Dashboard** - this is usually the issue. Workers AI is a separate service that needs to be enabled in your account.


