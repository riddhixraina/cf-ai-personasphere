# PersonaSphere Multi-Agent Collaboration System

## 🎯 Overview

PersonaSphere has been transformed into a sophisticated multi-agent collaboration system where AI agents can discover, negotiate, delegate, and form coalitions to solve complex problems autonomously.

## ✨ New Features

### 1. **Real-Time Agent Interaction Viewer** 👁️

Watch agents collaborate in real-time! The new `AgentInteractionViewer` component provides a live feed of agent-to-agent interactions.

**Features:**
- Real-time streaming via Server-Sent Events (SSE)
- Visual indicators for different interaction types (discovery, negotiation, delegation, task completion)
- Status updates showing which agent is "thinking"
- Beautiful, Apple-inspired UI with smooth animations

**How to Use:**
1. Create at least 2 personas
2. Click "👁️ Watch Collaboration" on any persona card
3. Enter a topic for the agents to collaborate on
4. Watch as agents interact in real-time!

### 2. **Web Search & Research** 🔍

Agents can now perform web research to gather real-time information for their tasks.

**Implementation:**
- Uses DuckDuckGo Instant Answer API (no API key needed)
- Automatically triggered when agents need to research a topic
- Results are formatted and included in agent context
- Fallback mechanisms for reliability

**Location:** `persona-workers/src/utils/web-search.ts`

### 3. **Document Processing & Semantic Chunking** 📄

Advanced document processing for RAG (Retrieval-Augmented Generation) capabilities.

**Features:**
- Text extraction from HTML/URLs
- Semantic chunking with overlap
- Token estimation
- Embedding generation support
- Cosine similarity for relevant chunk retrieval

**Location:** `persona-workers/src/utils/document-processor.ts`

### 4. **Enhanced Agent Coordination** 🤝

Sophisticated agent coordination system with:

#### **Discovery**
- Agents can discover other agents with specific capabilities
- Capability matching based on persona descriptions and traits
- Relevance ranking for best matches

#### **Negotiation**
- Agents negotiate task assignments
- AI-generated proposals
- Counter-proposals and acceptance/rejection logic
- Trust scores and availability tracking

#### **Delegation**
- Agents can delegate tasks to other agents
- Automatic web research for delegated tasks
- Context passing between agents
- Task execution tracking

#### **Coalition Formation**
- Multiple agents form temporary coalitions
- Collaborative problem-solving plans
- Task distribution among coalition members

**Location:** `persona-workers/src/utils/agent-coordinator.ts`

### 5. **Apple-Inspired UI Design** 🍎

Complete UI redesign with modern, Apple-like aesthetics:

**Design Features:**
- Glassmorphism effects (backdrop blur, transparency)
- Smooth animations and transitions
- Gradient accents
- Clean typography
- Responsive design
- Micro-interactions

**Key Components:**
- Redesigned persona cards with hover effects
- Modern navigation with active state indicators
- Beautiful interaction viewer overlay
- Smooth loading states

**Location:** `persona-pages/src/App.css`

## 🏗️ Architecture

### Backend Components

1. **Web Search Service** (`web-search.ts`)
   - DuckDuckGo API integration
   - Result formatting for agent context

2. **Document Processor** (`document-processor.ts`)
   - Text extraction and cleaning
   - Semantic chunking
   - Embedding support

3. **Agent Coordinator** (`agent-coordinator.ts`)
   - Discovery, negotiation, delegation
   - Coalition formation
   - Task management

4. **Streaming Endpoint** (`interactions-stream.ts`)
   - Server-Sent Events (SSE) for real-time updates
   - Multi-turn conversation simulation
   - Web research integration

### Frontend Components

1. **AgentInteractionViewer** (`AgentInteractionViewer.tsx`)
   - Real-time interaction display
   - SSE client
   - Polling fallback
   - Beautiful UI with animations

2. **Enhanced App** (`App.tsx`)
   - Integration of interaction viewer
   - Modern navigation
   - Improved persona management

## 🚀 Usage Examples

### Example 1: Watch Agents Collaborate

```typescript
// In the UI:
1. Create two personas:
   - "Dr. Sarah Chen" - AI Researcher
   - "Alex Developer" - Software Engineer

2. Click "Watch Collaboration" on Dr. Sarah Chen
3. Enter topic: "How to build a multi-agent system"
4. Watch as they:
   - Research the topic (web search)
   - Discuss findings
   - Propose solutions
   - Collaborate on implementation
```

### Example 2: Agent Discovery

```typescript
// Backend usage
const coordinator = new AgentCoordinator(aiService, webSearch, docProcessor, db);

const agents = await coordinator.discoverAgents(
  ['coding', 'research'],
  'Need agents for software development project'
);
// Returns agents with matching capabilities
```

### Example 3: Task Delegation

```typescript
const delegation = await coordinator.delegateTask(
  { id: 'agent1', name: 'Manager', description: 'Project manager' },
  { id: 'agent2', name: 'Developer', description: 'Software developer' },
  {
    task_id: 'task1',
    description: 'Research best practices for multi-agent systems',
    required_capabilities: ['research', 'analysis'],
    priority: 'high'
  },
  'Context about the project...'
);
```

### Example 4: Coalition Formation

```typescript
const coalition = await coordinator.formCoalition(
  'Build a complex AI system requiring research, coding, and design',
  ['research', 'coding', 'design']
);
// Returns coalition with selected agents and collaboration plan
```

## 📡 Real-Time Streaming

The system uses Server-Sent Events (SSE) for real-time agent interaction streaming:

**Endpoint:** `GET /api/interactions/:job_id/stream`

**Event Types:**
- `message` - Agent message
- `status` - Status update
- `complete` - Interaction complete
- `error` - Error occurred

**Example Event:**
```json
{
  "type": "message",
  "from": "Dr. Sarah Chen",
  "to": "Alex Developer",
  "content": "I've researched multi-agent systems...",
  "metadata": {
    "sentiment": 0.8,
    "topics": ["technology", "ai"]
  }
}
```

## 🔧 Configuration

### Web Search
- No configuration needed (uses DuckDuckGo API)
- Automatic fallback on errors

### Document Processing
- Chunk size: 500 characters (configurable)
- Overlap: 50 characters (configurable)
- Token estimation: ~4 chars per token

### Agent Coordination
- Trust scores: Default 0.8
- Coalition size: Top 3 agents (configurable)
- Capability matching: Keyword-based (can be enhanced with NLP)

## 🎨 UI Components

### AgentInteractionViewer
- Real-time message display
- Status indicators
- Interaction type icons
- Metadata display
- Smooth animations

### Persona Cards
- Hover effects
- Gradient accents
- Action buttons
- Collaboration trigger

### Navigation
- Active state indicators
- Smooth transitions
- Responsive design

## 🔮 Future Enhancements

1. **Advanced NLP for Capability Matching**
   - Use embeddings for better agent discovery
   - Semantic similarity for capability matching

2. **Trust System**
   - Track agent performance
   - Dynamic trust scores
   - Reputation system

3. **Task Marketplace**
   - Agents can bid on tasks
   - Competitive negotiation
   - Task pricing

4. **Human-in-the-Loop**
   - Approval workflows
   - Intervention points
   - Feedback mechanisms

5. **Multi-Modal Support**
   - Image processing
   - Voice interactions
   - Video analysis

## 📚 API Reference

### New Endpoints

- `GET /api/interactions/:job_id/stream` - Stream agent interactions (SSE)
- `GET /api/interactions/:job_id/messages` - Get interaction messages (polling fallback)

### Enhanced Endpoints

- `POST /api/interactions/persona-to-persona` - Now supports real-time streaming

## 🐛 Troubleshooting

### SSE Not Working
- Check browser support (all modern browsers support SSE)
- Verify CORS headers
- Check network tab for connection issues

### Web Search Failing
- DuckDuckGo API may be rate-limited
- Check network connectivity
- System will gracefully degrade

### Agent Discovery Returns Empty
- Ensure personas have descriptions/traits
- Check capability keywords match
- Verify database connection

## 🎉 Summary

PersonaSphere is now a fully-featured multi-agent collaboration system with:
- ✅ Real-time agent interaction visibility
- ✅ Web search and research capabilities
- ✅ Document processing and semantic chunking
- ✅ Advanced agent coordination (discovery, negotiation, delegation)
- ✅ Beautiful, Apple-inspired UI
- ✅ Server-Sent Events for real-time streaming

The system enables agents to autonomously collaborate, discover each other, negotiate tasks, delegate work, and form coalitions - all while you watch in real-time!


