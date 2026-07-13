// ============================================================================
// ApexTracker - Express Backend (Prisma & SQLite Migration)
//
// Refactored to use Prisma ORM and SQLite database file instead of PostgreSQL.
// All API endpoints, JSON request/response formats, and field properties
// remain 100% compatible with the Next.js frontend.
// ============================================================================

const express = require('express');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json());

// Allowed values, kept in sync with the schema constraints.
const VALID_STATUSES = ['todo', 'in_progress', 'review', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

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
    res.status(500).json({ error: 'Could not create issue' });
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
