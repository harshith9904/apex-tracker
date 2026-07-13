// ============================================================================
// ApexTracker - Shared Types
//
// Mirrors the Postgres schema in backend/schema.sql. The frontend imports
// these so API responses are typed instead of passed around as `any`.
// ============================================================================

export type IssueStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high';

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Project {
  id: number;
  name: string;
  project_key: string; // e.g. 'PROJ'
  created_at: string;
}

export interface Issue {
  id: number;
  project_id: number;
  title: string;
  description: string;
  status: IssueStatus;
  priority: Priority;
  board_order: number;
  assignee_id: number | null;
  reporter_id: number;
  custom_fields: Record<string, any>;
  created_at: string;

  // These two are joined in by the backend (see server.js) so the frontend
  // can show names without a separate lookup.
  assignee_name?: string | null;
  reporter_name?: string;
}

export interface Comment {
  id: number;
  issue_id: number;
  user_id: number;
  message: string;
  created_at: string;
  user_name?: string; // joined in by the backend
}

// Full issue + its comments, returned by GET /api/issues/:issueId
export interface IssueWithComments extends Issue {
  comments: Comment[];
}

// The four fixed Kanban columns, in display order.
export const BOARD_COLUMNS: { key: IssueStatus; label: string }[] = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'review', label: 'Review' },
  { key: 'done', label: 'Done' },
];
