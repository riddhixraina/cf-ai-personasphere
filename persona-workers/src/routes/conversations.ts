import type { Env } from '../index';
import { D1Service } from '../utils/d1';
import { KVService } from '../utils/kv';
import { AIService } from '../utils/ai';
import type { Message } from '../types';

export async function handleConversations(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace('/api/conversations', '');
  const method = request.method;

  const d1Service = new D1Service(env.PERSONA_D1);
  const kvService = new KVService(env.PERSONA_STATES, env.SESSION_STATES);
  const aiService = new AIService(env.AI, env.AI_GATEWAY_ENDPOINT, env.AI_GATEWAY_TOKEN);

  // GET /api/conversations - List conversations
  if (method === 'GET' && path === '') {
    const user_id = url.searchParams.get('user_id');
    const persona_id = url.searchParams.get('persona_id');

    let conversations;
    if (user_id) {
      conversations = await d1Service.getUserConversations(user_id);
    } else if (persona_id) {
      conversations = await d1Service.getPersonaConversations(persona_id);
    } else {
      return jsonResponse({ error: 'user_id or persona_id required' }, 400);
    }

    return jsonResponse(conversations);
  }

  // GET /api/conversations/:id - Get conversation with messages
  if (method === 'GET' && path.startsWith('/')) {
    const conversation_id = path.slice(1);
    const conversation = await d1Service.getConversation(conversation_id);

    if (!conversation) {
      return jsonResponse({ error: 'Conversation not found' }, 404);
    }

    // Get messages from KV (stored as conversation state)
    const state = await kvService.getConversationState(conversation_id);
    const messages = state?.messages || [];

    return jsonResponse({
      ...conversation,
      messages,
    });
  }

  // POST /api/conversations - Create new conversation
  if (method === 'POST' && path === '') {
    const body = await request.json<{
      persona_id: string;
      user_id?: string;
      title?: string;
    }>();

    if (!body.persona_id) {
      return jsonResponse({ error: 'persona_id is required' }, 400);
    }

    const persona = await d1Service.getPersona(body.persona_id);
    if (!persona) {
      return jsonResponse({ error: 'Persona not found' }, 404);
    }

    const conversation_id = crypto.randomUUID();
    const conversation = await d1Service.createConversation({
      conversation_id,
      persona_id: body.persona_id,
      user_id: body.user_id,
      title: body.title,
    });

    // Initialize conversation state in KV
    await kvService.setConversationState(conversation_id, {
      messages: [],
      created_at: new Date().toISOString(),
    });

    return jsonResponse(conversation, 201);
  }

  // POST /api/conversations/:id/messages - Send message in conversation
  if (method === 'POST' && path.includes('/messages')) {
    const conversation_id = path.split('/')[1];
    const body = await request.json<{ content: string; user_id?: string }>();

    if (!body.content) {
      return jsonResponse({ error: 'content is required' }, 400);
    }

    const conversation = await d1Service.getConversation(conversation_id);
    if (!conversation) {
      return jsonResponse({ error: 'Conversation not found' }, 404);
    }

    const persona = await d1Service.getPersona(conversation.persona_id);
    if (!persona) {
      return jsonResponse({ error: 'Persona not found' }, 404);
    }

    // Get conversation state
    const state = await kvService.getConversationState(conversation_id);
    const messages: Message[] = state?.messages || [];

    // Add user message (don't add it here - it will be returned from API)
    // The API will handle adding it to the conversation state

    // Build conversation history for AI
    const conversationHistory = messages.slice(-10).map((msg) => ({
      role: msg.sender_type === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));

    // Generate AI response
    const aiResponse = await aiService.generateResponse(
      {
        name: persona.name,
        description: persona.description || undefined,
        traits: persona.traits || undefined,
      },
      '',
      body.content,
      conversationHistory
    );

    // Add persona response
    const personaMessage: Message = {
      message_id: crypto.randomUUID(),
      conversation_id,
      sender_type: 'persona',
      sender_id: conversation.persona_id,
      content: aiResponse.content,
      timestamp: new Date().toISOString(),
      metadata: aiResponse.metadata,
    };
    messages.push(personaMessage);

    // Create user message
    const userMessage: Message = {
      message_id: crypto.randomUUID(),
      conversation_id,
      sender_type: 'user',
      sender_id: body.user_id || 'anonymous',
      content: body.content,
      timestamp: new Date().toISOString(),
    };

    // Add both messages to the conversation
    const allMessages = [...messages, userMessage, personaMessage];

    // Update conversation state
    await kvService.setConversationState(conversation_id, {
      ...state,
      messages: allMessages,
      last_updated: new Date().toISOString(),
    });

    // Create interaction record
    await d1Service.createInteraction({
      interaction_id: crypto.randomUUID(),
      source_persona: conversation.persona_id,
      topic: extractTopic(body.content),
      sentiment: aiResponse.metadata?.sentiment,
      context_refs: JSON.stringify(aiResponse.metadata?.topics || []),
      user_id: body.user_id,
    });

    return jsonResponse({
      user_message: userMessage,
      persona_message: personaMessage,
    });
  }

  return jsonResponse({ error: 'Not found' }, 404);
}

function extractTopic(text: string): string {
  // Simple topic extraction
  const words = text.toLowerCase().split(/\s+/);
  const commonTopics = ['technology', 'science', 'art', 'philosophy', 'politics', 'culture'];
  for (const topic of commonTopics) {
    if (words.some((w) => w.includes(topic))) return topic;
  }
  return 'general';
}

function jsonResponse(data: any, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

