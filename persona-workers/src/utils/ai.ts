import type { AIResponse } from '../types';
import type { Ai } from '@cloudflare/workers-types';
import { WebSearchService } from './web-search';

export class AIService {
  private webSearch: WebSearchService;

  constructor(
    private ai?: Ai, // Workers AI (preferred)
    private endpoint?: string, // AI Gateway (fallback)
    private token?: string
  ) {
    this.webSearch = new WebSearchService();
  }

  async generateResponse(
    persona: { name: string; description?: string; traits?: string },
    context: string,
    message: string,
    conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>,
    useWebSearch = false
  ): Promise<AIResponse> {
    // Build persona prompt
    let personaPrompt = `You are ${persona.name}.`;
    if (persona.description) {
      personaPrompt += ` ${persona.description}`;
    }
    if (persona.traits) {
      personaPrompt += `\n\nYour traits and characteristics: ${persona.traits}`;
    }
    personaPrompt += '\n\nStay in character and respond naturally.';

    // Build conversation history
    const messages: Array<{ role: string; content: string }> = [
      { role: 'system', content: personaPrompt },
    ];

    // Add web search results if requested
    let webContext = '';
    if (useWebSearch && message) {
      try {
        const searchResults = await this.webSearch.researchTopic(message);
        webContext = `\n\nWeb Research Results:\n${searchResults}`;
      } catch (error) {
        console.error('Web search failed:', error);
      }
    }

    if (context || webContext) {
      messages.push({ role: 'system', content: `Context: ${context}${webContext}` });
    }

    if (conversationHistory) {
      conversationHistory.forEach((msg) => {
        messages.push({
          role: msg.role === 'user' ? 'user' : 'assistant',
          content: msg.content,
        });
      });
    }

    messages.push({ role: 'user', content: message });

    let content: string;

    // Use Workers AI if available (preferred) - Works in both production and local dev!
    if (this.ai) {
      try {
        console.log(`[AI] ✅ Using Workers AI (Llama 3.3 70B) for conversation`);
        // Convert messages to Workers AI format
        const systemMessages = messages.filter((m) => m.role === 'system').map((m) => m.content);
        const conversationMessages = messages
          .filter((m) => m.role !== 'system')
          .map((m) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content,
          }));

        // Use Llama 3.3 70B Instruct (recommended for AI-powered applications)
        const response = await this.ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
          messages: conversationMessages,
          system: systemMessages.join('\n\n'),
          max_tokens: 500,
          temperature: 0.7,
        });

        // Handle response - can be string or object with response property
        content = typeof response === 'string' 
          ? response 
          : (response as any).response || String(response) || 'I apologize, I cannot respond at this time.';
        console.log(`[AI] ✅ Workers AI response received (length: ${content.length})`);
      } catch (error) {
        console.error(`[AI] ❌ Workers AI error:`, error);
        console.error(`[AI] Error details:`, error instanceof Error ? error.stack : 'No stack trace');
        // Fallback to AI Gateway if available
        if (this.endpoint && this.token) {
          console.log(`[AI] ⚠️ Falling back to AI Gateway`);
          content = await this.callAIGateway(messages);
        } else {
          console.error(`[AI] ❌ No fallback available`);
          throw new Error(`AI service unavailable: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    } else if (this.endpoint && this.token) {
      // Fallback to AI Gateway
      console.log(`[AI] Using AI Gateway (external provider) for conversation`);
      content = await this.callAIGateway(messages);
    } else {
      // This should not happen - Workers AI should be available
      console.error(`[AI] ❌ CRITICAL: No AI service available for conversation!`);
      console.error(`[AI] Workers AI binding: ${this.ai ? 'available' : 'NOT available'}`);
      throw new Error('AI service not available. Workers AI should be automatically available.');
    }

    // Simple sentiment analysis (can be enhanced)
    const sentiment = this.analyzeSentiment(content);

    return {
      content,
      metadata: {
        sentiment,
        topics: this.extractTopics(content),
      },
    };
  }

  async generatePersonaToPersonaResponse(
    sourcePersona: { name: string; description?: string; traits?: string },
    targetPersona: { name: string; description?: string; traits?: string },
    topic: string,
    context?: string
  ): Promise<AIResponse> {
    console.log(`[AI] Generating persona-to-persona response`);
    console.log(`[AI] Source: ${sourcePersona.name}, Target: ${targetPersona.name}, Topic: ${topic}`);
    
    const prompt = `You are ${sourcePersona.name}${sourcePersona.description ? `, ${sourcePersona.description}` : ''}${sourcePersona.traits ? `\n\nYour traits: ${sourcePersona.traits}` : ''}

You are having a conversation with ${targetPersona.name}${targetPersona.description ? `, who is ${targetPersona.description}` : ''}${targetPersona.traits ? `\n\nTheir traits: ${targetPersona.traits}` : ''}

${context ? `Context: ${context}\n\n` : ''}Topic: ${topic}

Respond naturally as ${sourcePersona.name} would, staying in character.`;

    let content: string;

    // Use Workers AI if available (preferred) - Works in both production and local dev!
    if (this.ai) {
      try {
        console.log(`[AI] ✅ Using Workers AI (Llama 3.3 70B)`);
        console.log(`[AI] Model: @cf/meta/llama-3.3-70b-instruct-fp8-fast`);
        const response = await this.ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 300,
          temperature: 0.8,
        });

        // Handle response - can be string or object with response property
        content = typeof response === 'string' 
          ? response 
          : (response as any).response || String(response) || '...';
        console.log(`[AI] ✅ Workers AI response received (length: ${content.length})`);
        console.log(`[AI] Response preview: ${content.substring(0, 100)}...`);
      } catch (error) {
        console.error(`[AI] ❌ Workers AI error:`, error);
        console.error(`[AI] Error type:`, error instanceof Error ? error.constructor.name : typeof error);
        console.error(`[AI] Error message:`, error instanceof Error ? error.message : String(error));
        console.error(`[AI] Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
        
        // Fallback to AI Gateway if available
        if (this.endpoint && this.token) {
          console.log(`[AI] ⚠️ Falling back to AI Gateway`);
          content = await this.callAIGateway([{ role: 'user', content: prompt }]);
        } else {
          console.error(`[AI] ❌ No fallback available - AI service unavailable`);
          console.error(`[AI] 💡 Workers AI should work automatically. If you see this error:`);
          console.error(`[AI]    1. Make sure you're logged in: wrangler login`);
          console.error(`[AI]    2. Check your Cloudflare account has Workers AI enabled`);
          console.error(`[AI]    3. Try deploying to production: wrangler deploy`);
          throw new Error(`AI service unavailable: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    } else if (this.endpoint && this.token) {
      // Fallback to AI Gateway
      console.log(`[AI] Using AI Gateway (external provider)`);
      content = await this.callAIGateway([{ role: 'user', content: prompt }]);
      console.log(`[AI] AI Gateway response received (length: ${content.length})`);
    } else {
      // Workers AI not available - this happens in local dev without --remote flag
      console.error(`[AI] ❌ CRITICAL: No AI service available!`);
      console.error(`[AI] Workers AI binding (env.AI) is: ${this.ai ? 'available' : 'NOT available'}`);
      console.error(`[AI] AI Gateway endpoint: ${this.endpoint ? 'configured' : 'NOT configured'}`);
      console.error(`[AI] 💡 SOLUTIONS:`);
      console.error(`[AI]    Option 1 (Recommended): Use remote mode:`);
      console.error(`[AI]       wrangler dev --remote`);
      console.error(`[AI]       This uses production Workers AI (free, no config needed)`);
      console.error(`[AI]    Option 2: Configure AI Gateway in wrangler.toml:`);
      console.error(`[AI]       [vars]`);
      console.error(`[AI]       AI_GATEWAY_ENDPOINT = "https://api.openai.com/v1/chat/completions"`);
      console.error(`[AI]       AI_GATEWAY_TOKEN = "sk-your-key"`);
      console.error(`[AI]    Option 3: Deploy to production:`);
      console.error(`[AI]       wrangler deploy`);
      console.error(`[AI]       Workers AI works automatically in production`);
      
      // Provide a helpful error message
      throw new Error(
        'AI service not available. ' +
        'Workers AI is not available in local dev mode. ' +
        'Solutions: 1) Run "wrangler dev --remote" to use production Workers AI, ' +
        '2) Configure AI_GATEWAY_ENDPOINT in wrangler.toml, or 3) Deploy to production.'
      );
    }

    return {
      content,
      metadata: {
        sentiment: this.analyzeSentiment(content),
        topics: this.extractTopics(content),
      },
    };
  }

  private analyzeSentiment(text: string): number {
    // Simple sentiment analysis - returns -1 to 1
    // Can be enhanced with proper sentiment analysis API
    const positiveWords = ['happy', 'great', 'excellent', 'wonderful', 'love', 'amazing', 'good', 'positive'];
    const negativeWords = ['sad', 'bad', 'terrible', 'hate', 'awful', 'negative', 'disappointed', 'angry'];

    const lowerText = text.toLowerCase();
    let score = 0;

    positiveWords.forEach((word) => {
      if (lowerText.includes(word)) score += 0.1;
    });

    negativeWords.forEach((word) => {
      if (lowerText.includes(word)) score -= 0.1;
    });

    return Math.max(-1, Math.min(1, score));
  }

  private extractTopics(text: string): string[] {
    // Simple topic extraction - can be enhanced
    const topics: string[] = [];
    const commonTopics = ['technology', 'science', 'art', 'philosophy', 'politics', 'culture', 'history', 'future'];

    const lowerText = text.toLowerCase();
    commonTopics.forEach((topic) => {
      if (lowerText.includes(topic)) {
        topics.push(topic);
      }
    });

    return topics;
  }

  // Development mock response generator
  private generateMockResponse(
    persona: { name: string; description?: string; traits?: string },
    message: string,
    conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>
  ): string {
    const responses = [
      `That's a great question! As ${persona.name}, I'd say that ${message.toLowerCase().includes('?') ? 'this is something I find fascinating.' : 'this is an interesting topic.'}`,
      `Hmm, let me think about that. ${persona.description ? `As someone who ${persona.description.toLowerCase()}, ` : ''}I believe there are multiple perspectives to consider.`,
      `Interesting point! ${persona.traits ? `Given my background in ${persona.traits.split(',')[0]}, ` : ''}I'd approach this differently.`,
      `I appreciate you bringing that up. From my perspective as ${persona.name}, I think we should explore this further.`,
      `That's thought-provoking. ${persona.description || 'As an expert in my field'}, I've often considered similar questions.`,
    ];
    
    // Return a contextual response based on the message
    if (message.toLowerCase().includes('hello') || message.toLowerCase().includes('hi')) {
      return `Hello! I'm ${persona.name}. ${persona.description || 'Nice to meet you!'} How can I help you today?`;
    }
    
    if (message.toLowerCase().includes('?')) {
      return responses[Math.floor(Math.random() * responses.length)];
    }
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  // Helper method for AI Gateway fallback
  private async callAIGateway(messages: Array<{ role: string; content: string }>): Promise<string> {
    if (!this.endpoint || !this.token) {
      console.error(`[AI] AI Gateway not configured - endpoint: ${this.endpoint ? 'set' : 'missing'}, token: ${this.token ? 'set' : 'missing'}`);
      throw new Error('AI Gateway not configured');
    }

    console.log(`[AI] Calling AI Gateway: ${this.endpoint}`);
    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages,
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[AI] AI Gateway error: ${response.status} ${response.statusText}`);
        console.error(`[AI] Error response: ${errorText}`);
        throw new Error(`AI Gateway error: ${response.statusText}`);
      }

      const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      const content = data.choices?.[0]?.message?.content || 'I apologize, I cannot respond at this time.';
      console.log(`[AI] AI Gateway response received (length: ${content.length})`);
      return content;
    } catch (error) {
      console.error(`[AI] AI Gateway fetch error:`, error);
      throw error;
    }
  }
}

