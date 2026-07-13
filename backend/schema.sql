-- ============================================================================
-- ApexTracker - PostgreSQL Schema
-- Plain SQL (no ORM) so the shape of the data is easy to read and reason about.
-- ============================================================================

-- Users of the system (issue reporters / assignees / commenters)
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  email      VARCHAR(255) NOT NULL UNIQUE,
  name       VARCHAR(255) NOT NULL,
  password   VARCHAR(255) NOT NULL, -- store a bcrypt hash here, never plain text
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- A Project groups issues together, e.g. "APEX" -> APEX-1, APEX-2, ...
CREATE TABLE projects (
  id         SERIAL PRIMARY KEY,
  name       VARCHAR(255) NOT NULL,
  project_key VARCHAR(10) NOT NULL UNIQUE, -- short code, e.g. 'PROJ'
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- An Issue is a single card on the Kanban board.
CREATE TABLE issues (
  id            SERIAL PRIMARY KEY,
  project_id    INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title         VARCHAR(255) NOT NULL,
  description   TEXT DEFAULT '',

  -- Kept as plain VARCHAR + CHECK instead of a Postgres ENUM so new values
  -- can be added later with a simple constraint change (no ALTER TYPE dance).
  status        VARCHAR(20) NOT NULL DEFAULT 'todo'
                CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  priority      VARCHAR(10) NOT NULL DEFAULT 'medium'
                CHECK (priority IN ('low', 'medium', 'high')),

  -- Position of the card within its status column. Lower = higher up the list.
  board_order   INTEGER NOT NULL DEFAULT 0,

  assignee_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reporter_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,

  -- Free-form extra data (e.g. { "estimate": "3d", "labels": ["bug"] })
  custom_fields JSONB DEFAULT '{}',

  created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Comments left on an issue.
CREATE TABLE comments (
  id         SERIAL PRIMARY KEY,
  issue_id   INTEGER NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message    TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- Indexes to keep the board query (fetch by project, ordered by column) fast.
-- ----------------------------------------------------------------------------
CREATE INDEX idx_issues_project_id ON issues(project_id);
CREATE INDEX idx_issues_project_status ON issues(project_id, status, board_order);
CREATE INDEX idx_comments_issue_id ON comments(issue_id);

-- ----------------------------------------------------------------------------
-- Optional: a bit of seed data to develop against locally.
-- ----------------------------------------------------------------------------
INSERT INTO users (email, name, password) VALUES
  ('alice@apex.dev', 'Alice', 'hashed_password_1'),
  ('bob@apex.dev',   'Bob',   'hashed_password_2');

INSERT INTO projects (name, project_key) VALUES
  ('ApexTracker Core', 'APEX');

INSERT INTO issues (project_id, title, description, status, priority, board_order, reporter_id, assignee_id) VALUES
  (1, 'Set up project skeleton', 'Initialize backend and frontend folders', 'done', 'medium', 0, 1, 1),
  (1, 'Design database schema', 'Users, Projects, Issues, Comments', 'in_progress', 'high', 0, 1, 2),
  (1, 'Build Kanban board UI', 'Drag and drop cards between columns', 'todo', 'high', 0, 2, NULL);
