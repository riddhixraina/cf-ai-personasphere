import { useEffect, useRef, useState, useMemo } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { api, type NetworkGraph } from '../api/client';
import './NetworkGraph.css';

export function NetworkGraph() {
  const [graph, setGraph] = useState<NetworkGraph | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const graphRef = useRef<any>(null);

  // Ensure edges is always defined as an array and nodes have required properties
  // Use useMemo to prevent unnecessary re-renders that might cause force-graph issues
  // NOTE: force-graph expects 'links' not 'edges'
  // MUST be called before any early returns (React Hooks rule)
  const safeGraph = useMemo(() => {
    if (!graph || !graph.nodes) {
      return { nodes: [], links: [] };
    }

    const nodes = (graph.nodes || []).map((node: any) => ({
      id: String(node.id || ''),
      name: String(node.name || 'Unknown'),
      description: String(node.description || ''),
      traits: String(node.traits || ''),
      interaction_count: Number(node.interaction_count) || 0,
    }));

    const links = (graph.edges || []).map((edge: any) => ({
      source: String(edge.source || ''),
      target: String(edge.target || ''),
      weight: Number(edge.weight) || 1,
      topics: Array.isArray(edge.topics) ? edge.topics : [],
      sentiment: Number(edge.sentiment) || 0,
    }));

    return { nodes, links };
  }, [graph]);

  const nodeColor = useMemo(() => {
    return (node: any) => {
      // Always return a valid hex color string
      if (!node || !node.id) return '#cbd5e0';
      if (selectedNode === node.id) return '#667eea';
      return (node.interaction_count && node.interaction_count > 0) ? '#764ba2' : '#cbd5e0';
    };
  }, [selectedNode]);

  const nodeSize = useMemo(() => {
    return (node: any) => {
      if (!node) return 5;
      return 5 + Math.sqrt(Math.max(0, node.interaction_count || 0)) * 2;
    };
  }, []);

  useEffect(() => {
    loadGraph();
    const interval = setInterval(loadGraph, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const loadGraph = async () => {
    try {
      setError(null);
      const data = await api.getNetworkGraph();
      // Ensure edges is always an array (force-graph requirement)
      const graphData = {
        nodes: data.nodes || [],
        edges: data.edges || [],
      };
      setGraph(graphData);
    } catch (error) {
      console.error('Failed to load network graph:', error);
      setError('Failed to load network graph');
      // Set empty graph on error
      setGraph({ nodes: [], edges: [] });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="network-graph-container">
        <div className="loading-state">Loading network graph...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="network-graph-container">
        <div className="empty-state">
          <p>Error loading network graph. Please try again.</p>
        </div>
      </div>
    );
  }

  if (!graph || !graph.nodes || graph.nodes.length === 0) {
    return (
      <div className="network-graph-container">
        <div className="empty-state">
          <p>No personas yet. Create some personas to see the network!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="network-graph-container">
      <div className="graph-header">
        <h3>Persona Network</h3>
        <div className="graph-stats">
          <span>{safeGraph.nodes.length} personas</span>
          <span>{safeGraph.links.length} relationships</span>
        </div>
      </div>
      <div className="graph-wrapper">
        {safeGraph.nodes.length > 0 ? (
          <ForceGraph2D
            key={`graph-${safeGraph.nodes.length}-${safeGraph.links.length}`}
            ref={graphRef}
            graphData={safeGraph}
            nodeLabel={(node: any) => `${node.name || 'Unknown'}\n${node.interaction_count || 0} interactions`}
            nodeColor={nodeColor}
            nodeVal={nodeSize}
            linkColor={() => 'rgba(102, 126, 234, 0.3)'}
            linkWidth={(link: any) => Math.sqrt(Math.max(1, link.weight || 1)) * 2}
            linkLabel={(link: any) => {
              const topics = Array.isArray(link.topics) ? link.topics.join(', ') : (link.topics || 'none');
              const sentiment = typeof link.sentiment === 'number' ? link.sentiment.toFixed(2) : 'N/A';
              return `Topics: ${topics}\nSentiment: ${sentiment}`;
            }}
            onNodeClick={(node: any) => {
              setSelectedNode(selectedNode === node.id ? null : node.id);
              // Center on node
              if (graphRef.current && node.x !== undefined && node.y !== undefined) {
                graphRef.current.centerAt(node.x, node.y, 1000);
              }
            }}
            nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D) => {
              if (node.x === undefined || node.y === undefined) return;
              const label = node.name || 'Unknown';
              const fontSize = 12;
              ctx.font = `${fontSize}px Sans-Serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = '#2d3748';
              ctx.fillText(label, node.x, node.y + 15);
            }}
            cooldownTicks={100}
            onEngineStop={() => {
              if (graphRef.current) {
                graphRef.current.zoomToFit(400, 20);
              }
            }}
            // Ensure nodes are visible and interactive
            enableZoomInteraction={true}
            enablePanInteraction={true}
            nodeRelSize={10}
            minZoom={0.1}
            maxZoom={4}
          />
        ) : (
          <div className="empty-state">
            <p>No personas to display</p>
          </div>
        )}
      </div>
      {selectedNode && (
        <div className="node-info">
          <h4>Selected Persona</h4>
          <p>{safeGraph.nodes.find((n) => n.id === selectedNode)?.name}</p>
          <p className="node-description">
            {safeGraph.nodes.find((n) => n.id === selectedNode)?.description || 'No description'}
          </p>
        </div>
      )}
    </div>
  );
}

