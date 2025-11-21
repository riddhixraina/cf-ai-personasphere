# PersonaSphere

**The Operating System for Multi-Agent AI Ecosystems**

PersonaSphere enables persistent, relational AI personas that form networks, collaborate, and evolve. Built **100% on Cloudflare's Edge Network** for zero-infrastructure, globally-distributed multi-agent AI.

### 🌐 Live Deployment

- **Frontend**: [https://27d13dda.personasphere.pages.dev](https://27d13dda.personasphere.pages.dev/)  
- **API**: [https://persona-workers.rrp4822.workers.dev](https://persona-workers.rrp4822.workers.dev/api/health)  
- **Health Check**: [API Status](https://persona-workers.rrp4822.workers.dev/api/health)


### Why Cloudflare?

**Zero Infrastructure Management:**
- No servers to provision, configure, or maintain
- No database replication or backup strategies to manage
- No load balancers or autoscaling groups to configure
- Deploy and scale instantly to 300+ cities worldwide

**Built-in AI at the Edge:**
- Workers AI runs LLMs directly on Cloudflare's edge network
- No GPU infrastructure needed - Cloudflare manages everything
- **FREE tier included** - Perfect for getting started
- Sub-second inference times globally

**Serverless Everything:**
- Workers: Serverless compute at the edge
- D1: Serverless SQLite database with global replication
- KV: Serverless key-value store with sub-millisecond reads
- R2: Serverless object storage (S3-compatible, no egress fees)
- Vectorize: Serverless vector database for semantic search

**Global by Default:**
- Deploy once, available worldwide
- Automatic edge caching for optimal performance
- D1 database automatically synced across regions
- Zero configuration for CDN, SSL, and DDoS protection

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

## 🏗️ Cloudflare Architecture

PersonaSphere is built **100% on Cloudflare's Edge Network**, leveraging the full power of Cloudflare's serverless platform for zero-infrastructure, globally-distributed multi-agent AI.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    Cloudflare Pages (Frontend)                   │
│  React + Vite → Globally distributed via Cloudflare CDN         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ Persona  │  │   Chat   │  │ Network  │  │ Creator  │       │
│  │ Creator  │  │Interface │  │   Graph  │  │   View   │       │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘       │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       │ HTTPS Requests
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│              Cloudflare Workers (API Layer)                      │
│  ┌────────────────────────────────────────────────────────┐    │
│  │  Routes: /api/personas, /api/conversations,            │    │
│  │          /api/interactions, /api/network, /api/jobs    │    │
│  └────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐         │
│  │ Workers AI   │  │  Durable     │  │  Cron        │         │
│  │  Binding     │  │  Objects     │  │  Triggers    │         │
│  │  (LLM +      │  │  (Coordinated│  │  (Scheduled  │         │
│  │  Embeddings) │  │   Workflows) │  │   Jobs)      │         │
│  └──────────────┘  └──────────────┘  └──────────────┘         │
└─────────────────────────────────────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┬──────────────┐
        │              │              │              │
        ▼              ▼              ▼              ▼
┌─────────────┐ ┌──────────┐ ┌──────────┐ ┌─────────────┐
│   D1 SQL    │ │    KV    │ │    R2    │ │  Vectorize  │
│  Database   │ │(Sessions)│ │ (Storage)│ │  (Vectors)  │
│             │ │          │ │          │ │             │
│ • personas  │ │ • Session│ │ • Large  │ │ • Embeddings│
│ • interactions│ │   State  │ │   Files  │ │ • Semantic │
│ • conversations│ │ • Cache  │ │ • Assets │ │   Search   │
│ • jobs      │ │          │ │          │ │             │
└─────────────┘ └──────────┘ └──────────┘ └─────────────┘
```

### Cloudflare Services Stack

#### 🚀 **Cloudflare Workers** (Serverless Runtime)
- **Edge compute**: Runs on Cloudflare's global network (300+ cities)
- **Zero cold starts**: Sub-millisecond response times
- **Automatic scaling**: Handles traffic spikes without configuration
- **Built-in features**: CORS, routing, scheduled events, WebSocket support

#### 🤖 **Workers AI** (AI at the Edge)
- **On-edge inference**: Run AI models directly on Cloudflare's edge network
- **No GPU infrastructure**: Cloudflare manages all AI infrastructure
- **Available models**:
  - LLMs: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, `@cf/meta/llama-3.1-8b-instruct-awq`
  - Embeddings: `@cf/baai/bge-base-en-v1.5` (384d), `@cf/baai/bge-large-en-v1.5` (1024d)
- **Zero configuration**: Automatically available via `env.AI` binding
- **FREE tier**: Generous free usage included

#### 💾 **D1 Database** (Serverless SQLite)
- **SQLite-compatible**: Standard SQL queries with SQLite dialect
- **Edge-synced**: Automatic replication across Cloudflare's network
- **Schema**: Personas, interactions, conversations, embedding references, jobs
- **Transactions**: ACID-compliant for data consistency

#### ⚡ **KV (Key-Value Store)**
- **Namespace 1**: `PERSONA_STATES` - Persona state caching
- **Namespace 2**: `SESSION_STATES` - User session management
- **Sub-millisecond reads**: Perfect for session state and caching
- **Eventual consistency**: Optimized for high-throughput reads

#### 🗄️ **R2 Object Storage** (Optional)
- **S3-compatible API**: Drop-in replacement for S3
- **No egress fees**: Free data transfer out
- **Use cases**: Large persona metadata, file attachments, backups

#### 🔍 **Vectorize** (Vector Database - Optional)
- **Semantic search**: Vector embeddings for persona discovery
- **Similarity search**: Find related personas by embedding similarity
- **Managed**: Cloudflare handles infrastructure and scaling

#### 🎯 **Durable Objects** (Stateful Coordination)
- **Strong consistency**: Per-key transactional consistency
- **Use case**: Coordinated multi-agent interactions
- **WebSocket support**: Real-time persona-to-persona communication
- **Single-tenant**: Guaranteed single execution per object

#### 📅 **Cron Triggers** (Scheduled Events)
- **Background jobs**: Process persona interactions asynchronously
- **Configurable**: Standard cron syntax for scheduling
- **Use case**: Job queue processing every 5 minutes

#### 🌐 **Cloudflare Pages** (Frontend Hosting)
- **JAMstack hosting**: Static site generation with React
- **Global CDN**: Automatic caching and edge distribution
- **Preview deployments**: Automatic preview URLs for PRs
- **Build integration**: Automatic builds on git push

#### 🛡️ **AI Gateway** (Optional - External AI)
- **Proxy layer**: Route to external AI providers (OpenAI, Anthropic, etc.)
- **Caching**: Reduce costs with intelligent response caching
- **Analytics**: Track usage and performance
- **Rate limiting**: Protect against abuse

## 🚀 Quick Start

### Live Demo

- **Frontend**: [https://27d13dda.personasphere.pages.dev](https://27d13dda.personasphere.pages.dev/)
- **API Health Check**: [https://persona-workers.rrp4822.workers.dev/api/health](https://persona-workers.rrp4822.workers.dev/api/health)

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

## 📁 Project Structure

```
PersonaSphere/
├── README.md                 # This file
│
├── infra/                    # Infrastructure as Code
│   └── d1-schema.sql        # D1 database schema
│
├── persona-workers/          # Cloudflare Workers Backend
│   ├── wrangler.toml        # Workers configuration (bindings, triggers)
│   ├── package.json         # Dependencies
│   ├── tsconfig.json        # TypeScript config
│   │
│   ├── src/
│   │   ├── index.ts         # Main Worker entry point & routing
│   │   ├── types.ts         # TypeScript type definitions
│   │   │
│   │   ├── routes/          # API route handlers
│   │   │   ├── personas.ts         # Persona CRUD operations
│   │   │   ├── conversations.ts    # User-persona conversations
│   │   │   ├── interactions.ts     # Persona-to-persona interactions
│   │   │   ├── interactions-stream.ts  # SSE streaming for real-time updates
│   │   │   ├── network.ts          # Network graph & statistics
│   │   │   └── jobs.ts             # Background job processing
│   │   │
│   │   ├── durable-objects/ # Durable Objects (stateful coordination)
│   │   │   └── InteractionCoordinator.ts  # Coordinates multi-agent workflows
│   │   │
│   │   └── utils/           # Utility modules
│   │       ├── ai.ts               # Workers AI integration (LLM, embeddings)
│   │       ├── d1.ts               # D1 database operations
│   │       ├── kv.ts               # KV namespace operations
│   │       ├── r2.ts               # R2 object storage operations
│   │       ├── vectorize.ts        # Vectorize operations (optional)
│   │       ├── jobs.ts             # Background job processing
│   │       ├── agent-coordinator.ts # Multi-agent interaction logic
│   │       ├── document-processor.ts # Document processing utilities
│   │       └── web-search.ts       # Web search integration
│   │
│   ├── dist/                # Compiled JavaScript (generated)
│   └── node_modules/        # Dependencies (not committed)
│
└── persona-pages/           # Cloudflare Pages Frontend
    ├── package.json         # Dependencies
    ├── vite.config.ts       # Vite build configuration
    ├── tsconfig.json        # TypeScript config
    ├── index.html           # HTML entry point
    │
    ├── public/              # Static assets
    │   └── vite.svg
    │
    ├── src/
    │   ├── main.tsx         # React application entry
    │   ├── App.tsx          # Main app component
    │   ├── App.css          # Global styles
    │   ├── index.css        # Base styles
    │   │
    │   ├── api/             # API client
    │   │   └── client.ts    # HTTP client for Workers API
    │   │
    │   ├── components/      # React components
    │   │   ├── PersonaCreator.tsx          # Create/edit personas
    │   │   ├── PersonaCreator.css
    │   │   ├── ChatInterface.tsx           # User-persona chat UI
    │   │   ├── ChatInterface.css
    │   │   ├── PersonaInteraction.tsx      # Persona-to-persona interactions
    │   │   ├── PersonaInteraction.css
    │   │   ├── NetworkGraph.tsx            # Network visualization (D3.js)
    │   │   ├── NetworkGraph.css
    │   │   ├── AgentInteractionViewer.tsx  # Real-time interaction viewer
    │   │   └── AgentInteractionViewer.css
    │   │
    │   ├── types/           # TypeScript type definitions
    │   │   └── speech-recognition.d.ts
    │   │
    │   └── utils/           # Frontend utilities
    │       └── api-url.ts   # API endpoint configuration
    │
    ├── dist/                # Production build (generated)
    └── node_modules/        # Dependencies (not committed)
```

### Key Directories Explained

#### `persona-workers/` - Cloudflare Workers Backend
- **Deploys to**: Cloudflare Workers (edge runtime)
- **Entry point**: `src/index.ts` - Handles all HTTP requests
- **Routes**: Organized by feature in `routes/` directory
- **Bindings**: Configured in `wrangler.toml` (D1, KV, R2, Vectorize, Workers AI)
- **Cron**: Scheduled jobs configured in `wrangler.toml`

#### `persona-pages/` - Cloudflare Pages Frontend
- **Deploys to**: Cloudflare Pages (static hosting + CDN)
- **Framework**: React 18 + TypeScript + Vite
- **Build output**: `dist/` directory (auto-deployed to Pages)
- **API calls**: All requests go to Workers API

#### `infra/` - Infrastructure Definitions
- **D1 Schema**: SQL schema for database tables
- **Version controlled**: Database migrations can be tracked here

### Cloudflare Bindings Reference

All bindings are configured in `persona-workers/wrangler.toml`:

```toml
# D1 Database (SQLite)
[[d1_databases]]
binding = "PERSONA_D1"

# KV Namespaces (Key-Value)
[[kv_namespaces]]
binding = "PERSONA_STATES"

[[kv_namespaces]]
binding = "SESSION_STATES"

# R2 Bucket (Object Storage - Optional)
[[r2_buckets]]
binding = "PERSONA_R2"

# Vectorize (Vector DB - Optional)
[vectorize]
binding = "PERSONA_VECTORIZE"

# Workers AI (Automatically Available)
# Access via: env.AI

# Durable Objects (Stateful Coordination)
[[durable_objects.bindings]]
name = "INTERACTION_COORDINATOR"

# Cron Triggers (Scheduled Events)
[[triggers.crons]]
cron = "*/5 * * * *"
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

## 🔧 Cloudflare Configuration

### Workers Configuration (`persona-workers/wrangler.toml`)

All Cloudflare bindings and settings are configured in `wrangler.toml`:

#### **Required Bindings (Already Configured)**
- **D1 Database**: `PERSONA_D1` - Primary database
- **KV Namespaces**: `PERSONA_STATES`, `SESSION_STATES` - Session & state caching
- **Workers AI**: Automatically available via `env.AI` - No config needed!

#### **Optional Bindings**
- **R2 Bucket**: Uncomment in `wrangler.toml` if using object storage
- **Vectorize**: Configure via Cloudflare Dashboard, then add binding
- **Durable Objects**: Deploy worker first, then enable in `wrangler.toml`

#### **Environment Variables** (in `[vars]` section)
```toml
# For LOCAL DEVELOPMENT only (Workers AI works in production)
AI_GATEWAY_ENDPOINT = ""  # Optional: Cloudflare AI Gateway or OpenAI endpoint
AI_GATEWAY_TOKEN = ""      # Optional: API token for external AI

# JWT Configuration (for authentication)
JWT_AUDIENCE = "persona-sphere"
JWT_ISSUER = "persona-sphere"
```

### Frontend Configuration (`persona-pages/.env`)

Create `.env` file in `persona-pages/`:
```env
VITE_API_URL=https://persona-workers.rrp4822.workers.dev
```

For local development:
```env
VITE_API_URL=http://localhost:8787
```

### Cloudflare Services Setup

#### **1. D1 Database**
```bash
# Create database
wrangler d1 create persona_db

# Apply schema
wrangler d1 execute persona_db --file=../infra/d1-schema.sql

# Update wrangler.toml with database_id
```

#### **2. KV Namespaces**
```bash
# Create namespaces
wrangler kv:namespace create PERSONA_STATES
wrangler kv:namespace create SESSION_STATES

# Create preview namespaces (for local dev)
wrangler kv:namespace create PERSONA_STATES --preview
wrangler kv:namespace create SESSION_STATES --preview

# Update wrangler.toml with namespace IDs
```

#### **3. Workers AI** ⚡ **FREE!**
- **No setup required!** Automatically available in production
- **Models**: Access via `env.AI.run()`
  - LLM: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
  - Embeddings: `@cf/baai/bge-base-en-v1.5`
- **Local dev**: Works with `wrangler dev --remote` or use AI Gateway

#### **4. R2 Bucket (Optional)**
```bash
# Create bucket
wrangler r2 bucket create persona-sphere

# Uncomment in wrangler.toml
[[r2_buckets]]
binding = "PERSONA_R2"
bucket_name = "persona-sphere"
```

#### **5. Vectorize (Optional)**
1. Create index via [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Add binding to `wrangler.toml`:
```toml
[vectorize]
binding = "PERSONA_VECTORIZE"
index_name = "persona-space"
```

#### **6. Durable Objects (Optional)**
1. Deploy worker first: `wrangler deploy`
2. Uncomment in `wrangler.toml`:
```toml
[[durable_objects.bindings]]
name = "INTERACTION_COORDINATOR"
class_name = "InteractionCoordinator"
script_name = "persona-workers"
```
3. Redeploy: `wrangler deploy`

#### **7. Cron Triggers (Scheduled Jobs)**
Uncomment in `wrangler.toml`:
```toml
[[triggers.crons]]
cron = "*/5 * * * *"  # Every 5 minutes
```

### AI Gateway (Optional - For External AI)

**Why use AI Gateway?**
- Route to external providers (OpenAI, Anthropic, etc.)
- Caching to reduce costs
- Analytics and monitoring
- Rate limiting and abuse protection

**Setup via Cloudflare Dashboard:**
1. Go to [AI Gateway](https://dash.cloudflare.com) → Workers & Pages → AI Gateway
2. Create a gateway
3. Get endpoint and token
4. Add to `wrangler.toml`:
```toml
[vars]
AI_GATEWAY_ENDPOINT = "https://gateway.ai.cloudflare.com/v1/YOUR_ACCOUNT/YOUR_GATEWAY/openai/chat/completions"
AI_GATEWAY_TOKEN = "your-token"
```

## 📊 D1 Database Schema

PersonaSphere uses **Cloudflare D1** (serverless SQLite) for primary data storage. The schema is defined in `infra/d1-schema.sql`.

### Tables

- **`personas`** - Persona metadata, traits, and vector embeddings
  - Stores persona definitions and visualization attributes
  - Indexed by `persona_id` and `name`

- **`interactions`** - Persona-to-persona and user interactions
  - Tracks relationships between personas
  - Stores sentiment, topics, and context references
  - Indexed by `source_persona`, `target_persona`, and `topic`

- **`conversations`** - User conversation sessions
  - Tracks user-persona chat sessions
  - References persona and stores conversation metadata
  - Indexed by `conversation_id` and `persona_id`

- **`messages`** - Individual messages in conversations
  - Stores message content, timestamps, and metadata
  - Links to conversations and personas
  - Indexed by `conversation_id` and timestamp

- **`embedding_refs`** - Vector store references
  - Maps vector IDs to database entities
  - Used for semantic search integration
  - Indexed by `vector_id` and `reference_id`

- **`jobs`** - Background job queue
  - Stores asynchronous tasks (persona interactions, processing)
  - Tracks job status, priority, and execution metadata
  - Used with Cron Triggers for scheduled processing

### D1 Features Used

- **SQLite-compatible**: Standard SQL queries
- **Transactions**: ACID-compliant operations
- **Indexes**: Optimized queries on persona_id, timestamps, topics
- **Foreign Keys**: Referential integrity between tables
- **Auto-timestamping**: `CURRENT_TIMESTAMP` for created_at fields

### Schema Management

```bash
# Apply schema to production
wrangler d1 execute persona_db --file=infra/d1-schema.sql

# Apply schema to remote dev
wrangler d1 execute persona_db --remote --file=infra/d1-schema.sql

# Query database
wrangler d1 execute persona_db --command "SELECT * FROM personas"

# View database info
wrangler d1 info persona_db
```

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

## 🚢 Cloudflare Deployment

### Prerequisites

1. **Install Wrangler CLI:**
   ```bash
   npm install -g wrangler
   ```

2. **Authenticate with Cloudflare:**
   ```bash
   wrangler login
   ```

3. **Verify Account:**
   ```bash
   wrangler whoami
   ```

### Deploy Workers Backend

```bash
cd persona-workers

# Deploy to production
npm run deploy
# or
wrangler deploy

# Deploy to custom route (optional)
wrangler deploy --routes persona-sphere.yourdomain.com/api/*
```

**Deployment includes:**
- ✅ Workers runtime (edge compute)
- ✅ D1 database (auto-synced)
- ✅ KV namespaces (persistent)
- ✅ Workers AI binding (automatic)
- ✅ Durable Objects (if configured)
- ✅ Cron triggers (if configured)

**Production URL:**
- **Workers**: [`https://persona-workers.rrp4822.workers.dev`](https://persona-workers.rrp4822.workers.dev/api/health)

### Deploy Pages Frontend

#### Option 1: Manual Deploy
```bash
cd persona-pages

# Build production bundle
npm run build

# Deploy to Cloudflare Pages
npx wrangler pages deploy dist
```

#### Option 2: Git Integration (Recommended)
1. Connect repository in [Cloudflare Dashboard](https://dash.cloudflare.com)
2. Go to **Workers & Pages** → **Create Application** → **Pages**
3. Connect your Git repository
4. Configure build settings:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Root directory**: `persona-pages`
5. **Environment variables**:
   - `VITE_API_URL`: Your Workers URL

**Benefits of Git Integration:**
- ✅ Automatic deployments on push
- ✅ Preview deployments for PRs
- ✅ Rollback capability
- ✅ Build logs and analytics

**Production URL:**
- **Pages**: [`https://27d13dda.personasphere.pages.dev`](https://27d13dda.personasphere.pages.dev/)

### Environment-Specific Deployments

#### Development Environment
```bash
# Run locally with Cloudflare bindings
wrangler dev --remote

# Run locally with local bindings (limited)
wrangler dev
```

#### Staging Environment
```bash
# Deploy to staging route
wrangler deploy --env staging
```

### Post-Deployment Verification

1. **Check Worker Health:**
   ```bash
   curl https://persona-workers.rrp4822.workers.dev/api/health
   ```
   Or visit: [https://persona-workers.rrp4822.workers.dev/api/health](https://persona-workers.rrp4822.workers.dev/api/health)

2. **Verify Workers AI:**
   ```bash
   # Should return: {"workers_ai_available": true}
   curl https://persona-workers.rrp4822.workers.dev/api/health | jq
   ```

3. **Check D1 Database:**
   ```bash
   wrangler d1 execute persona_db --command "SELECT COUNT(*) FROM personas"
   ```

4. **Monitor in Dashboard:**
   - [Workers Analytics](https://dash.cloudflare.com) → Workers & Pages → persona-workers → Analytics
   - Real-time logs, errors, and performance metrics

### Continuous Deployment

#### GitHub Actions Example
```yaml
name: Deploy to Cloudflare

on:
  push:
    branches: [main]

jobs:
  deploy-worker:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          workingDirectory: persona-workers
          command: deploy

  deploy-pages:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          workingDirectory: persona-pages
          command: pages deploy dist
```

### Performance & Scaling

**Automatic Features:**
- ✅ **Global Distribution**: Workers run in 300+ cities worldwide
- ✅ **Auto-scaling**: Handles traffic spikes automatically
- ✅ **Edge Caching**: KV and R2 cached at edge locations
- ✅ **Zero Cold Starts**: Workers are always warm
- ✅ **D1 Replication**: Database automatically synced globally

**Monitoring:**
- **Workers Analytics**: Real-time request metrics
- **D1 Analytics**: Query performance and usage
- **KV Analytics**: Cache hit rates
- **Pages Analytics**: Page views and performance

## 📖 Cloudflare Resources

### Official Documentation

#### Core Services
- **[Cloudflare Workers](https://developers.cloudflare.com/workers/)** - Serverless compute at the edge
- **[Workers AI](https://developers.cloudflare.com/workers-ai/)** - Run AI models at the edge (FREE!)
- **[D1 Database](https://developers.cloudflare.com/d1/)** - Serverless SQLite database
- **[KV Storage](https://developers.cloudflare.com/kv/)** - Global key-value store
- **[R2 Object Storage](https://developers.cloudflare.com/r2/)** - S3-compatible storage (no egress fees)
- **[Vectorize](https://developers.cloudflare.com/vectorize/)** - Vector database for embeddings
- **[Durable Objects](https://developers.cloudflare.com/durable-objects/)** - Strongly consistent stateful coordination
- **[Pages](https://developers.cloudflare.com/pages/)** - JAMstack hosting platform
- **[AI Gateway](https://developers.cloudflare.com/ai-gateway/)** - Intelligent AI proxy layer

#### Development Tools
- **[Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)** - Deploy and develop Workers
- **[Workers Playground](https://cloudflareworkers.com/)** - Test Workers in the browser
- **[Workers Templates](https://github.com/cloudflare/workers-sdk/tree/main/templates)** - Starter templates

#### Guides & Examples
- **[Workers AI Models](https://developers.cloudflare.com/workers-ai/models/)** - Available AI models reference
- **[Workers AI Examples](https://github.com/cloudflare/workers-ai-examples)** - Code examples
- **[D1 Examples](https://developers.cloudflare.com/d1/examples/)** - D1 database examples
- **[Durable Objects Examples](https://developers.cloudflare.com/durable-objects/examples/)** - DO patterns

#### Community & Support
- **[Cloudflare Discord](https://discord.cloudflare.com/)** - Developer community
- **[Cloudflare Community](https://community.cloudflare.com/)** - Forums and discussions
- **[Cloudflare Blog](https://blog.cloudflare.com/)** - Product updates and tutorials

### Architecture Patterns

- **Multi-Agent Systems**: This project demonstrates multi-agent AI coordination
- **Edge AI**: Running AI inference at the edge for low latency
- **Stateful Serverless**: Using Durable Objects for coordination
- **Real-time Updates**: Server-Sent Events (SSE) for live data
- **Job Queues**: Using D1 + Cron for background processing

## 🤝 Contributing

This is an MVP. Contributions welcome! Areas for improvement:
- Enhanced sentiment analysis
- Better embedding generation
- Advanced visualization features
- Authentication & authorization
- Multi-modal support (images, voice)


---

## 🌟 Why Cloudflare for Multi-Agent AI?

**Edge-Native Architecture:**
- Run AI agents at the edge for global low-latency interactions
- Automatic failover and high availability
- Zero infrastructure management overhead

**Built-in AI at the Edge:**
- Workers AI provides free LLM inference globally
- No need to manage GPU infrastructure
- Sub-second response times worldwide

**Serverless Everything:**
- Workers: Edge compute for API and business logic
- D1: Global SQLite database with automatic replication
- KV: Ultra-fast session state and caching
- R2: Unlimited storage with zero egress fees
- Vectorize: Managed vector database for semantic search
- Durable Objects: Strong consistency for agent coordination

**Developer Experience:**
- Deploy with a single command: `wrangler deploy`
- Local development with full bindings: `wrangler dev`
- Real-time logs and debugging: `wrangler tail`
- Automatic HTTPS and global CDN included

**Cost Effective:**
- Generous free tier for all services
- Pay only for what you use
- No egress fees for R2 and Workers
- Workers AI includes free inference credits

---

**Built with ❤️ on Cloudflare's Edge Network**

*Deploy once, scale globally. Zero infrastructure, infinite possibilities.*

