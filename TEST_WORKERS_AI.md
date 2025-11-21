# Test if Workers AI is Working

Since you can see the Workers AI dashboard, it's enabled! Let's verify it's working in your Worker.

## ✅ Quick Test

### Step 1: Check Health Endpoint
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

If it says `"workers_ai_available": false`, then the Worker isn't detecting Workers AI.

### Step 2: Test Directly with a Simple Worker

Create a test file to verify Workers AI works:

1. **Create test file**: `test-ai.js`
```javascript
export default {
  async fetch(request, env) {
    if (!env.AI) {
      return new Response('Workers AI NOT available', { status: 500 });
    }
    
    try {
      const response = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
        messages: [{ role: 'user', content: 'Say hello' }]
      });
      
      return new Response(JSON.stringify({ 
        success: true, 
        response: response 
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (error) {
      return new Response(JSON.stringify({ 
        success: false, 
        error: error.message 
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
};
```

2. **Deploy test**:
```bash
wrangler deploy --name test-ai-worker --compatibility-date=2024-01-01
```

3. **Test it**: Visit the test worker URL

### Step 3: Check Worker Logs

```bash
cd persona-workers
wrangler tail
```

Look for the first log message:
- `[APP] Workers AI binding status: ✅ Available` = Good!
- `[APP] Workers AI binding status: ❌ NOT Available` = Problem

## 🔧 If Workers AI Shows as NOT Available

Even though you can see the dashboard, the Worker might not have access. Try:

1. **Redeploy the Worker**:
```bash
cd persona-workers
wrangler deploy
```

2. **Check if you need to enable it per Worker**:
   - Go to: Workers & Pages → persona-workers → Settings
   - Look for "Workers AI" or "AI" section
   - Enable if there's an option

3. **Verify account permissions**:
   - Make sure you're the account owner or have admin access
   - Workers AI should work automatically, but sometimes needs account-level enablement

## 🎯 Most Likely Solution

Since you can see the Workers AI dashboard:
1. **Redeploy your Worker** - Sometimes Workers AI needs a fresh deployment
2. **Check the health endpoint** - See if it detects Workers AI now
3. **If still not working** - The Worker code might need adjustment

Let me know what the `/api/health` endpoint shows!


