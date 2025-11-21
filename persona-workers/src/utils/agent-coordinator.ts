/**
 * Enhanced Agent Coordination System
 * Handles discovery, negotiation, delegation, and coalition formation
 */

import { AIService } from './ai';
import { WebSearchService } from './web-search';
import { DocumentProcessor } from './document-processor';
import type { D1Database } from '@cloudflare/workers-types';

export interface AgentCapability {
  agent_id: string;
  agent_name: string;
  capabilities: string[];
  expertise: string[];
  availability: boolean;
  trust_score?: number;
}

export interface Task {
  task_id: string;
  description: string;
  required_capabilities: string[];
  priority: 'low' | 'medium' | 'high';
  deadline?: string;
}

export interface Negotiation {
  negotiation_id: string;
  from_agent: string;
  to_agent: string;
  task: Task;
  proposal: string;
  status: 'pending' | 'accepted' | 'rejected' | 'countered';
  counter_proposal?: string;
}

export interface Delegation {
  delegation_id: string;
  from_agent: string;
  to_agent: string;
  task: Task;
  context: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  result?: string;
}

export class AgentCoordinator {
  constructor(
    private aiService: AIService,
    private webSearch: WebSearchService,
    private documentProcessor: DocumentProcessor,
    private db: D1Database
  ) {}

  /**
   * Discover agents with specific capabilities
   */
  async discoverAgents(
    requiredCapabilities: string[],
    context?: string
  ): Promise<AgentCapability[]> {
    // Query database for agents with matching capabilities
    const query = `
      SELECT persona_id, name, description, traits
      FROM personas
      WHERE description LIKE ? OR traits LIKE ?
      LIMIT 10
    `;

    const capabilityQuery = requiredCapabilities.join(' OR ');
    const results = await this.db
      .prepare(query)
      .bind(`%${capabilityQuery}%`, `%${capabilityQuery}%`)
      .all();

    const agents: AgentCapability[] = (results.results || []).map((persona: any) => ({
      agent_id: persona.persona_id,
      agent_name: persona.name,
      capabilities: this.extractCapabilities(persona),
      expertise: this.extractExpertise(persona),
      availability: true,
      trust_score: 0.8, // Default trust score
    }));

    // Rank agents by relevance
    return this.rankAgentsByRelevance(agents, requiredCapabilities, context);
  }

  /**
   * Negotiate task assignment between agents
   */
  async negotiateTask(
    fromAgent: { id: string; name: string; description?: string },
    toAgent: { id: string; name: string; description?: string },
    task: Task
  ): Promise<Negotiation> {
    // Generate negotiation proposal using AI
    const proposalPrompt = `You are ${fromAgent.name}${fromAgent.description ? `, ${fromAgent.description}` : ''}.

You need to negotiate with ${toAgent.name}${toAgent.description ? `, who is ${toAgent.description}` : ''} to complete this task:

Task: ${task.description}
Required capabilities: ${task.required_capabilities.join(', ')}
Priority: ${task.priority}

Generate a professional, persuasive proposal to delegate this task. Explain why ${toAgent.name} is the right agent for this task and what benefits they would gain.`;

    const proposal = await this.aiService.generateResponse(
      {
        name: fromAgent.name,
        description: fromAgent.description,
      },
      '',
      proposalPrompt
    );

    const negotiation: Negotiation = {
      negotiation_id: crypto.randomUUID(),
      from_agent: fromAgent.id,
      to_agent: toAgent.id,
      task,
      proposal: proposal.content,
      status: 'pending',
    };

    // Simulate agent response (in production, this would be async)
    const response = await this.evaluateProposal(toAgent, negotiation);
    negotiation.status = response.accepted ? 'accepted' : 'rejected';
    if (response.counter_proposal) {
      negotiation.status = 'countered';
      negotiation.counter_proposal = response.counter_proposal;
    }

    return negotiation;
  }

  /**
   * Delegate a task to another agent
   */
  async delegateTask(
    fromAgent: { id: string; name: string; description?: string },
    toAgent: { id: string; name: string; description?: string },
    task: Task,
    context: string
  ): Promise<Delegation> {
    // Perform web research if needed
    let researchContext = '';
    if (task.description.includes('research') || task.description.includes('find')) {
      try {
        researchContext = await this.webSearch.researchTopic(task.description);
      } catch (error) {
        console.error('Research failed:', error);
      }
    }

    const fullContext = `${context}\n\n${researchContext}`;

    // Generate task execution plan
    const executionPrompt = `You are ${toAgent.name}${toAgent.description ? `, ${toAgent.description}` : ''}.

You have been delegated this task by ${fromAgent.name}:

Task: ${task.description}
Required capabilities: ${task.required_capabilities.join(', ')}
Priority: ${task.priority}

Context: ${fullContext}

Execute this task. Provide a detailed plan and result.`;

    const result = await this.aiService.generateResponse(
      {
        name: toAgent.name,
        description: toAgent.description,
      },
      fullContext,
      executionPrompt
    );

    const delegation: Delegation = {
      delegation_id: crypto.randomUUID(),
      from_agent: fromAgent.id,
      to_agent: toAgent.id,
      task,
      context: fullContext,
      status: 'completed',
      result: result.content,
    };

    return delegation;
  }

  /**
   * Form a coalition of agents to tackle a complex problem
   */
  async formCoalition(
    problem: string,
    requiredCapabilities: string[]
  ): Promise<{
    coalition_id: string;
    agents: AgentCapability[];
    plan: string;
  }> {
    // Discover agents
    const discoveredAgents = await this.discoverAgents(requiredCapabilities, problem);

    // Select best agents for coalition
    const coalitionAgents = discoveredAgents.slice(0, 3); // Top 3 agents

    // Generate coalition plan using AI
    const planPrompt = `A coalition of agents needs to solve this problem:

Problem: ${problem}
Required capabilities: ${requiredCapabilities.join(', ')}

Coalition members:
${coalitionAgents.map((a, i) => `${i + 1}. ${a.agent_name} - Capabilities: ${a.capabilities.join(', ')}`).join('\n')}

Create a detailed plan for how these agents should collaborate, delegate tasks, and coordinate to solve the problem.`;

    const planResponse = await this.aiService.generateResponse(
      {
        name: 'Coalition Coordinator',
        description: 'Coordinates multi-agent collaborations',
      },
      '',
      planPrompt
    );

    return {
      coalition_id: crypto.randomUUID(),
      agents: coalitionAgents,
      plan: planResponse.content,
    };
  }

  /**
   * Extract capabilities from persona description
   */
  private extractCapabilities(persona: any): string[] {
    const text = `${persona.description || ''} ${persona.traits || ''}`.toLowerCase();
    const capabilities: string[] = [];

    const capabilityKeywords: Record<string, string[]> = {
      research: ['research', 'analyze', 'study', 'investigate'],
      coding: ['code', 'program', 'develop', 'software', 'programming'],
      writing: ['write', 'author', 'content', 'documentation'],
      design: ['design', 'ui', 'ux', 'visual', 'creative'],
      analysis: ['analyze', 'data', 'statistics', 'metrics'],
    };

    for (const [capability, keywords] of Object.entries(capabilityKeywords)) {
      if (keywords.some((keyword) => text.includes(keyword))) {
        capabilities.push(capability);
      }
    }

    return capabilities.length > 0 ? capabilities : ['general'];
  }

  /**
   * Extract expertise areas from persona
   */
  private extractExpertise(persona: any): string[] {
    const text = `${persona.description || ''} ${persona.traits || ''}`;
    // Simple extraction - in production, use NLP
    const expertise: string[] = [];
    const commonExpertise = ['technology', 'science', 'art', 'philosophy', 'politics', 'culture'];

    commonExpertise.forEach((area) => {
      if (text.toLowerCase().includes(area)) {
        expertise.push(area);
      }
    });

    return expertise.length > 0 ? expertise : ['general'];
  }

  /**
   * Rank agents by relevance to required capabilities
   */
  private rankAgentsByRelevance(
    agents: AgentCapability[],
    requiredCapabilities: string[],
    context?: string
  ): AgentCapability[] {
    return agents
      .map((agent) => {
        const score = requiredCapabilities.reduce((acc, capability) => {
          if (agent.capabilities.includes(capability)) {
            return acc + 1;
          }
          return acc;
        }, 0);
        return { ...agent, relevance_score: score };
      })
      .sort((a, b) => (b as any).relevance_score - (a as any).relevance_score);
  }

  /**
   * Evaluate a negotiation proposal
   */
  private async evaluateProposal(
    agent: { id: string; name: string; description?: string },
    negotiation: Negotiation
  ): Promise<{ accepted: boolean; counter_proposal?: string }> {
    const evaluationPrompt = `You are ${agent.name}${agent.description ? `, ${agent.description}` : ''}.

You have received this proposal from ${negotiation.from_agent}:

Proposal: ${negotiation.proposal}

Task: ${negotiation.task.description}
Required capabilities: ${negotiation.task.required_capabilities.join(', ')}

Evaluate this proposal. Respond with either:
1. "ACCEPT" if you agree to take on the task
2. "REJECT" if you cannot take on the task
3. A counter-proposal if you want to negotiate terms

Be realistic about your capabilities and availability.`;

    const response = await this.aiService.generateResponse(
      {
        name: agent.name,
        description: agent.description,
      },
      '',
      evaluationPrompt
    );

    const content = response.content.toUpperCase();
    if (content.includes('ACCEPT')) {
      return { accepted: true };
    } else if (content.includes('REJECT')) {
      return { accepted: false };
    } else {
      return { accepted: false, counter_proposal: response.content };
    }
  }
}


