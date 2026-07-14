import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { create } from 'zustand';
import { getIssues, getIssue, createIssue, updateIssue, addComment, getUsers } from '../../api';
import { BOARD_COLUMNS } from '../../types';
import { useAuthStore } from '../../store/authStore';

// ----------------------------------------------------------------------------
// Zustand store: holds the current list of issues and which one is selected.
// ----------------------------------------------------------------------------
const useBoardStore = create((set, get) => ({
  issues: [],
  selectedIssueId: null,

  setIssues: (issues) => set({ issues }),

  // Update one issue in place (used for optimistic drag-and-drop updates).
  patchIssue: (issueId, changes) =>
    set({
      issues: get().issues.map((issue) =>
        issue.id === issueId ? { ...issue, ...changes } : issue
      ),
    }),

  openIssue: (issueId) => set({ selectedIssueId: issueId }),
  closeIssue: () => set({ selectedIssueId: null }),
}));

const POLL_INTERVAL_MS = 10000;

export default function KanbanBoard() {
  const router = useRouter();
  const { projectId } = router.query;

  const issues = useBoardStore((state) => state.issues);
  const setIssues = useBoardStore((state) => state.setIssues);
  const patchIssue = useBoardStore((state) => state.patchIssue);
  const openIssue = useBoardStore((state) => state.openIssue);
  const selectedIssueId = useBoardStore((state) => state.selectedIssueId);
  const closeIssue = useBoardStore((state) => state.closeIssue);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const currentUser = useAuthStore((state) => state.currentUser);

  // Fetch the assignable user list once (assignee dropdowns).
  useEffect(() => {
    getUsers().then(setUsers).catch((err) => console.error('Failed to load users:', err));
  }, []);

  // --- Fetch issues on load, then poll every 10s to stay in sync with
  // changes made by other users (simple alternative to a websocket).
  useEffect(() => {
    if (!projectId) return;

    let cancelled = false;

    async function loadIssues() {
      try {
        const data = await getIssues(projectId);
        if (!cancelled) setIssues(data);
      } catch (err) {
        console.error('Failed to load issues:', err);
      }
    }

    loadIssues();
    const intervalId = setInterval(loadIssues, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [projectId, setIssues]);

  // Called when a card is dropped on a column. Updates the UI immediately
  // (optimistic update), then persists the change to the backend.
  async function handleDropOnColumn(issueId, newStatus) {
    const columnIssues = issues.filter((issue) => issue.status === newStatus);
    const newOrder = columnIssues.length; // drop at the bottom of the column

    patchIssue(issueId, { status: newStatus, board_order: newOrder });

    try {
      await updateIssue(issueId, { status: newStatus, board_order: newOrder });
    } catch (err) {
      console.error('Failed to update issue, refetching to recover:', err);
      const fresh = await getIssues(projectId);
      setIssues(fresh);
    }
  }

  // Called on successful submit of the "New Issue" form. The create
  // response doesn't include joined assignee/reporter names, so we just
  // refetch the whole list to keep the card data consistent.
  async function handleIssueCreated() {
    setIsCreateModalOpen(false);
    const fresh = await getIssues(projectId);
    setIssues(fresh);
  }

  return (
    <div className="p-6 bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="flex items-center gap-4 mb-4">
        <Link href="/" className="text-sm font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1">
          &larr; Back to Projects
        </Link>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-extrabold text-gray-900">Kanban Board</h1>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors shadow-sm flex items-center gap-1.5"
        >
          <span className="text-lg leading-none">+</span> New Issue
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {BOARD_COLUMNS.map((column) => (
          <BoardColumn
            key={column.key}
            column={column}
            issues={issues
              .filter((issue) => issue.status === column.key)
              .sort((a, b) => a.board_order - b.board_order)}
            onDropIssue={handleDropOnColumn}
            onCardClick={openIssue}
          />
        ))}
      </div>

      {selectedIssueId && (
        <IssueModal issueId={selectedIssueId} onClose={closeIssue} projectId={projectId} users={users} />
      )}

      {isCreateModalOpen && (
        <CreateIssueModal
          projectId={projectId}
          currentUser={currentUser}
          users={users}
          onClose={() => setIsCreateModalOpen(false)}
          onCreated={handleIssueCreated}
        />
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// One column, e.g. "In Progress". Accepts drops and renders its cards.
// ----------------------------------------------------------------------------
function BoardColumn({ column, issues, onDropIssue, onCardClick }) {
  const [isDragOver, setIsDragOver] = useState(false);

  function handleDragOver(event) {
    event.preventDefault(); // required to allow dropping
    setIsDragOver(true);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragOver(false);
    const issueId = Number(event.dataTransfer.getData('text/plain'));
    onDropIssue(issueId, column.key);
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={`bg-gray-50 rounded-xl p-4 border border-gray-200 min-h-[500px] flex flex-col transition-all ${
        isDragOver ? 'ring-2 ring-blue-500 border-transparent bg-blue-50/30' : ''
      }`}
    >
      <h2 className="font-bold text-gray-700 text-sm tracking-wider uppercase mb-4 flex items-center justify-between">
        <span>{column.label}</span>
        <span className="bg-gray-200 text-gray-600 text-xs px-2 py-0.5 rounded-full font-semibold">
          {issues.length}
        </span>
      </h2>

      <div className="flex flex-col gap-3 flex-1">
        {issues.map((issue) => (
          <IssueCard key={issue.id} issue={issue} onClick={() => onCardClick(issue.id)} />
        ))}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// A single draggable card.
// ----------------------------------------------------------------------------
const PRIORITY_COLORS = {
  low: 'bg-green-50 text-green-700 border-green-150',
  medium: 'bg-yellow-50 text-yellow-750 border-yellow-150',
  high: 'bg-red-50 text-red-700 border-red-150',
};

function IssueCard({ issue, onClick }) {
  function handleDragStart(event) {
    // Standard HTML5 drag-and-drop: stash the issue id, the drop target reads it.
    event.dataTransfer.setData('text/plain', String(issue.id));
  }

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={onClick}
      className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all select-none"
    >
      <p className="text-sm font-semibold text-gray-800 mb-3">{issue.title}</p>
      <div className="flex items-center justify-between text-xs mt-2">
        <span className={`px-2 py-0.5 rounded-full font-medium border uppercase tracking-wider text-[10px] ${PRIORITY_COLORS[issue.priority]}`}>
          {issue.priority}
        </span>
        <span className="text-gray-500 font-medium">{issue.assignee_name || 'Unassigned'}</span>
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// "New Issue" form. Always creates the card in the "To Do" column — drag it
// elsewhere afterwards if needed. Reporter is whoever is currently logged in.
// ----------------------------------------------------------------------------
function CreateIssueModal({ projectId, currentUser, users, onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [assigneeId, setAssigneeId] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!title.trim()) {
      setError('Title is required.');
      return;
    }
    if (!currentUser) {
      setError('You must be logged in to create an issue.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await createIssue(projectId, {
        title: title.trim(),
        description: description.trim(),
        priority,
        reporter_id: currentUser.id,
        assignee_id: assigneeId === '' ? null : Number(assigneeId),
      });
      onCreated();
    } catch (err) {
      console.error('Failed to create issue:', err);
      // Surface the real reason (e.g. a validation message from the API,
      // or "Failed to fetch" if the backend isn't reachable) instead of a
      // generic message that hides what actually went wrong.
      setError(err.message || 'Could not create the issue. Please try again.');
      setIsSubmitting(false);
    }
  }

  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">New Issue</h2>
      <p className="text-gray-400 text-xs mb-6">Cards are created in the To Do column.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
          Title
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Fix login redirect bug"
            className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-800 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            autoFocus
          />
        </label>

        <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional details..."
            rows={3}
            className="border border-gray-200 rounded-lg p-2.5 text-sm font-medium text-gray-700 normal-case focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
            Priority
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className="border border-gray-200 rounded-lg p-2 text-sm font-semibold text-gray-700 bg-white shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider gap-1">
            Assignee
            <select
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
              className="border border-gray-200 rounded-lg p-2 text-sm font-semibold text-gray-700 bg-white shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Unassigned</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{error}</p>
        )}

        <div className="flex justify-end gap-2 mt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-gray-500 hover:text-gray-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors shadow-sm"
          >
            {isSubmitting ? 'Creating...' : 'Create Issue'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

// ----------------------------------------------------------------------------
// Details modal: shows description, lets you change status/assignee, and
// lists/add comments.
// ----------------------------------------------------------------------------
function IssueModal({ issueId, onClose, projectId, users }) {
  const [issue, setIssue] = useState(null);
  const [newComment, setNewComment] = useState('');
  const patchIssue = useBoardStore((state) => state.patchIssue);
  const currentUser = useAuthStore((state) => state.currentUser);

  // Load the full issue (with comments) when the modal opens.
  useEffect(() => {
    let cancelled = false;

    getIssue(issueId).then((data) => {
      if (!cancelled) setIssue(data);
    });

    return () => {
      cancelled = true;
    };
  }, [issueId]);

  if (!issue) {
    return <ModalShell onClose={onClose}><div className="py-8 text-center text-gray-500 font-medium">Loading...</div></ModalShell>;
  }

  async function handleStatusChange(event) {
    const status = event.target.value;
    const updated = await updateIssue(issueId, { status });
    setIssue({ ...issue, ...updated });
    patchIssue(issueId, { status }); // keep the board in sync
  }

  // Only the person who reported the issue can reassign it.
  const isReporter = Boolean(currentUser) && currentUser.id === issue.reporter_id;

  async function handleAssigneeChange(event) {
    if (!isReporter) return; // defensive — the select is disabled for non-reporters anyway

    const value = event.target.value;
    const assignee_id = value === '' ? null : Number(value);
    // The PUT response doesn't come back with the joined assignee name, so
    // look it up locally to keep the modal and board card in sync right away.
    const assignee_name = users.find((user) => user.id === assignee_id)?.name ?? null;

    const updated = await updateIssue(issueId, { assignee_id });
    setIssue({ ...issue, ...updated, assignee_name });
    patchIssue(issueId, { assignee_id, assignee_name });
  }

  async function handleAddComment(event) {
    event.preventDefault();
    if (!newComment.trim() || !currentUser) return;

    // Comments are posted as whoever is actually logged in (see
    // store/authStore.js), not a hardcoded/fallback user id.
    const comment = await addComment(issueId, currentUser.id, newComment);

    setIssue({ ...issue, comments: [...issue.comments, comment] });
    setNewComment('');
  }

  return (
    <ModalShell onClose={onClose}>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">{issue.title}</h2>
      <p className="text-gray-400 text-xs mb-4">
        Reported by <span className="font-semibold text-gray-600">{issue.reporter_name}</span> • Created {new Date(issue.created_at).toLocaleDateString()}
      </p>

      <div className="bg-gray-50 border border-gray-150 rounded-lg p-4 mb-6">
        <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Description</h4>
        <p className="text-gray-700 text-sm whitespace-pre-wrap leading-relaxed">{issue.description || 'No description provided.'}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider">
          Status
          <select value={issue.status} onChange={handleStatusChange} className="border border-gray-200 rounded-lg p-2 mt-1 text-sm font-semibold text-gray-700 bg-white shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
            {BOARD_COLUMNS.map((column) => (
              <option key={column.key} value={column.key}>
                {column.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col text-xs font-bold text-gray-400 uppercase tracking-wider">
          Assignee
          <select
            value={issue.assignee_id ?? ''}
            onChange={handleAssigneeChange}
            disabled={!isReporter}
            className={`border rounded-lg p-2 mt-1 text-sm font-semibold focus:border-blue-500 focus:ring-1 focus:ring-blue-500 ${
              isReporter
                ? 'border-gray-200 text-gray-700 bg-white shadow-sm'
                : 'border-gray-150 text-gray-400 bg-gray-50 cursor-not-allowed'
            }`}
          >
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          {!isReporter && (
            <span className="text-[10px] normal-case font-medium text-gray-400 mt-1">
              Only the reporter can reassign this issue
            </span>
          )}
        </label>
      </div>

      <div className="border-t border-gray-200 pt-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Comments</h3>
        <div className="flex flex-col gap-3 mb-4 max-h-48 overflow-y-auto pr-1">
          {issue.comments.length === 0 && <p className="text-sm text-gray-400 italic">No comments yet.</p>}
          {issue.comments.map((comment) => (
            <div key={comment.id} className="text-sm bg-gray-50 border border-gray-150 rounded-lg p-3">
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-gray-800 text-xs">{comment.user_name}</span>
                <span className="text-[10px] text-gray-400">{new Date(comment.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
              </div>
              <p className="text-gray-600 text-sm leading-snug">{comment.message}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddComment} className="flex gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(event) => setNewComment(event.target.value)}
            placeholder="Write a comment..."
            className="border border-gray-200 rounded-lg p-2.5 flex-1 text-sm bg-white shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2 rounded-lg text-sm transition-colors shadow-sm">
            Post
          </button>
        </form>
      </div>
    </ModalShell>
  );
}

function ModalShell({ children, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl border border-gray-200 shadow-2xl p-6 w-full max-w-lg flex flex-col relative"
        onClick={(event) => event.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 font-bold text-lg p-1">
          &times;
        </button>
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
