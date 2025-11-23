import { useState, useEffect, useCallback } from 'react';
import { MCPServer } from '@/lib/context/mcp-context';

export function useMCPServersDB(userId: string) {
  const [servers, setServers] = useState<MCPServer[]>([]);
  const [selectedServerIds, setSelectedServerIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch servers from database
  const fetchServers = useCallback(async () => {
    if (!userId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/mcp-servers?userId=${userId}`);

      if (!response.ok) {
        throw new Error('Failed to fetch MCP servers');
      }

      const data = await response.json();
      setServers(data.servers || []);
      setSelectedServerIds(data.selectedServerIds || []);
    } catch (err) {
      console.error('Error fetching MCP servers:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Load servers on mount
  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  // Add a new server
  const addServer = useCallback(async (serverData: Omit<MCPServer, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/mcp-servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...serverData, userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to add MCP server');
      }

      const newServer = await response.json();
      setServers(prev => [...prev, newServer]);
      return newServer;
    } catch (err) {
      console.error('Error adding MCP server:', err);
      throw err;
    }
  }, [userId]);

  // Update a server
  const updateServer = useCallback(async (
    serverId: string,
    updates: Partial<MCPServer>
  ) => {
    try {
      const response = await fetch(`/api/mcp-servers/${serverId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, userId }),
      });

      if (!response.ok) {
        throw new Error('Failed to update MCP server');
      }

      const updatedServer = await response.json();
      setServers(prev =>
        prev.map(s => (s.id === serverId ? updatedServer : s))
      );
      return updatedServer;
    } catch (err) {
      console.error('Error updating MCP server:', err);
      throw err;
    }
  }, [userId]);

  // Delete a server
  const deleteServer = useCallback(async (serverId: string) => {
    try {
      const response = await fetch(`/api/mcp-servers/${serverId}?userId=${userId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete MCP server');
      }

      setServers(prev => prev.filter(s => s.id !== serverId));
      setSelectedServerIds(prev => prev.filter(id => id !== serverId));
    } catch (err) {
      console.error('Error deleting MCP server:', err);
      throw err;
    }
  }, [userId]);

  // Toggle server selection
  const toggleServerSelection = useCallback(async (serverId: string, selected: boolean) => {
    try {
      const response = await fetch('/api/mcp-servers/selected', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, mcpServerId: serverId, selected }),
      });

      if (!response.ok) {
        throw new Error('Failed to toggle server selection');
      }

      if (selected) {
        setSelectedServerIds(prev => [...prev, serverId]);
      } else {
        setSelectedServerIds(prev => prev.filter(id => id !== serverId));
      }
    } catch (err) {
      console.error('Error toggling server selection:', err);
      throw err;
    }
  }, [userId]);

  // Update all selected servers
  const updateSelectedServers = useCallback(async (serverIds: string[]) => {
    try {
      const response = await fetch('/api/mcp-servers/selected', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, mcpServerIds: serverIds }),
      });

      if (!response.ok) {
        throw new Error('Failed to update selected servers');
      }

      setSelectedServerIds(serverIds);
    } catch (err) {
      console.error('Error updating selected servers:', err);
      throw err;
    }
  }, [userId]);

  return {
    servers,
    setServers,
    selectedServerIds,
    loading,
    error,
    addServer,
    updateServer,
    deleteServer,
    toggleServerSelection,
    updateSelectedServers,
    refetch: fetchServers,
  };
}
