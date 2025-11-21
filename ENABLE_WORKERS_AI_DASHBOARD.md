# How to Enable Workers AI in Cloudflare Dashboard

## 📋 Step-by-Step Guide

### Method 1: Via Workers AI Section (Recommended)

1. **Log in to Cloudflare Dashboard**
   - Go to: https://dash.cloudflare.com
   - Sign in with your account

2. **Navigate to Workers AI**
   - In the left sidebar, click **"Workers & Pages"**
   - Look for **"Workers AI"** in the left sidebar (under Workers & Pages)
   - Click on **"Workers AI"**

3. **Enable Workers AI**
   - If you see a **"Get Started"** or **"Enable Workers AI"** button, click it
   - Accept any terms of service if prompted
   - Wait for activation (usually instant)

### Method 2: Via Workers Overview

1. **Go to Workers & Pages**
   - Navigate to: **Workers & Pages** → **Overview**

2. **Find Workers AI Section**
   - Look for a card or section about **"Workers AI"**
   - Click **"Enable"** or **"Get Started"**

### Method 3: Via Your Worker Settings

1. **Go to Your Worker**
   - Navigate to: **Workers & Pages** → **persona-workers**

2. **Check Settings**
   - Go to **Settings** tab
   - Look for **"Workers AI"** or **"AI"** section
   - Enable if there's an option

## ✅ Verify It's Enabled

### Check 1: Health Endpoint
Visit: `https://persona-workers.rrp4822.workers.dev/api/health`

You should see:
```json
{
  "status": "ok",
  "service": "PersonaSphere API",
  "workers_ai_available": true,
  "message": "Workers AI is available ✅"
}
```

### Check 2: Worker Logs
```bash
cd persona-workers
wrangler tail
```

Look for: `[APP] Workers AI binding status: ✅ Available`

### Check 3: Redeploy and Check Bindings
After enabling, redeploy:
```bash
wrangler deploy
```

The output should show Workers AI is available (though it may not explicitly list it in bindings - that's normal).

## 🎯 Important Notes

According to [Cloudflare Workers AI documentation](https://developers.cloudflare.com/workers-ai/):

- ✅ **Available on Free and Paid plans** - No upgrade needed
- ✅ **No configuration needed** - Once enabled, `env.AI` is automatically available
- ✅ **50+ models available** - Including Llama 3.3 70B

## 🐛 If You Don't See "Workers AI" Option

1. **Check Account Type**
   - Workers AI should be available on all plans
   - Make sure you're logged into the correct account

2. **Try Direct Link**
   - Go to: https://dash.cloudflare.com → Workers & Pages → Workers AI
   - Or: https://dash.cloudflare.com/workers-ai

3. **Check Region**
   - Some features may vary by region
   - Try accessing from a different location if needed

4. **Contact Support**
   - If Workers AI option is completely missing, contact Cloudflare support
   - They can enable it for your account

## 🚀 After Enabling

1. **Redeploy Worker**:
   ```bash
   cd persona-workers
   wrangler deploy
   ```

2. **Test Agent Collaboration**:
   - Visit your deployed Pages site
   - Click "Watch Collaboration"
   - Enter a topic
   - Should work with real AI now!

## 📝 Quick Checklist

- [ ] Logged into Cloudflare Dashboard
- [ ] Navigated to Workers & Pages → Workers AI
- [ ] Clicked "Enable" or "Get Started"
- [ ] Accepted terms (if prompted)
- [ ] Verified via `/api/health` endpoint
- [ ] Redeployed Worker
- [ ] Tested agent collaboration

## 🔗 Resources

- [Workers AI Documentation](https://developers.cloudflare.com/workers-ai/)
- [Get Started Guide](https://developers.cloudflare.com/workers-ai/get-started)
- [Available Models](https://developers.cloudflare.com/workers-ai/models/)


