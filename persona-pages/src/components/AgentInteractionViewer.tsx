import { useState, useEffect, useRef } from 'react';
import { api, type Persona } from '../api/client';
import { getApiUrl } from '../utils/api-url';
import './AgentInteractionViewer.css';

interface InteractionMessage {
  id: string;
  from: string;
  to: string;
  content: string;
  timestamp: string;
  type: 'message' | 'delegation' | 'negotiation' | 'discovery' | 'task_complete';
  metadata?: {
    task?: string;
    result?: string;
    confidence?: number;
  };
}

interface AgentInteractionViewerProps {
  sourcePersona: Persona;
  targetPersona: Persona;
  topic: string;
  onClose: () => void;
}

export function AgentInteractionViewer({
  sourcePersona,
  targetPersona,
  topic,
  onClose,
}: AgentInteractionViewerProps) {
  const [messages, setMessages] = useState<InteractionMessage[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<string>('Ready to start');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const startInteraction = async () => {
    setIsActive(true);
    setStatus('Starting interaction...');
    setMessages([]);

    try {
      // Start the interaction via API
      const response = await api.triggerPersonaToPersona({
        source_persona_id: sourcePersona.persona_id,
        target_persona_id: targetPersona.persona_id,
        topic,
      });

      // Set up Server-Sent Events for real-time updates
      const apiUrl = getApiUrl();
      const eventSource = new EventSource(
        `${apiUrl}/api/interactions/${response.job_id}/stream`
      );

      eventSourceRef.current = eventSource;

      // Generic message handler (fallback)
      eventSource.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          console.log('SSE generic message:', data);
          
          if (data.type === 'message') {
            setMessages((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                from: data.from,
                to: data.to,
                content: data.content,
                timestamp: new Date().toISOString(),
                type: data.message_type || 'message',
                metadata: data.metadata,
              },
            ]);
            setStatus(`Active - ${data.from} → ${data.to}`);
          } else if (data.type === 'status') {
            setStatus(data.message);
          } else if (data.type === 'complete') {
            setStatus('Interaction complete');
            setIsActive(false);
            eventSource.close();
          }
        } catch (error) {
          console.error('Failed to parse SSE message:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('SSE connection error:', error);
        console.error('EventSource readyState:', eventSource.readyState);
        setStatus('Connection error - polling for updates...');
        // Fallback to polling if SSE fails
        pollForUpdates(response.job_id);
      };

      // Handle specific event types
      eventSource.addEventListener('status', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          setStatus(data.message);
          console.log('SSE status event:', data);
        } catch (error) {
          console.error('Failed to parse status event:', error);
        }
      });

      eventSource.addEventListener('message', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'message') {
            setMessages((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                from: data.from,
                to: data.to,
                content: data.content,
                timestamp: new Date().toISOString(),
                type: data.message_type || 'message',
                metadata: data.metadata,
              },
            ]);
            setStatus(`Active - ${data.from} → ${data.to}`);
            console.log('SSE message event:', data);
          }
        } catch (error) {
          console.error('Failed to parse message event:', error);
        }
      });

      eventSource.addEventListener('complete', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          setStatus('Interaction complete');
          setIsActive(false);
          eventSource.close();
          console.log('SSE complete event:', data);
        } catch (error) {
          console.error('Failed to parse complete event:', error);
        }
      });

      eventSource.addEventListener('error', (event) => {
        console.error('SSE error event:', event);
        setStatus('Connection error - polling for updates...');
        // Fallback to polling if SSE fails
        if (response?.job_id) {
          pollForUpdates(response.job_id);
        }
      });

      // Also poll as fallback
      pollForUpdates(response.job_id);
    } catch (error) {
      console.error('Failed to start interaction:', error);
      setStatus('Failed to start interaction');
      setIsActive(false);
    }
  };

  const pollForUpdates = async (jobId: string) => {
    let pollCount = 0;
    const maxPolls = 30; // Stop after 30 polls (1 minute)
    
    const pollInterval = setInterval(async () => {
      pollCount++;
      
      // Stop polling after max attempts
      if (pollCount > maxPolls) {
        clearInterval(pollInterval);
        if (messages.length === 0) {
          setStatus('Timeout - No messages received. Check if Workers AI is available.');
          setIsActive(false);
        }
        return;
      }
      
      try {
        const apiUrl = getApiUrl();
        const response = await fetch(`${apiUrl}/api/interactions/${jobId}/messages`);
        
        if (response.ok) {
          const data = await response.json();
          console.log(`[POLL] Job status: ${data.status}, Messages: ${data.messages?.length || 0}`);
          
          if (data.status === 'failed' || data.status === 'error') {
            clearInterval(pollInterval);
            setIsActive(false);
            setStatus(`Failed: ${data.error || 'Unknown error'}`);
            return;
          }
          
          if (data.messages && Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages(data.messages);
          }
          
          if (data.status === 'completed') {
            clearInterval(pollInterval);
            setIsActive(false);
            setStatus('Interaction complete');
          }
        }
      } catch (error) {
        console.error('Polling error:', error);
        // Don't stop polling on network errors, but limit attempts
        if (pollCount >= maxPolls) {
          clearInterval(pollInterval);
          setStatus('Polling stopped due to errors');
          setIsActive(false);
        }
      }
    }, 2000); // Poll every 2 seconds
  };

  const stopInteraction = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }
    setIsActive(false);
    setStatus('Stopped');
  };

  const getMessageIcon = (type: string) => {
    switch (type) {
      case 'delegation':
        return '↗️';
      case 'negotiation':
        return '🤝';
      case 'discovery':
        return '🔍';
      case 'task_complete':
        return '✅';
      default:
        return '💬';
    }
  };

  return (
    <div className="agent-interaction-viewer">
      <div className="viewer-header">
        <div className="viewer-title">
          <h3>Agent Collaboration</h3>
          <div className="agent-pair">
            <span className="agent-name">{sourcePersona.name}</span>
            <span className="connector">↔</span>
            <span className="agent-name">{targetPersona.name}</span>
          </div>
          <div className="topic-badge">{topic}</div>
        </div>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="viewer-status">
        <div className={`status-indicator ${isActive ? 'active' : ''}`}></div>
        <span>{status}</span>
      </div>

      <div className="interaction-controls">
        {!isActive ? (
          <button className="start-btn" onClick={startInteraction}>
            Start Collaboration
          </button>
        ) : (
          <button className="stop-btn" onClick={stopInteraction}>
            Stop
          </button>
        )}
      </div>

      <div className="messages-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🤖</div>
            <p>No interactions yet</p>
            <p className="empty-hint">Click "Start Collaboration" to watch agents interact</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`interaction-message ${message.type} ${
                message.from === sourcePersona.name ? 'from-source' : 'from-target'
              }`}
            >
              <div className="message-header">
                <span className="message-icon">{getMessageIcon(message.type)}</span>
                <span className="message-from">{message.from}</span>
                {message.to && (
                  <>
                    <span className="message-arrow">→</span>
                    <span className="message-to">{message.to}</span>
                  </>
                )}
                <span className="message-time">
                  {new Date(message.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div className="message-content">{message.content}</div>
              {message.metadata && (
                <div className="message-metadata">
                  {message.metadata.task && (
                    <div className="metadata-item">
                      <strong>Task:</strong> {message.metadata.task}
                    </div>
                  )}
                  {message.metadata.result && (
                    <div className="metadata-item">
                      <strong>Result:</strong> {message.metadata.result}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}

