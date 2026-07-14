// ============================================================================
// ApexTracker - Express Backend (Prisma & SQLite Migration)
//
// Refactored to use Prisma ORM and SQLite database file instead of PostgreSQL.
// All API endpoints, JSON request/response formats, and field properties
// remain 100% compatible with the Next.js frontend.
// ============================================================================

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json());

// Allowed values, kept in sync with the schema constraints.
const VALID_STATUSES = ['todo', 'in_progress', 'review', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

const BCRYPT_SALT_ROUNDS = 10;

// ============================================================================
// USERS
// ============================================================================

// GET /api/users
// Returns every user (no passwords), for assignee pickers and the like.
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, email: true, created_at: true }
    });
    res.json(users);
  } catch (err) {
    console.error('GET /api/users failed:', err);
    res.status(500).json({ error: 'Could not fetch users' });
  }
});

// POST /api/login
// Verifies email/password against the stored bcrypt hash.
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;

    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      created_at: user.created_at
    });
  } catch (err) {
    console.error('POST /api/login failed:', err);
    res.status(500).json({ error: `Could not log in: ${err.message}` });
  }
});

// POST /api/users
// Creates a new user. Password is hashed before storage; never returned.
app.post('/api/users', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }

  try {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'A user with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const user = await prisma.user.create({
      data: { name, email, password: passwordHash }
    });

    res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      created_at: user.created_at
    });
  } catch (err) {
    console.error('POST /api/users failed:', err);
    res.status(500).json({ error: `Could not create user: ${err.message}` });
  }
});

// ============================================================================
// PROJECTS
// ============================================================================

// GET /api/projects
// Returns every project, for the dashboard list.
app.get('/api/projects', async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { created_at: 'desc' }
    });
    res.json(projects);
  } catch (err) {
    console.error('GET /api/projects failed:', err);
    res.status(500).json({ error: 'Could not fetch projects' });
  }
});

// ============================================================================
// ISSUES
// ============================================================================

// GET /api/projects/:projectId/issues
// Returns all issues for a project, ordered so the board can render each
// column top-to-bottom without any client-side sorting.
app.get('/api/projects/:projectId/issues', async (req, res) => {
  const projectId = Number(req.params.projectId);

  try {
    const issues = await prisma.issue.findMany({
      where: { project_id: projectId },
      orderBy: [
        { status: 'asc' },
        { board_order: 'asc' }
      ],
      include: {
        assignee: { select: { name: true } },
        reporter: { select: { name: true } }
      }
    });

    const formattedIssues = issues.map(issue => {
      let customFieldsParsed = {};
      if (issue.custom_fields) {
        try {
          customFieldsParsed = JSON.parse(issue.custom_fields);
        } catch (e) {
          customFieldsParsed = {};
        }
      }

      return {
        id: issue.id,
        project_id: issue.project_id,
        title: issue.title,
        description: issue.description,
        status: issue.status,
        priority: issue.priority,
        board_order: issue.board_order,
        assignee_id: issue.assignee_id,
        reporter_id: issue.reporter_id,
        custom_fields: customFieldsParsed,
        created_at: issue.created_at,
        assignee_name: issue.assignee ? issue.assignee.name : null,
        reporter_name: issue.reporter ? issue.reporter.name : null
      };
    });

    res.json(formattedIssues);
  } catch (err) {
    console.error('GET /api/projects/:projectId/issues failed:', err);
    res.status(500).json({ error: 'Could not fetch issues' });
  }
});

// GET /api/issues/:issueId
// Returns a single issue plus its comments, for the details modal.
app.get('/api/issues/:issueId', async (req, res) => {
  const issueId = Number(req.params.issueId);

  try {
    const issue = await prisma.issue.findUnique({
      where: { id: issueId },
      include: {
        assignee: { select: { name: true } },
        reporter: { select: { name: true } },
        comments: {
          include: {
            user: { select: { name: true } }
          },
          orderBy: { created_at: 'asc' }
        }
      }
    });

    if (!issue) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    let customFieldsParsed = {};
    if (issue.custom_fields) {
      try {
        customFieldsParsed = JSON.parse(issue.custom_fields);
      } catch (e) {
        customFieldsParsed = {};
      }
    }

    const formattedIssue = {
      id: issue.id,
      project_id: issue.project_id,
      title: issue.title,
      description: issue.description,
      status: issue.status,
      priority: issue.priority,
      board_order: issue.board_order,
      assignee_id: issue.assignee_id,
      reporter_id: issue.reporter_id,
      custom_fields: customFieldsParsed,
      created_at: issue.created_at,
      assignee_name: issue.assignee ? issue.assignee.name : null,
      reporter_name: issue.reporter ? issue.reporter.name : null,
      comments: issue.comments.map(c => ({
        id: c.id,
        issue_id: c.issue_id,
        user_id: c.user_id,
        message: c.message,
        created_at: c.created_at,
        user_name: c.user ? c.user.name : null
      }))
    };

    res.json(formattedIssue);
  } catch (err) {
    console.error('GET /api/issues/:issueId failed:', err);
    res.status(500).json({ error: 'Could not fetch issue' });
  }
});

// POST /api/projects/:projectId/issues
// Creates a new issue. New cards are dropped at the bottom of the "todo"
// column by default.
app.post('/api/projects/:projectId/issues', async (req, res) => {
  const projectId = Number(req.params.projectId);
  const { title, description, priority, reporter_id, assignee_id, custom_fields } = req.body;

  if (!title || !reporter_id) {
    return res.status(400).json({ error: 'title and reporter_id are required' });
  }
  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of ${VALID_PRIORITIES.join(', ')}` });
  }

  try {
    // Find the current bottom of the "todo" column so the new card goes last.
    const orderResult = await prisma.issue.aggregate({
      where: {
        project_id: projectId,
        status: 'todo'
      },
      _max: {
        board_order: true
      }
    });

    const maxOrder = orderResult._max.board_order;
    const nextOrder = maxOrder !== null && maxOrder !== undefined ? maxOrder + 1 : 0;

    const issue = await prisma.issue.create({
      data: {
        project_id: projectId,
        title,
        description: description || '',
        status: 'todo',
        priority: priority || 'medium',
        board_order: nextOrder,
        reporter_id: Number(reporter_id),
        assignee_id: assignee_id ? Number(assignee_id) : null,
        custom_fields: custom_fields ? JSON.stringify(custom_fields) : '{}'
      }
    });

    let customFieldsParsed = {};
    try {
      customFieldsParsed = JSON.parse(issue.custom_fields || '{}');
    } catch (e) {
      customFieldsParsed = {};
    }

    res.status(201).json({
      ...issue,
      custom_fields: customFieldsParsed
    });
  } catch (err) {
    console.error('POST /api/projects/:projectId/issues failed:', err);
    // Include the real Prisma/DB error message so it's visible in the UI
    // during local development instead of only in the server logs.
    res.status(500).json({ error: `Could not create issue: ${err.message}` });
  }
});

// PUT /api/issues/:issueId
// Updates an issue. Used for the drag-and-drop board (status + board_order)
// and for the details modal (status, assignee_id, title, description, etc).
app.put('/api/issues/:issueId', async (req, res) => {
  const issueId = Number(req.params.issueId);
  const { title, description, status, priority, board_order, assignee_id } = req.body;

  if (status && !VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${VALID_STATUSES.join(', ')}` });
  }
  if (priority && !VALID_PRIORITIES.includes(priority)) {
    return res.status(400).json({ error: `priority must be one of ${VALID_PRIORITIES.join(', ')}` });
  }

  try {
    const existing = await prisma.issue.findUnique({
      where: { id: issueId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    const updated = await prisma.issue.update({
      where: { id: issueId },
      data: {
        title: title !== undefined ? title : existing.title,
        description: description !== undefined ? description : existing.description,
        status: status !== undefined ? status : existing.status,
        priority: priority !== undefined ? priority : existing.priority,
        board_order: board_order !== undefined ? board_order : existing.board_order,
        assignee_id: assignee_id !== undefined ? (assignee_id ? Number(assignee_id) : null) : existing.assignee_id
      }
    });

    let customFieldsParsed = {};
    try {
      customFieldsParsed = JSON.parse(updated.custom_fields || '{}');
    } catch (e) {
      customFieldsParsed = {};
    }

    res.json({
      ...updated,
      custom_fields: customFieldsParsed
    });
  } catch (err) {
    console.error('PUT /api/issues/:issueId failed:', err);
    res.status(500).json({ error: 'Could not update issue' });
  }
});

// ============================================================================
// COMMENTS
// ============================================================================

// POST /api/issues/:issueId/comments
// Adds a comment to an issue.
app.post('/api/issues/:issueId/comments', async (req, res) => {
  const issueId = Number(req.params.issueId);
  const { user_id, message } = req.body;

  if (!user_id || !message) {
    return res.status(400).json({ error: 'user_id and message are required' });
  }

  try {
    const comment = await prisma.comment.create({
      data: {
        issue_id: issueId,
        user_id: Number(user_id),
        message: message
      },
      include: {
        user: { select: { name: true } }
      }
    });

    res.status(201).json({
      id: comment.id,
      issue_id: comment.issue_id,
      user_id: comment.user_id,
      message: comment.message,
      created_at: comment.created_at,
      user_name: comment.user ? comment.user.name : null
    });
  } catch (err) {
    console.error('POST /api/issues/:issueId/comments failed:', err);
    res.status(500).json({ error: 'Could not add comment' });
  }
});

// ============================================================================
// Start server
// ============================================================================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`ApexTracker API listening on http://localhost:${PORT}`);
});

module.exports = app;
