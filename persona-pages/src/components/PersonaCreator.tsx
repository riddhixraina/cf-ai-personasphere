import { useState } from 'react';
import { api, type CreatePersonaRequest } from '../api/client';
import './PersonaCreator.css';

interface PersonaCreatorProps {
  onPersonaCreated: () => void;
}

export function PersonaCreator({ onPersonaCreated }: PersonaCreatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<CreatePersonaRequest>({
    name: '',
    description: '',
    traits: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.createPersona(formData);
      setFormData({ name: '', description: '', traits: '' });
      setIsOpen(false);
      onPersonaCreated();
    } catch (error) {
      alert(`Failed to create persona: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button className="create-persona-btn" onClick={() => setIsOpen(true)}>
        + Create Persona
      </button>
    );
  }

  return (
    <div className="persona-creator-overlay" onClick={() => setIsOpen(false)}>
      <div className="persona-creator-modal" onClick={(e) => e.stopPropagation()}>
        <h2>Create New Persona</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name *</label>
            <input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="e.g., Dr. Sarah Chen"
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="A brief description of the persona..."
              rows={3}
            />
          </div>

          <div className="form-group">
            <label htmlFor="traits">Traits & Characteristics</label>
            <textarea
              id="traits"
              value={formData.traits}
              onChange={(e) => setFormData({ ...formData, traits: e.target.value })}
              placeholder="e.g., Analytical, curious, loves science fiction, expert in AI research..."
              rows={4}
            />
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => setIsOpen(false)} disabled={loading}>
              Cancel
            </button>
            <button type="submit" disabled={loading || !formData.name}>
              {loading ? 'Creating...' : 'Create Persona'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

