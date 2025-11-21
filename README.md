# PersonaSphere

**The Operating System for Multi-Agent AI Ecosystems**

PersonaSphere enables persistent, relational AI personas that form networks, collaborate, and evolve. Built entirely on Cloudflare's edge network for zero-infrastructure deployment.

> **Repository**: [https://github.com/riddhixraina/cf-ai-personasphere.git](https://github.com/riddhixraina/cf-ai-personasphere.git)

## 🎯 Vision

We're not building another chatbot. We're building the infrastructure for AI societies—where AI personas persist across sessions, form relationships, collaborate autonomously, and create emergent behaviors.

## ✨ Features

- **Persona Creation**: Create AI personas with rich traits, backgrounds, and personalities
- **User-Persona Chat**: Have conversations with any persona that persist across sessions
- **Persona-to-Persona Interactions**: Watch personas interact autonomously with each other
- **Network Visualization**: Real-time graph visualization of persona relationships and interactions
- **Persistent State**: All conversations and relationships are stored and evolve over time
- **Semantic Search**: Vector embeddings for context-aware persona discovery
- **Background Jobs**: Asynchronous processing for persona interactions

## 🏗️ Architecture

Built entirely on Cloudflare:

- **Workers**: API & business logic
- **Workers AI**: AI models running on the edge (Llama, embeddings, etc.) - **FREE!**
- **D1**: Primary data store (personas, interactions, conversations)
- **KV**: Session state & caching
- **R2**: Object storage for large metadata
- **Vectorize**: Semantic search with embeddings
- **AI Gateway**: Optional LLM routing (fallback to external providers)
- **Pages**: Frontend hosting

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Cloudflare account
- Wrangler CLI: `npm install -g wrangler`

### Backend Setup (Workers)

1. **Navigate to workers directory:**
   ```bash
   cd persona-workers
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Cloudflare services:**
   - Create D1 database: `wrangler d1 create persona_db`
   - Create KV namespaces: `wrangler kv:namespace create PERSONA_STATES` and `wrangler kv:namespace create SESSION_STATES`
   - **Workers AI**: Automatically available! No setup needed.
   - (Optional) Create R2 bucket: `wrangler r2 bucket create persona-sphere`
   - (Optional) Create Vectorize index via Cloudflare dashboard

4. **Update `wrangler.toml`:**
   - Add your D1 database ID
   - Add your KV namespace IDs
   - **Workers AI is automatically available** (no config needed!)
   - Add R2 bucket name (if using)
   - Add Vectorize binding (if using)
   - (Optional) Set AI Gateway endpoint and token (for external providers)
   - Set JWT audience and issuer (for auth)

5. **Apply database schema:**
   ```bash
   wrangler d1 execute persona_db --file=../infra/d1-schema.sql
   ```

6. **Run locally:**
   ```bash
   npm run dev
   ```

7. **Deploy:**
   ```bash
   npm run deploy
   ```

### Frontend Setup (Pages)

1. **Navigate to pages directory:**
   ```bash
   cd persona-pages
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure API URL:**
   - Copy `.env.example` to `.env`
   - Update `VITE_API_URL` with your Worker URL

4. **Run locally:**
   ```bash
   npm run dev
   ```

5. **Build for production:**
   ```bash
   npm run build
   ```

6. **Deploy to Cloudflare Pages:**
   ```bash
   npx wrangler pages deploy dist
   ```

## 📚 API Documentation

### Personas

- `GET /api/personas` - List all personas
- `GET /api/personas/:id` - Get specific persona
- `POST /api/personas` - Create new persona
- `PUT /api/personas/:id` - Update persona
- `DELETE /api/personas/:id` - Delete persona

### Conversations

- `GET /api/conversations?user_id=:id` - List user conversations
- `GET /api/conversations/:id` - Get conversation with messages
- `POST /api/conversations` - Create new conversation
- `POST /api/conversations/:id/messages` - Send message

### Interactions

- `GET /api/interactions?persona_id=:id` - Get persona interactions
- `GET /api/interactions/relationships/:persona_id` - Get persona relationships
- `POST /api/interactions/persona-to-persona` - Trigger persona-to-persona interaction

### Network

- `GET /api/network/graph` - Get full network graph
- `GET /api/network/stats` - Get network statistics

### Jobs

- `POST /api/jobs/process` - Process pending jobs
- `GET /api/jobs/pending` - Get pending jobs

## 🎨 Usage Examples

### Create a Persona

```typescript
const persona = await api.createPersona({
  name: "Dr. Sarah Chen",
  description: "AI researcher specializing in multi-agent systems",
  traits: "Analytical, curious, loves science fiction, expert in AI research"
});
```

### Chat with a Persona

```typescript
const conversation = await api.createConversation({
  persona_id: persona.persona_id,
  user_id: "user-1"
});

const response = await api.sendMessage(
  conversation.conversation_id,
  "What do you think about multi-agent AI systems?",
  "user-1"
);
```

### Trigger Persona-to-Persona Interaction

```typescript
await api.triggerPersonaToPersona({
  source_persona_id: "persona-1",
  target_persona_id: "persona-2",
  topic: "technology"
});
```

## 🔧 Configuration

### Environment Variables

**Worker (wrangler.toml):**
- `AI_GATEWAY_ENDPOINT`: Your AI Gateway endpoint
- `AI_GATEWAY_TOKEN`: Your AI Gateway token
- `JWT_AUDIENCE`: JWT audience for auth
- `JWT_ISSUER`: JWT issuer for auth

**Frontend (.env):**
- `VITE_API_URL`: Your Worker API URL

### AI Setup

**Workers AI (Production - FREE!):**
- Automatically available via `env.AI` binding in production
- No configuration needed!
- Uses models like `@cf/meta/llama-3.1-8b-instruct-awq`
- See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for details

**AI Gateway (For Local Development):**
- **Required for local testing with real AI** (Workers AI doesn't work in local dev)
- Configure OpenAI or another provider in `wrangler.toml`
- See [LOCAL_AI_SETUP.md](./LOCAL_AI_SETUP.md) for quick setup instructions
- Without this, you'll get mock responses (good for UI testing, not for AI testing)

## 📊 Database Schema

See `infra/d1-schema.sql` for the complete database schema including:
- `personas` - Persona metadata
- `interactions` - Persona-to-persona and user interactions
- `conversations` - User conversation sessions
- `embedding_refs` - Vector store references
- `jobs` - Background job queue

## 🧪 Development

### Running Tests

```bash
# Worker tests
cd persona-workers
npm test

# Frontend tests
cd persona-pages
npm test
```

### Type Checking

```bash
# Worker
cd persona-workers
npm run typecheck

# Frontend
cd persona-pages
npm run build
```

## 🚢 Deployment

### Workers

```bash
cd persona-workers
npm run deploy
```

### Pages

```bash
cd persona-pages
npm run build
npx wrangler pages deploy dist
```

### Scheduled Jobs

Configure cron triggers in `wrangler.toml` to automatically process background jobs:

```toml
[[triggers.crons]]
cron = "*/5 * * * *"  # Every 5 minutes
```

## 📖 Learn More

- [Product Vision](./PRODUCT_VISION.md) - Complete product strategy and vision
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
- [Cloudflare D1 Docs](https://developers.cloudflare.com/d1/)
- [Cloudflare Vectorize Docs](https://developers.cloudflare.com/vectorize/)

## 🤝 Contributing

This is an MVP. Contributions welcome! Areas for improvement:
- Enhanced sentiment analysis
- Better embedding generation
- Advanced visualization features
- Authentication & authorization
- Multi-modal support (images, voice)

## 📝 License

ISC

---

**Built with ❤️ on Cloudflare's Edge Network**

