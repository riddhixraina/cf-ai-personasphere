# Production Deployment Guide

## 🚀 Quick Deploy to Production

### Prerequisites
1. ✅ Cloudflare account with Workers AI enabled
2. ✅ D1 database created and schema applied
3. ✅ KV namespaces created (production + preview)
4. ✅ Logged in: `wrangler login`

### Step 1: Verify Configuration

Check `persona-workers/wrangler.toml`:
- ✅ D1 database ID is set
- ✅ KV namespace IDs are set
- ✅ Durable Object binding is commented out (or deploy first to register it)

### Step 2: Deploy Worker

```bash
cd persona-workers
wrangler deploy
```

This will:
- Deploy the Worker to production
- Register Durable Objects (if uncommented)
- Make Workers AI available automatically
- Use production KV namespaces

### Step 3: Deploy Frontend (Pages)

```bash
cd persona-pages
npm run build
wrangler pages deploy dist
```

Or use Cloudflare Pages dashboard:
1. Connect your Git repository
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Set environment variable: `VITE_API_URL` = your Worker URL

### Step 4: Update Frontend API URL

After deployment, update `persona-pages/.env.production`:
```
VITE_API_URL=https://persona-workers.YOUR_SUBDOMAIN.workers.dev
```

Or set it in Cloudflare Pages dashboard → Settings → Environment Variables

## 📋 Production Checklist

- [ ] D1 database schema applied: `wrangler d1 execute persona_db --file=./schema.sql`
- [ ] KV namespaces created (production)
- [ ] KV namespaces created (preview for dev)
- [ ] Worker deployed: `wrangler deploy`
- [ ] Frontend deployed to Pages
- [ ] Environment variables set
- [ ] Workers AI enabled in Cloudflare dashboard
- [ ] Test agent collaboration in production

## 🔧 Configuration Files

### `wrangler.toml` - Production Ready
- Uses production D1 database
- Uses production KV namespaces
- Workers AI automatically available
- Durable Objects can be enabled after first deployment

### Environment Variables
- `VITE_API_URL` - Frontend needs this to point to your Worker
- `AI_GATEWAY_ENDPOINT` - Optional (Workers AI is preferred)
- `AI_GATEWAY_TOKEN` - Optional (Workers AI is preferred)

## 🎯 What Works in Production

✅ **Workers AI** - Automatically available (Llama 3.3 70B)
✅ **D1 Database** - Persistent storage
✅ **KV Namespaces** - Session and persona states
✅ **Durable Objects** - Workflow coordination (after first deploy)
✅ **SSE Streaming** - Real-time agent interactions
✅ **Web Search** - Agent research capabilities

## 🐛 Troubleshooting

### Workers AI Not Available
- Check Cloudflare dashboard → Workers AI is enabled
- Verify account has Workers AI access
- Check logs: `wrangler tail`

### Durable Object Errors
- Deploy first: `wrangler deploy`
- Then uncomment Durable Object binding in `wrangler.toml`
- Redeploy: `wrangler deploy`

### Frontend Can't Connect
- Check `VITE_API_URL` environment variable
- Verify CORS headers in Worker
- Check browser console for errors

## 📊 Monitoring

After deployment:
1. Check Worker logs: `wrangler tail`
2. Monitor in Cloudflare dashboard
3. Check D1 database in dashboard
4. Monitor KV usage

## 🎉 Success!

Once deployed, your multi-agent system will:
- Use real Workers AI (Llama 3.3 70B)
- Support real-time agent collaboration
- Persist data in D1 and KV
- Stream interactions via SSE


