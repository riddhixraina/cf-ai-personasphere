import { useState } from 'react';
import { api, type Persona } from '../api/client';
import { getApiUrl } from '../utils/api-url';
import './PersonaInteraction.css';

interface PersonaInteractionProps {
  sourcePersona: Persona;
  targetPersonas: Persona[];
  onInteractionComplete: () => void;
}

export function PersonaInteraction({ sourcePersona, targetPersonas, onInteractionComplete }: PersonaInteractionProps) {
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('technology');
  const [loading, setLoading] = useState(false);

  const topics = [
    { value: 'technology', label: 'Technology' },
    { value: 'science', label: 'Science' },
    { value: 'philosophy', label: 'Philosophy' },
    { value: 'art', label: 'Art' },
    { value: 'politics', label: 'Politics' },
    { value: 'culture', label: 'Culture' },
  ];

  const handleTrigger = async () => {
    if (!selectedTarget) {
      alert('Please select a persona to interact with');
      return;
    }

    setLoading(true);
    try {
      await api.triggerPersonaToPersona({
        source_persona_id: sourcePersona.persona_id,
        target_persona_id: selectedTarget,
        topic: selectedTopic,
      });

      // Process the job immediately (for demo - in production this runs via cron)
      try {
        const response = await fetch(`${getApiUrl()}/api/jobs/process`, {
          method: 'POST',
        });
        if (!response.ok) {
          console.warn('Job processing failed, but interaction was queued');
        }
      } catch (jobError) {
        console.warn('Job processing failed:', jobError);
      }

      alert(`${sourcePersona.name} is now discussing "${topics.find(t => t.value === selectedTopic)?.label}" with ${targetPersonas.find(p => p.persona_id === selectedTarget)?.name}!`);
      onInteractionComplete();
    } catch (error) {
      alert(`Failed to trigger interaction: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="persona-interaction">
      <h4>Make {sourcePersona.name} interact with another persona</h4>
      <div className="interaction-controls">
        <select
          value={selectedTarget}
          onChange={(e) => setSelectedTarget(e.target.value)}
          disabled={loading}
        >
          <option value="">Select persona...</option>
          {targetPersonas.map((persona) => (
            <option key={persona.persona_id} value={persona.persona_id}>
              {persona.name}
            </option>
          ))}
        </select>

        <select
          value={selectedTopic}
          onChange={(e) => setSelectedTopic(e.target.value)}
          disabled={loading}
        >
          {topics.map((topic) => (
            <option key={topic.value} value={topic.value}>
              {topic.label}
            </option>
          ))}
        </select>

        <button onClick={handleTrigger} disabled={loading || !selectedTarget}>
          {loading ? 'Starting...' : 'Start Interaction'}
        </button>
      </div>
    </div>
  );
}

