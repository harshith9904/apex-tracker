import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getProjects } from '../api';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getProjects()
      .then((data) => {
        setProjects(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to load projects. Is the backend server running?');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-md">
        <p className="text-red-700 font-medium">{error}</p>
        <button 
          onClick={() => { setLoading(true); setError(null); getProjects().then(setProjects).then(() => setLoading(false)).catch(e => setError('Failed to load projects.')); }}
          className="mt-2 text-sm text-red-600 underline font-semibold hover:text-red-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Projects Dashboard</h1>
          <p className="text-gray-500 mt-1">Select a project workspace to manage issues and sprints.</p>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200 shadow-sm">
          <p className="text-gray-500 font-medium">No projects found. Seed the database first.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link key={project.id} href={`/projects/${project.id}`} passHref legacyBehavior>
              <a className="block bg-white rounded-xl border border-gray-200 shadow-sm p-6 hover:shadow-md hover:border-blue-500 hover:ring-1 hover:ring-blue-500 transition-all cursor-pointer group">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 font-bold group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    {project.project_key}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mt-4 group-hover:text-blue-600 transition-colors">
                  {project.name}
                </h3>
                <p className="text-gray-400 text-xs mt-2">
                  Created at {new Date(project.created_at).toLocaleDateString()}
                </p>
                <div className="mt-4 flex items-center text-sm font-semibold text-blue-600">
                  Open Kanban Board &rarr;
                </div>
              </a>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
