import { useState, useEffect } from 'react';
import { api, type Persona } from './api/client';
import { PersonaCreator } from './components/PersonaCreator';
import { ChatInterface } from './components/ChatInterface';
import { NetworkGraph } from './components/NetworkGraph';
import { PersonaInteraction } from './components/PersonaInteraction';
import { AgentInteractionViewer } from './components/AgentInteractionViewer';
import './App.css';

type View = 'personas' | 'network' | 'chat';

function App() {
  const [view, setView] = useState<View>('personas');
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPersona, setSelectedPersona] = useState<Persona | null>(null);
  const [networkStats, setNetworkStats] = useState<any>(null);
  const [interactionViewer, setInteractionViewer] = useState<{
    source: Persona;
    target: Persona;
    topic: string;
  } | null>(null);

  useEffect(() => {
    loadPersonas();
    loadNetworkStats();
  }, []);

  const loadPersonas = async () => {
    try {
      const data = await api.listPersonas();
      setPersonas(data);
    } catch (error) {
      console.error('Failed to load personas:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadNetworkStats = async () => {
    try {
      const stats = await api.getNetworkStats();
      setNetworkStats(stats);
    } catch (error) {
      console.error('Failed to load network stats:', error);
    }
  };

  const handlePersonaCreated = () => {
    loadPersonas();
    loadNetworkStats();
  };

  const handleDeletePersona = async (persona: Persona) => {
    if (!confirm(`Are you sure you want to delete "${persona.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      console.log('Deleting persona:', persona.persona_id);
      await api.deletePersona(persona.persona_id);
      console.log('Persona deleted successfully');
      
      // Refresh the personas list
      await loadPersonas();
      await loadNetworkStats();
      
      // Close chat if this persona was selected
      if (selectedPersona?.persona_id === persona.persona_id) {
        setSelectedPersona(null);
        setView('personas');
      }
    } catch (error) {
      console.error('Delete persona error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      alert(`Failed to delete persona: ${errorMessage}`);
    }
  };

  const handleChatWithPersona = (persona: Persona) => {
    setSelectedPersona(persona);
    setView('chat');
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>PersonaSphere</h1>
          <p className="tagline">The Operating System for Multi-Agent AI Ecosystems</p>
        </div>
        <nav className="nav-tabs">
          <button
            className={view === 'personas' ? 'active' : ''}
            onClick={() => setView('personas')}
          >
            Personas
          </button>
          <button
            className={view === 'network' ? 'active' : ''}
            onClick={() => setView('network')}
          >
            Network
          </button>
          {selectedPersona && (
            <button
              className={view === 'chat' ? 'active' : ''}
              onClick={() => setView('chat')}
            >
              Chat
            </button>
          )}
        </nav>
      </header>

      <main className="app-main">
        {view === 'personas' && (
          <div className="personas-view">
            <div className="view-header">
              <h2>Personas</h2>
              <PersonaCreator onPersonaCreated={handlePersonaCreated} />
            </div>

            {loading ? (
              <div className="loading">Loading personas...</div>
            ) : personas.length === 0 ? (
              <div className="empty-state">
                <p>No personas yet. Create your first persona to get started!</p>
              </div>
            ) : (
              <div className="personas-grid">
                {personas.map((persona) => (
                  <div key={persona.persona_id} className="persona-card">
                    <div className="persona-card-header">
                      <h3>{persona.name}</h3>
                      <button
                        className="delete-persona-btn"
                        onClick={() => handleDeletePersona(persona)}
                        title="Delete persona"
                        aria-label={`Delete ${persona.name}`}
                      >
                        🗑️
                      </button>
                    </div>
                    {persona.description && <p className="persona-description">{persona.description}</p>}
                    {persona.traits && (
                      <div className="persona-traits">
                        <strong>Traits:</strong> {persona.traits}
                      </div>
                    )}
                    <div className="persona-actions">
                      <button
                        className="chat-btn"
                        onClick={() => handleChatWithPersona(persona)}
                      >
                        Chat
                      </button>
                    </div>
                    {personas.length > 1 && (
                      <div className="persona-interactions">
                        <PersonaInteraction
                          sourcePersona={persona}
                          targetPersonas={personas.filter((p) => p.persona_id !== persona.persona_id)}
                          onInteractionComplete={() => {
                            loadNetworkStats();
                            // Refresh network stats
                            setTimeout(() => {
                              loadNetworkStats();
                            }, 2000);
                          }}
                        />
                        <button
                          className="watch-collaboration-btn"
                          onClick={() => {
                            const target = personas.find((p) => p.persona_id !== persona.persona_id);
                            if (target) {
                              const topic = prompt('Enter a topic for the agents to collaborate on:', 'technology');
                              if (topic) {
                                setInteractionViewer({
                                  source: persona,
                                  target: target,
                                  topic: topic,
                                });
                              }
                            }
                          }}
                        >
                          👁️ Watch Collaboration
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'network' && (
          <div className="network-view">
            <div className="view-header">
              <h2>Network Visualization</h2>
              {networkStats && (
                <div className="network-stats">
                  <div className="stat">
                    <span className="stat-value">{networkStats.total_personas}</span>
                    <span className="stat-label">Personas</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{networkStats.total_interactions}</span>
                    <span className="stat-label">Interactions</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{networkStats.total_relationships}</span>
                    <span className="stat-label">Relationships</span>
                  </div>
                </div>
              )}
            </div>
            <NetworkGraph />
          </div>
        )}

        {view === 'chat' && selectedPersona && (
          <div className="chat-view">
            <ChatInterface
              persona={selectedPersona}
              onClose={() => {
                setSelectedPersona(null);
                setView('personas');
              }}
            />
          </div>
        )}
      </main>

      {interactionViewer && (
        <div className="interaction-viewer-overlay">
          <div className="interaction-viewer-container">
            <AgentInteractionViewer
              sourcePersona={interactionViewer.source}
              targetPersona={interactionViewer.target}
              topic={interactionViewer.topic}
              onClose={() => setInteractionViewer(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
