// ============================================================================
// ApexTracker - Frontend API Helpers
//
// Thin wrappers around `fetch`. Every function does exactly one HTTP call and
// returns parsed JSON, so components never need to touch `fetch` directly.
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

// Shared helper: run a fetch, throw a readable error if the response isn't OK.
async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request to ${path} failed with status ${res.status}`);
  }

  return res.json();
}

// --- Auth / Users ------------------------------------------------------------

export function login(email, password) {
  return request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function getUsers() {
  return request('/users');
}

export function signup(name, email, password) {
  return request('/users', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

// --- Projects ---------------------------------------------------------------

export function getProjects() {
  return request('/projects');
}

// --- Issues -------------------------------------------------------------

export function getIssues(projectId) {
  return request(`/projects/${projectId}/issues`);
}

export function getIssue(issueId) {
  return request(`/issues/${issueId}`);
}

export function createIssue(projectId, issueData) {
  // issueData: { title, description, priority, reporter_id, assignee_id }
  return request(`/projects/${projectId}/issues`, {
    method: 'POST',
    body: JSON.stringify(issueData),
  });
}

export function updateIssue(issueId, changes) {
  // changes: any subset of { title, description, status, priority, board_order, assignee_id }
  return request(`/issues/${issueId}`, {
    method: 'PUT',
    body: JSON.stringify(changes),
  });
}

// --- Comments -----------------------------------------------------------

export function addComment(issueId, userId, message) {
  return request(`/issues/${issueId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ user_id: userId, message }),
  });
}
