import { useState, useCallback } from 'react';

export interface Project {
  id: number;
  name: string;
  description: string | null;
  videoCount: number;
  conceptCount: number;
  masteredCount: number;
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<number | null>(null);

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      const data = await res.json();
      if (data.projects) {
        setProjects(data.projects);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const createProject = useCallback(async (name: string, description?: string) => {
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      if (res.ok) {
        await loadProjects();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  }, [loadProjects]);

  const moveVideoToProject = useCallback(async (videoId: number, projectId: number | null) => {
    try {
      await fetch('/api/videos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: videoId, projectId }),
      });
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  }, []);

  return {
    projects,
    activeProjectId,
    setActiveProjectId,
    loadProjects,
    createProject,
    moveVideoToProject,
  };
}
