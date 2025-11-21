import { useState, useEffect, useRef } from 'react';
import { api, type Persona, type Message, type Conversation } from '../api/client';
import './ChatInterface.css';

interface ChatInterfaceProps {
  persona: Persona;
  onClose: () => void;
}

export function ChatInterface({ persona, onClose }: ChatInterfaceProps) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    initializeConversation();
    initializeSpeechRecognition();
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [persona.persona_id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeSpeechRecognition = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          alert('Microphone permission denied. Please enable microphone access in your browser settings.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  };

  const handleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert('Voice input is not supported in your browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Failed to start speech recognition:', error);
        setIsListening(false);
      }
    }
  };

  const initializeConversation = async () => {
    try {
      const conv = await api.createConversation({
        persona_id: persona.persona_id,
        user_id: 'user-1', // In production, get from auth
      });
      setConversation(conv);
      setMessages(conv.messages || []);
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !conversation || loading) return;

    const messageContent = input;
    setInput('');
    setLoading(true);

    // Add user message optimistically
    const userMessage: Message = {
      message_id: crypto.randomUUID(),
      conversation_id: conversation.conversation_id,
      sender_type: 'user',
      sender_id: 'user-1',
      content: messageContent,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);

    try {
      const response = await api.sendMessage(conversation.conversation_id, messageContent, 'user-1');
      // Replace optimistic message with actual messages from API (avoids duplicates)
      setMessages((prev) => {
        // Remove the optimistic user message we added
        const withoutOptimistic = prev.slice(0, -1);
        // Add the actual user message and persona response from API
        return [...withoutOptimistic, response.user_message, response.persona_message];
      });
    } catch (error) {
      alert(`Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`);
      // Remove the optimistic user message on error
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-interface">
      <div className="chat-header">
        <div className="chat-persona-info">
          <h3>{persona.name}</h3>
          {persona.description && <p className="persona-description">{persona.description}</p>}
        </div>
        <button className="close-btn" onClick={onClose}>×</button>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <div className="empty-state">
            <p>Start a conversation with {persona.name}...</p>
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.message_id}
            className={`message ${message.sender_type === 'user' ? 'user-message' : 'persona-message'}`}
          >
            <div className="message-content">{message.content}</div>
            <div className="message-time">
              {new Date(message.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
        {loading && (
          <div className="message persona-message">
            <div className="message-content typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-form" onSubmit={handleSend}>
        <div className="input-container">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${persona.name}...`}
            disabled={loading}
          />
          <button
            type="button"
            className={`voice-button ${isListening ? 'listening' : ''}`}
            onClick={handleVoiceInput}
            disabled={loading}
            title={isListening ? 'Stop recording' : 'Start voice input'}
          >
            🎤
          </button>
        </div>
        <button type="submit" disabled={loading || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}

