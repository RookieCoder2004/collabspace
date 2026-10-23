'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useWorkspaces, useCreateWorkspace, useWorkspace, useInviteMember, useRemoveMember } from '@/hooks/useWorkspace';
import { useBoards, useBoard, useCreateBoard, useUpdateBoard, useDeleteBoard, useCreateList, useUpdateList, useDeleteList, useCreateCard, useUpdateCard, useArchiveCard, useMoveCard, useCardComments, useCreateCardComment } from '@/hooks/useBoard';
import { useNotes, useCreateNote } from '@/hooks/useNote';
import type { Board, BoardWithLists, Card, Workspace } from '@collabspace/types';
import type { CardComment } from '@/hooks/useBoard';

const columnColors = ['#f27883', '#5969bd', '#e5a52f', '#62b98a', '#9272c7', '#45a9ad'];
type BoardCard = Card & { commentCount?: number };

function Glyph({ name, className = 'h-[18px] w-[18px]' }: { name: string; className?: string }) {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'layers': return <svg {...common}><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/></svg>;
    case 'home': return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1V10Z"/></svg>;
    case 'clock': return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>;
    case 'calendar': return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></svg>;
    case 'chart': return <svg {...common}><path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/></svg>;
    case 'chat': return <svg {...common}><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.5 8.5 0 0 1-4-.9L4 20l1.4-3.2A7 7 0 0 1 4 12c0-4.2 3.6-7.5 8-7.5s8 2.8 8 7Z"/><path d="M8 11h8M8 14h5"/></svg>;
    case 'help': return <svg {...common}><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.5 1.8c-1.2 1.1-2 1.4-2 3M12 17h.01"/></svg>;
    case 'search': return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>;
    case 'settings': return <svg {...common}><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.2 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.2a7 7 0 0 1 0 1.8Z" transform="translate(-1 -1) scale(1.08)"/></svg>;
    case 'bell': return <svg {...common}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>;
    case 'eye': return <svg {...common}><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg>;
    case 'comment': return <svg {...common}><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.5 8.5 0 0 1-4-.9L4 20l1.4-3.2A7 7 0 0 1 4 12c0-4.2 3.6-7.5 8-7.5s8 2.8 8 7Z"/></svg>;
    case 'list': return <svg {...common}><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></svg>;
    case 'board': return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>;
    case 'more': return <svg {...common}><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/></svg>;
    default: return <svg {...common}><path d="M12 5v14M5 12h14"/></svg>;
  }
}

function Avatar({ name, index = 0, large = false }: { name: string; index?: number; large?: boolean }) {
  const palette = ['bg-[#f2c9c6] text-[#76504d]', 'bg-[#c9e4cf] text-[#426e4d]', 'bg-[#f2dfaa] text-[#77632c]', 'bg-[#d5cff2] text-[#584c7f]', 'bg-[#efccdf] text-[#81566f]'];
  const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '?';
  return <span className={`${large ? 'h-8 w-8 text-[10px]' : 'h-[23px] w-[23px] text-[8px]'} ${palette[index % palette.length]} inline-flex shrink-0 items-center justify-center rounded-full border-2 border-white font-semibold shadow-sm`} title={name}>{initials}</span>;
}

function TaskCard({ task, listName, compact, onDragStart, onOpen, onDelete, onComment }: { task: BoardCard; listName: string; compact: boolean; onDragStart: (taskId: string) => void; onOpen: () => void; onDelete: () => void; onComment: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const colorIndex = /done|complete/i.test(listName) ? 3 : /review/i.test(listName) ? 2 : /progress/i.test(listName) ? 1 : 0;
  return <article draggable onDragStart={() => onDragStart(task.id)} onClick={onOpen} className={`group cursor-grab rounded-[5px] border border-[#e7e8eb] bg-white px-[10px] shadow-[0_2px_5px_rgba(30,41,59,0.06)] transition hover:border-[#cbd5e1] hover:shadow-md active:cursor-grabbing ${compact ? 'pb-1 pt-1.5' : 'pb-[9px] pt-[10px]'}`}>
    <div className="flex items-start justify-between gap-2"><span className={`rounded-full px-[9px] py-[4px] text-[9px] font-medium ${['bg-[#fff2d4] text-[#937134]', 'bg-[#e8edfb] text-[#5969a7]', 'bg-[#f8edd7] text-[#937134]', 'bg-[#dcf4ee] text-[#3e9b89]'][colorIndex]}`}>{listName}</span><div className="relative -mr-1 -mt-1"><button aria-label={`More options for ${task.title}`} aria-expanded={menuOpen} className="p-1 text-[#4c5159] hover:text-[#222938]" onClick={(event) => { event.stopPropagation(); setMenuOpen((open) => !open); }}><Glyph name="more" className="h-4 w-4"/></button>{menuOpen && <div className="absolute right-0 top-7 z-20 w-28 rounded-md border border-[#e7e9ee] bg-white p-1 shadow-lg"><button onClick={(event) => { event.stopPropagation(); setMenuOpen(false); onOpen(); }} className="w-full rounded px-2 py-1.5 text-left text-[10px] hover:bg-[#f5f6f8]">Edit task</button><button onClick={(event) => { event.stopPropagation(); setMenuOpen(false); onDelete(); }} className="w-full rounded px-2 py-1.5 text-left text-[10px] text-[#a34444] hover:bg-[#fff2f2]">Archive task</button></div>}</div></div>
    <h3 className="mt-[8px] text-[12px] font-semibold leading-[1.35] text-[#242832]">{task.title}</h3>{!compact && task.description && <p className="mt-[7px] min-h-[36px] text-[9.5px] leading-[1.35] text-[#777d86]">{task.description}</p>}
    {task.dueDate && <p className="mt-2 text-[9px] text-[#8a9098]">Due {new Date(task.dueDate).toLocaleDateString()}</p>}
    <div className={`${compact ? 'mt-1 pt-1' : 'mt-[8px] pt-[7px]'} flex items-center justify-between border-t border-[#f0f0f0]`}><div className="flex -space-x-[5px]">{task.assignees?.slice(0, 4).map((person, index) => <Avatar key={person.id} name={person.name} index={index}/>)}</div><div className="flex items-center gap-[9px] text-[9px] text-[#a1a5a9]"><span className="flex items-center gap-1"><Glyph name="eye" className="h-[13px] w-[13px]"/>1</span><button onClick={(event) => { event.stopPropagation(); onComment(); }} aria-label={`Comments for ${task.title}`} className="flex items-center gap-1 hover:text-[#344b9a]"><Glyph name="comment" className="h-[12px] w-[12px]"/>{task.commentCount ?? 0}</button></div></div>
  </article>;
}

function initialsUser(name?: string | null) { return name?.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U'; }
function errorMessage(error: unknown, fallback: string) {
  const response = (error as { response?: Response })?.response;
  return response ? response.clone().json().then((body) => body?.error ?? fallback).catch(() => fallback) : Promise.resolve(fallback);
}

function Dashboard() {
  const { user, logout } = useAuth();
  const { data: workspaces = [], isLoading: workspacesLoading } = useWorkspaces();
  const createWorkspace = useCreateWorkspace();
  const [workspaceId, setWorkspaceId] = useState('');
  const { data: workspace } = useWorkspace(workspaceId);
  const { data: boards = [], isLoading: boardsLoading } = useBoards(workspaceId);
  const [boardId, setBoardId] = useState('');
  const { data: board } = useBoard(workspaceId, boardId);
  const createBoard = useCreateBoard(workspaceId);
  const updateBoard = useUpdateBoard(workspaceId, boardId);
  const deleteBoard = useDeleteBoard(workspaceId);
  const createList = useCreateList(workspaceId, boardId);
  const updateList = useUpdateList(workspaceId, boardId);
  const deleteList = useDeleteList(workspaceId, boardId);
  const createCard = useCreateCard(workspaceId, boardId);
  const updateCard = useUpdateCard(workspaceId, boardId);
  const archiveCard = useArchiveCard(workspaceId, boardId);
  const moveCard = useMoveCard(workspaceId, boardId);
  const inviteMember = useInviteMember(workspaceId);
  const removeMember = useRemoveMember(workspaceId);
  const { data: notes = [] } = useNotes(workspaceId);
  const createNote = useCreateNote(workspaceId);
  const [activeTab, setActiveTab] = useState('Tasks');
  const [view, setView] = useState('Board');
  const [activeNav, setActiveNav] = useState('Projects');
  const [search, setSearch] = useState('');
  const [compactMode, setCompactMode] = useState(false);
  const [workspaceFormOpen, setWorkspaceFormOpen] = useState(false);
  const [workspaceName, setWorkspaceName] = useState('');
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectMenu, setProjectMenu] = useState<string | null>(null);
  const [renameProject, setRenameProject] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [columnMenu, setColumnMenu] = useState<string | null>(null);
  const [addTaskListId, setAddTaskListId] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [memberDialog, setMemberDialog] = useState<{ id: string; name: string; email: string; role: string } | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [questionDraft, setQuestionDraft] = useState('');
  const [editingTask, setEditingTask] = useState<{ task: BoardCard; listId: string } | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [toast, setToast] = useState('');
  const selectedWorkspace = workspaces.find((item) => item.id === workspaceId);
  const visibleBoards = boards;
  const firstName = user?.name?.split(' ')[0] ?? 'there';
  const displayName = user?.name ?? 'Account';
  const lists = board?.lists ?? [];
  const filteredLists = useMemo(() => lists.map((list) => ({ ...list, cards: (list.cards ?? []).filter((card) => `${card.title} ${card.description ?? ''}`.toLowerCase().includes(search.toLowerCase())) })), [lists, search]);
  const editingListId = editingTask?.listId ?? '';
  const { data: comments = [] } = useCardComments(workspaceId, editingTask?.task.id ?? '');
  const createComment = useCreateCardComment(workspaceId, boardId, editingTask?.task.id ?? '');

  useEffect(() => {
    if (!workspaces.length) { setWorkspaceId(''); return; }
    if (!workspaces.some((item) => item.id === workspaceId)) setWorkspaceId(workspaces[0].id);
  }, [workspaces, workspaceId]);
  useEffect(() => {
    if (!visibleBoards.length) { setBoardId(''); return; }
    if (!visibleBoards.some((item) => item.id === boardId)) setBoardId(visibleBoards[0].id);
  }, [visibleBoards, boardId]);

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600); };
  const handleWorkspaceCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!workspaceName.trim()) return;
    try {
      const created = await createWorkspace.mutateAsync({ name: workspaceName.trim() });
      setWorkspaceId(created.id);
      setWorkspaceName('');
      setWorkspaceFormOpen(false);
      setBoardId('');
    } catch (error) { notify(await errorMessage(error, 'Could not create workspace')); }
  };

  const handleProjectCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!projectName.trim() || !workspaceId) return;
    try {
      const created = await createBoard.mutateAsync({ name: projectName.trim() });
      setBoardId(created.id);
      for (const name of ['To Do', 'In Progress', 'Need Review', 'Done']) await createList.mutateAsync({ name, targetBoardId: created.id });
      setProjectName('');
      setProjectFormOpen(false);
      setActiveTab('Tasks');
      notify('Shared project created');
    } catch (error) { notify(await errorMessage(error, 'Could not create project')); }
  };

  const handleProjectRename = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!renameValue.trim()) return;
    try { await updateBoard.mutateAsync({ name: renameValue.trim() }); setRenameProject(false); notify('Project renamed for your team'); }
    catch (error) { notify(await errorMessage(error, 'Could not rename project')); }
  };

  const handleProjectDelete = async (target: Board) => {
    if (!window.confirm(`Delete “${target.name}” and its tasks for everyone in this workspace?`)) return;
    try { await deleteBoard.mutateAsync(target.id); setBoardId(''); setProjectMenu(null); notify('Project deleted'); }
    catch (error) { notify(await errorMessage(error, 'Could not delete project')); }
  };

  const handleTaskCreate = async (event: React.FormEvent, listId: string) => {
    event.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      await createCard.mutateAsync({ listId, title: newTaskTitle.trim() });
      setNewTaskTitle(''); setAddTaskListId(null); notify('Task added to the shared board');
    } catch (error) { notify(await errorMessage(error, 'Could not add task')); }
  };

  const openTask = (task: Card, listId: string) => {
    const sharedTask = task as BoardCard;
    setEditingTask({ task: sharedTask, listId });
    setTaskTitle(sharedTask.title);
    setTaskDescription(sharedTask.description ?? '');
    setTaskDueDate(sharedTask.dueDate ? new Date(sharedTask.dueDate).toISOString().slice(0, 10) : '');
    setAssigneeIds(sharedTask.assignees?.map((person) => person.id) ?? []);
    setCommentDraft('');
  };

  const saveTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingTask || !taskTitle.trim()) return;
    try {
      await updateCard.mutateAsync({ cardId: editingTask.task.id, title: taskTitle.trim(), description: taskDescription.trim(), dueDate: taskDueDate ? new Date(`${taskDueDate}T12:00:00`).toISOString() : null, assigneeIds });
      setEditingTask(null); notify('Task updated for your team');
    } catch (error) { notify(await errorMessage(error, 'Could not update task')); }
  };

  const handleArchiveTask = async (taskId: string) => {
    if (!window.confirm('Archive this task for everyone on the board?')) return;
    try { await archiveCard.mutateAsync(taskId); setEditingTask(null); notify('Task archived'); }
    catch (error) { notify(await errorMessage(error, 'Could not archive task')); }
  };

  const handleTaskDrop = async (destinationListId: string) => {
    if (!draggedTaskId) return;
    const sourceList = lists.find((list) => list.cards?.some((card) => card.id === draggedTaskId));
    if (!sourceList || sourceList.id === destinationListId) { setDraggedTaskId(null); return; }
    try {
      await moveCard.mutateAsync({ cardId: draggedTaskId, listId: destinationListId, position: board?.lists.find((list) => list.id === destinationListId)?.cards?.length ?? 0 });
      notify('Task moved for the whole team');
    } catch (error) { notify(await errorMessage(error, 'Could not move task')); }
    finally { setDraggedTaskId(null); }
  };

  const handleClearList = async (list: BoardWithLists['lists'][number]) => {
    if (!list.cards?.length) { notify('This column is already empty'); return; }
    if (!window.confirm(`Archive all ${list.cards.length} tasks in “${list.name}” for everyone?`)) return;
    try { for (const card of list.cards) await archiveCard.mutateAsync(card.id); setColumnMenu(null); notify('Column tasks archived'); }
    catch (error) { notify(await errorMessage(error, 'Could not clear column')); }
  };

  const handleInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      await inviteMember.mutateAsync({ email: inviteEmail.trim().toLowerCase(), role: 'MEMBER' });
      setInviteEmail(''); setInviteOpen(false); setUnread(true); notify('Workspace member added');
    } catch (error) { notify(await errorMessage(error, 'Could not add this user. They may need to register first.')); }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm('Remove this person from the workspace? They will lose access to its projects and notes.')) return;
    try { await removeMember.mutateAsync(memberId); setMemberDialog(null); notify('Workspace access removed'); }
    catch (error) { notify(await errorMessage(error, 'Could not remove this member')); }
  };

  const handleAddNote = async (event: React.FormEvent, kind: 'note' | 'question') => {
    event.preventDefault();
    const content = kind === 'note' ? noteDraft.trim() : questionDraft.trim();
    if (!content || !workspaceId) return;
    try {
      await createNote.mutateAsync({ title: kind === 'note' ? 'Shared note' : 'Question', content });
      if (kind === 'note') setNoteDraft(''); else setQuestionDraft('');
      notify(kind === 'note' ? 'Note shared with workspace' : 'Question shared with workspace');
    } catch (error) { notify(await errorMessage(error, 'Could not save this item')); }
  };

  const handleMainNav = (label: string) => {
    setActiveNav(label);
    const destinations: Record<string, { tab: string; view?: string }> = {
      Workspace: { tab: 'Overview' }, Projects: { tab: 'Tasks', view: 'Board' }, Activity: { tab: 'Questions' },
      Calendar: { tab: 'Tasks', view: 'Schedule' }, Reports: { tab: 'Overview' }, Messages: { tab: 'Notes' }, Help: { tab: 'Overview' },
    };
    const destination = destinations[label]; setActiveTab(destination.tab); if (destination.view) setView(destination.view);
    if (label === 'Help') notify('Use the workspace selector to switch teams and Add Member to collaborate.');
  };

  const workspaceAdmin = workspace?.members.find((member) => member.userId === user?.id)?.role === 'ADMIN';
  const doneCount = lists.filter((list) => /done|complete/i.test(list.name)).reduce((sum, list) => sum + (list.cards?.length ?? 0), 0);
  const totalCards = lists.reduce((sum, list) => sum + (list.cards?.length ?? 0), 0);
  const projectProgress = totalCards ? Math.round(doneCount / totalCards * 100) : 0;
  const sharedNotes = notes.filter((note) => note.title !== 'Question');
  const sharedQuestions = notes.filter((note) => note.title === 'Question');

  if (workspacesLoading) return <div className="grid h-screen place-items-center bg-[#eff2ff]"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#d7dcef] border-t-[#293d80]"/></div>;

  return <div className="h-screen overflow-hidden bg-[#eff2ff] p-3 sm:p-5 lg:p-7">
    <div className="mx-auto flex h-full max-w-[1600px] overflow-hidden rounded-[17px] border border-[#e9ebf2] bg-white shadow-[0_12px_25px_rgba(43,55,88,0.10)]">
      <aside className="flex w-[52px] shrink-0 flex-col items-center border-r border-[#eef0f2] bg-white py-[18px] sm:w-[57px]">
        <button onClick={() => handleMainNav('Projects')} className="mb-[27px] flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[#182d72] text-[19px] font-bold text-white shadow-sm" aria-label="CollabSpace home">◒</button>
        <nav className="flex flex-col items-center gap-[17px] text-[#505766]" aria-label="Main navigation">{[['layers', 'Workspace'], ['home', 'Projects'], ['clock', 'Activity'], ['calendar', 'Calendar'], ['chart', 'Reports'], ['chat', 'Messages'], ['help', 'Help']].map(([icon, label]) => <button key={icon} onClick={() => handleMainNav(label)} aria-label={label} aria-current={activeNav === label ? 'page' : undefined} className={`relative flex h-[31px] w-[34px] items-center justify-center rounded-[8px] transition ${activeNav === label ? 'text-[#263d84] after:absolute after:-left-[15px] after:h-7 after:w-[3px] after:rounded-r after:bg-[#344b9a]' : 'hover:bg-[#f2f4f8]'}`}><Glyph name={icon}/></button>)}</nav>
        <button onClick={logout} title="Sign out" className="mt-auto flex h-[31px] w-[34px] items-center justify-center rounded-lg text-[#505766] hover:bg-[#f2f4f8]"><svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 3v18"/></svg></button>
      </aside>

      <aside className="flex w-[155px] shrink-0 flex-col border-r border-[#eceef1] bg-white px-[10px] py-[15px] sm:w-[170px] lg:w-[188px]">
        <div className="mb-3 px-1"><p className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-[#89909a]">Workspace</p><select value={workspaceId} onChange={(event) => { setWorkspaceId(event.target.value); setBoardId(''); }} className="w-full truncate rounded border border-[#e8e9ec] bg-white px-2 py-1.5 text-[10px] font-medium text-[#39404b] outline-none focus:border-[#344b9a]">{workspaces.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></div>
        <div className="mb-[9px] flex items-center justify-between px-1"><h2 className="text-[13px] font-semibold text-[#242832]">Projects</h2><button onClick={() => setProjectFormOpen((open) => !open)} aria-label="Create project" className="rounded px-1 text-[16px] text-[#788294] hover:bg-[#f2f4f8]">+</button></div>
        {projectFormOpen && <form onSubmit={handleProjectCreate} className="mb-2 flex gap-1"><input autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="Project name" required className="min-w-0 flex-1 rounded border border-[#cfd5e1] px-2 py-1.5 text-[9px] outline-none focus:border-[#344b9a]"/><button disabled={createBoard.isPending} className="rounded bg-[#182d72] px-2 text-[9px] text-white disabled:opacity-50">Add</button></form>}
        <div className="space-y-[5px] overflow-y-auto">{visibleBoards.map((project) => <div key={project.id} className={`relative flex h-[31px] w-full items-center rounded-[5px] border text-[10px] transition ${boardId === project.id ? 'border-[#172d72] bg-[#172d72] text-white shadow-sm' : 'border-[#e8e9ec] bg-white text-[#39404b] hover:border-[#cfd3dc]'}`}><button onClick={() => { setBoardId(project.id); setActiveNav('Projects'); setActiveTab('Tasks'); }} className="flex min-w-0 flex-1 items-center gap-[7px] px-[7px] text-left"><span className={`flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[4px] text-[10px] ${boardId === project.id ? 'bg-white/20 text-white' : 'bg-[#e8edf8] text-[#66758d]'}`}>▧</span><span className="truncate">{project.name}</span></button><button aria-label={`Project options for ${project.name}`} onClick={() => setProjectMenu(projectMenu === project.id ? null : project.id)} className="px-[6px] text-[15px]">⋮</button>{projectMenu === project.id && <div className="absolute right-0 top-[31px] z-20 w-28 rounded-md border border-[#e7e9ee] bg-white p-1 text-[#333a46] shadow-lg"><button onClick={() => { setBoardId(project.id); setRenameProject(true); setRenameValue(project.name); setProjectMenu(null); }} className="w-full rounded px-2 py-1.5 text-left text-[10px] hover:bg-[#f5f6f8]">Rename</button><button onClick={() => handleProjectDelete(project)} className="w-full rounded px-2 py-1.5 text-left text-[10px] text-[#a34444] hover:bg-[#fff2f2]">Delete</button></div>}</div>)}</div>
        {boardsLoading && <p className="py-3 text-center text-[9px] text-[#8a9098]">Loading projects…</p>}
        {!workspaces.length && <p className="py-2 text-[9px] leading-4 text-[#7b818b]">Create a workspace to start sharing projects with your team.</p>}
        {workspaceId && !boardsLoading && !boards.length && <button onClick={() => setProjectFormOpen(true)} className="mt-1 w-full rounded border border-dashed border-[#b8c0d0] px-2 py-2 text-[9px] text-[#344b74] hover:bg-[#f4f6fb]">+ Create your first project</button>}

        <section className="mt-[20px] min-h-0 overflow-hidden"><div className="mb-[8px] flex items-center justify-between px-1"><h2 className="text-[13px] font-semibold text-[#242832]">Team members</h2><span className="text-[9px] text-[#8a9098]">{workspace?.members.length ?? 0}</span></div><div className="max-h-[40vh] space-y-[5px] overflow-y-auto">{workspace?.members.map((member, index) => <button key={member.userId} onClick={() => setMemberDialog({ id: member.userId, name: member.user.name, email: member.user.email, role: member.role })} className="flex h-[42px] w-full items-center gap-[6px] rounded-[6px] border border-[#eceef1] px-[5px] text-left hover:bg-[#fafbfc]"><Avatar name={member.user.name} index={index} large/><span className="min-w-0 flex-1"><span className="block truncate text-[9px] font-medium text-[#3a4049]">{member.user.name}</span><span className="block truncate text-[8px] text-[#77808a]">{member.role.toLowerCase()}</span></span><span className="text-[10px] text-[#777e88]">⌄</span></button>)}</div>{workspace && !workspace.members.length && <p className="text-[9px] text-[#8a9098]">No team members</p>}</section>
        <section className="mt-[12px] rounded-[6px] border border-[#eceef1] p-[9px]"><p className="text-[8px] font-semibold uppercase tracking-wide text-[#737b86]">Workspace role</p><p className="mt-1 text-[12px] font-semibold text-[#303641]">{workspace?.members.find((member) => member.userId === user?.id)?.role ?? '—'}</p><p className="mt-1 text-[8px] text-[#737b86]">{workspace?.members.length ?? 0} collaborators</p></section>
        <div className="mt-auto space-y-2 pt-3">{workspaceFormOpen && <form onSubmit={handleWorkspaceCreate} className="flex gap-1"><input autoFocus value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Workspace name" required className="min-w-0 flex-1 rounded border border-[#cfd5e1] px-2 py-1.5 text-[9px] outline-none"/><button className="rounded bg-[#182d72] px-2 text-[9px] text-white">Create</button></form>}<button onClick={() => setWorkspaceFormOpen((open) => !open)} className="flex h-[30px] w-full items-center justify-center gap-1 rounded-[5px] border border-dashed border-[#71809a] text-[9px] font-medium text-[#344b74] hover:bg-[#f4f6fb]">+ New workspace</button></div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col bg-[#f8f9fb]">
        <header className="z-10 flex h-[54px] shrink-0 items-center justify-between border-b border-[#e9ebef] bg-white px-4 sm:px-5"><label className="flex h-[30px] w-[190px] items-center gap-2 rounded-[5px] bg-[#f3f4f5] px-[9px] text-[#9ba0a7] focus-within:ring-1 focus-within:ring-[#bcc6e5]"><Glyph name="search" className="h-[14px] w-[14px]"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks" className="w-full bg-transparent text-[10px] text-[#404650] outline-none placeholder:text-[#888e96]"/></label><div className="flex items-center gap-[12px] sm:gap-[16px]">
          <div className="relative"><button onClick={() => { setSettingsOpen((open) => !open); setNotificationsOpen(false); }} aria-label="Settings" aria-expanded={settingsOpen} className="text-[#858c96] hover:text-[#344b9a]"><Glyph name="settings" className="h-[17px] w-[17px]"/></button>{settingsOpen && <div className="absolute right-0 top-[28px] z-30 w-[190px] rounded-md border border-[#e8eaee] bg-white p-3 text-[10px] shadow-lg"><p className="font-semibold text-[#303641]">Board preferences</p><label className="mt-3 flex cursor-pointer items-center justify-between text-[#5d6470]"><span>Compact task cards</span><input type="checkbox" checked={compactMode} onChange={(event) => setCompactMode(event.target.checked)} className="accent-[#293d80]"/></label></div>}</div>
          <div className="relative"><button onClick={() => { setNotificationsOpen((open) => !open); setSettingsOpen(false); setUnread(false); }} aria-label="Notifications" aria-expanded={notificationsOpen} className="relative text-[#656c76]"><Glyph name="bell" className="h-[17px] w-[17px]"/>{unread && <i className="absolute -right-[2px] -top-[2px] h-[6px] w-[6px] rounded-full bg-[#f16d67] ring-2 ring-white"/>}</button>{notificationsOpen && <div className="absolute right-0 top-[28px] z-30 w-[230px] rounded-md border border-[#e8eaee] bg-white p-3 text-[10px] shadow-lg"><p className="font-semibold text-[#303641]">Workspace activity</p><p className="mt-2 text-[#5d6470]">Changes to projects and team members sync in real time.</p><p className="mt-2 text-[9px] text-[#9298a0]">{workspace?.name ?? 'Select a workspace'} · {workspace?.members.length ?? 0} members</p></div>}</div>
          <div className="relative"><button onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} className="flex items-center gap-[7px] text-[10px] font-semibold text-[#282d35]"><Avatar name={displayName} large/><span className="hidden sm:inline">{displayName}</span></button>{profileOpen && <div className="absolute right-0 top-[38px] z-30 w-[180px] rounded-md border border-[#e8eaee] bg-white p-2 shadow-lg"><p className="truncate px-2 py-1 text-[10px] text-[#777e88]">{user?.email}</p><button onClick={logout} className="mt-1 w-full rounded px-2 py-2 text-left text-[10px] font-medium text-[#a34444] hover:bg-[#fff2f2]">Sign out</button></div>}</div>
        </div></header>

        <div className="flex min-h-[68px] shrink-0 items-center justify-between border-b border-[#eceef1] bg-white px-4 py-2 sm:px-5"><div className="flex min-w-0 items-center gap-[10px]"><span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[7px] border border-[#e8eaf0] bg-[#fafbfc] text-[15px] text-[#55b8ca]">ℙ</span><div className="min-w-0">{renameProject && board ? <form onSubmit={handleProjectRename} className="flex items-center gap-2"><input autoFocus value={renameValue} onChange={(event) => setRenameValue(event.target.value)} className="w-full max-w-[240px] rounded border border-[#dce1eb] px-2 py-1 text-[13px] font-semibold text-[#262a33] outline-none"/><button className="rounded bg-[#182d72] px-2 py-1 text-[9px] text-white">Save</button><button type="button" onClick={() => setRenameProject(false)} className="text-[9px] text-[#858b93]">Cancel</button></form> : <h1 className="truncate text-[14px] font-semibold text-[#262a33]">{board?.name ?? (workspace ? 'Choose or create a project' : 'Create your workspace')}</h1>}<div className="mt-[7px] flex items-center gap-[14px]"><span className="h-[4px] w-[170px] max-w-[30vw] overflow-hidden rounded-full bg-[#e6e7eb]"><span className="block h-full bg-[#192e75] transition-all" style={{ width: `${projectProgress}%` }}/></span><span className="whitespace-nowrap text-[9px] text-[#858b94]">{projectProgress}% complete</span></div></div></div><div className="ml-3 flex shrink-0 items-center gap-[12px]">{workspace?.members.slice(0, 4).map((member, index) => <span key={member.userId} className="hidden md:inline-flex -ml-2 first:ml-0"><Avatar name={member.user.name} index={index} large/></span>)}{workspace && <button onClick={() => setInviteOpen((open) => !open)} className="rounded-[4px] bg-[#182d72] px-[12px] py-[9px] text-[9px] font-semibold text-white shadow-sm hover:bg-[#243d90]">+ <span className="hidden sm:inline">Add Member</span></button>}</div></div>
        {inviteOpen && <form onSubmit={handleInvite} className="absolute right-8 top-[132px] z-20 w-[270px] rounded-lg border border-[#e7e9ee] bg-white p-3 text-[11px] shadow-xl"><p className="font-semibold text-[#303641]">Add a workspace member</p><p className="mt-1 text-[9px] text-[#828994]">They must have an account first. Their access includes all workspace projects and notes.</p><div className="mt-2 flex gap-1"><input type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} className="min-w-0 flex-1 rounded border border-[#e0e3e8] px-2 py-1.5 text-[10px] outline-none focus:border-[#9caacc]" placeholder="Registered email"/><button disabled={inviteMember.isPending} className="rounded bg-[#182d72] px-2 text-white disabled:opacity-50">Add</button></div><button type="button" onClick={() => setInviteOpen(false)} className="mt-2 text-[9px] text-[#858b93]">Cancel</button></form>}

        <div className="flex min-h-[42px] shrink-0 items-center justify-between border-b border-[#e8eaee] bg-white px-4 sm:px-5"><div className="flex h-full items-stretch gap-[18px] sm:gap-[25px]">{['Overview', 'Tasks', 'Notes', 'Questions'].map((tab) => <button key={tab} onClick={() => setActiveTab(tab)} className={`relative flex items-center text-[10px] sm:text-[11px] ${activeTab === tab ? 'font-semibold text-[#293d80] after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#293d80]' : 'text-[#606670] hover:text-[#293d80]'}`}>{tab}</button>)}</div><div className="flex items-center gap-[7px]">{[{ name: 'Board', icon: 'board' }, { name: 'Schedule', icon: 'calendar' }, { name: 'List', icon: 'list' }].map((item) => <button key={item.name} onClick={() => setView(item.name)} className={`flex h-[29px] items-center gap-[5px] rounded-[4px] px-[8px] text-[9px] ${view === item.name ? 'bg-[#e8f0fc] font-medium text-[#47648f]' : 'bg-[#f3f4f6] text-[#858b93] hover:bg-[#e9ebef]'}`}><Glyph name={item.icon} className="h-[13px] w-[13px]"/><span className="hidden sm:inline">{item.name}</span></button>)}</div></div>

        {!workspaceId ? <main className="grid flex-1 place-items-center overflow-auto p-6"><section className="w-full max-w-md rounded-xl border border-[#e7e9ee] bg-white p-6 text-center shadow-sm"><div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#e8f0fc] text-[#293d80]"><Glyph name="layers"/></div><h2 className="mt-4 text-base font-semibold text-[#303641]">Start collaborating</h2><p className="mt-2 text-xs leading-5 text-[#777e88]">Create a workspace to share projects, tasks, notes, and team access.</p><button onClick={() => setWorkspaceFormOpen(true)} className="mt-4 rounded bg-[#182d72] px-4 py-2 text-xs font-medium text-white">Create workspace</button>{workspaceFormOpen && <form onSubmit={handleWorkspaceCreate} className="mt-4 flex gap-2"><input autoFocus value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Workspace name" required className="min-w-0 flex-1 rounded border border-[#dce1eb] px-3 py-2 text-xs outline-none"/><button disabled={createWorkspace.isPending} className="rounded bg-[#182d72] px-3 text-xs text-white">Create</button></form>}</section></main> : !boardId ? <main className="grid flex-1 place-items-center overflow-auto p-6"><section className="w-full max-w-md rounded-xl border border-[#e7e9ee] bg-white p-6 text-center shadow-sm"><h2 className="text-base font-semibold text-[#303641]">{boardsLoading ? 'Loading projects…' : 'No projects in this workspace yet'}</h2><p className="mt-2 text-xs leading-5 text-[#777e88]">Create a project board. Tasks and updates will be shared with workspace members.</p><button onClick={() => setProjectFormOpen(true)} className="mt-4 rounded bg-[#182d72] px-4 py-2 text-xs font-medium text-white">Create project</button>{projectFormOpen && <form onSubmit={handleProjectCreate} className="mt-4 flex gap-2"><input autoFocus value={projectName} onChange={(event) => setProjectName(event.target.value)} placeholder="Project name" required className="min-w-0 flex-1 rounded border border-[#dce1eb] px-3 py-2 text-xs outline-none"/><button disabled={createBoard.isPending} className="rounded bg-[#182d72] px-3 text-xs text-white">Create</button></form>}</section></main> : activeTab === 'Tasks' ? <main className="min-h-0 flex-1 overflow-auto px-[10px] pb-3 pt-[12px] sm:px-[14px]">{!board ? <p className="p-5 text-xs text-[#777e88]">Loading shared board…</p> : view === 'Board' ? <div className="grid min-w-[760px] grid-cols-4 gap-[10px] lg:gap-[12px]">{filteredLists.map((list, index) => <section key={list.id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void handleTaskDrop(list.id); }} className="min-w-0 rounded-md transition-colors [&:has(article[draggable]:active)]:bg-[#f1f4fb]"><div className="relative mb-[9px] flex h-[24px] items-center justify-between px-[1px]"><div className="flex min-w-0 items-center gap-[6px]"><i className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ backgroundColor: columnColors[index % columnColors.length] }}/><h2 className="truncate text-[10px] font-semibold text-[#353a43]">{list.name}</h2><span className="rounded-full bg-white px-[6px] py-[2px] text-[9px] font-medium text-[#626873] shadow-[0_1px_3px_rgba(15,23,42,.08)]">{list.cards?.length ?? 0}</span></div><button onClick={() => setColumnMenu(columnMenu === list.id ? null : list.id)} aria-label={`${list.name} options`} aria-expanded={columnMenu === list.id} className="text-[#454b54]"><Glyph name="more" className="h-[16px] w-[16px]"/></button>{columnMenu === list.id && <div className="absolute right-0 top-6 z-20 w-32 rounded-md border border-[#e7e9ee] bg-white p-1 shadow-lg"><button onClick={() => { setAddTaskListId(list.id); setColumnMenu(null); }} className="w-full rounded px-2 py-1.5 text-left text-[10px] hover:bg-[#f5f6f8]">Add a task</button><button onClick={() => handleClearList(list)} className="w-full rounded px-2 py-1.5 text-left text-[10px] text-[#a34444] hover:bg-[#fff2f2]">Archive all tasks</button><button onClick={async () => { const name = window.prompt('Rename this column', list.name); if (name?.trim()) { try { await updateList.mutateAsync({ listId: list.id, name: name.trim() }); } catch (error) { notify(await errorMessage(error, 'Could not rename column')); } } setColumnMenu(null); }} className="w-full rounded px-2 py-1.5 text-left text-[10px] hover:bg-[#f5f6f8]">Rename column</button><button onClick={async () => { if (window.confirm(`Delete “${list.name}” and all tasks in it?`)) { try { await deleteList.mutateAsync(list.id); notify('Column deleted'); } catch (error) { notify(await errorMessage(error, 'Could not delete column')); } } setColumnMenu(null); }} className="w-full rounded px-2 py-1.5 text-left text-[10px] text-[#a34444] hover:bg-[#fff2f2]">Delete column</button></div>}</div>
          <button onClick={() => { setAddTaskListId(list.id); setNewTaskTitle(''); }} className="mb-[8px] flex h-[29px] w-full items-center justify-center gap-1 rounded-[4px] border border-[#e9eaed] bg-white text-[9px] font-medium text-[#3f4c68] shadow-[0_1px_2px_rgba(15,23,42,.04)] hover:border-[#b8c3db]">+ <span>Add New Task</span></button>
          {addTaskListId === list.id && <form onSubmit={(event) => handleTaskCreate(event, list.id)} className="mb-2 rounded border border-[#dce1eb] bg-white p-2 shadow-sm"><input autoFocus value={newTaskTitle} onChange={(event) => setNewTaskTitle(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setAddTaskListId(null); }} placeholder="Task name" className="w-full text-[10px] outline-none"/><div className="mt-2 flex gap-2"><button disabled={createCard.isPending} className="rounded bg-[#182d72] px-2 py-1 text-[9px] text-white">Add task</button><button type="button" onClick={() => setAddTaskListId(null)} className="text-[9px] text-[#777]">Cancel</button></div></form>}
          <div className="space-y-[8px]">{list.cards?.map((card) => <TaskCard key={card.id} task={card as BoardCard} listName={list.name} compact={compactMode} onDragStart={setDraggedTaskId} onOpen={() => openTask(card, list.id)} onDelete={() => handleArchiveTask(card.id)} onComment={() => openTask(card, list.id)}/>)}</div></section>)}</div> : <div className="mx-auto mt-2 max-w-4xl rounded-lg border border-[#e7e9ee] bg-white p-4 text-[#353a43] shadow-sm"><h2 className="mb-3 text-xs font-semibold">{view} · {board.name}</h2><div className="space-y-2">{filteredLists.flatMap((list) => (list.cards ?? []).map((card) => <button key={card.id} onClick={() => openTask(card, list.id)} className="flex w-full items-center justify-between border-b border-[#f0f1f3] py-2 text-left text-[10px]"><span className="font-medium">{card.title}</span><span className="text-[#858b94]">{list.name}{card.dueDate ? ` · ${new Date(card.dueDate).toLocaleDateString()}` : ''}</span></button>))}</div></div>}</main> : <main className="flex-1 overflow-auto bg-[#f8f9fb] p-5"><div className="mx-auto max-w-4xl rounded-lg border border-[#e8eaee] bg-white p-5"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-[#262a33]">{activeTab} · {board?.name}</h2>{activeTab === 'Overview' && <button onClick={() => { setActiveTab('Tasks'); setView('Board'); }} className="rounded bg-[#182d72] px-3 py-2 text-[10px] font-medium text-white">Open task board</button>}</div>{activeTab === 'Overview' ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[{ label: 'Total tasks', value: totalCards }, { label: 'In progress', value: lists.filter((list) => /progress/i.test(list.name)).reduce((sum, list) => sum + (list.cards?.length ?? 0), 0) }, { label: 'Completed', value: doneCount }, { label: 'Team members', value: workspace?.members.length ?? 0 }].map((stat) => <div key={stat.label} className="rounded border border-[#eceef1] bg-[#fafbfc] p-3"><p className="text-[9px] text-[#858b94]">{stat.label}</p><p className="mt-1 text-base font-semibold text-[#303641]">{stat.value}</p></div>)}</div> : activeTab === 'Notes' ? <><form onSubmit={(event) => handleAddNote(event, 'note')} className="mt-4 flex gap-2"><input value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} placeholder="Write a shared project note..." className="min-w-0 flex-1 rounded border border-[#e0e3e8] px-3 py-2 text-[11px] outline-none focus:border-[#9caacc]"/><button disabled={createNote.isPending} className="rounded bg-[#182d72] px-3 text-[10px] text-white">Share note</button></form><div className="mt-4 space-y-2">{sharedNotes.map((note) => <article key={note.id} className="rounded bg-[#fafbfc] p-3"><p className="text-[11px] text-[#505762]">{note.content}</p><p className="mt-2 text-[9px] text-[#9298a0]">{note.author.name} · {new Date(note.updatedAt).toLocaleString()}</p></article>)}{!sharedNotes.length && <p className="py-5 text-center text-[11px] text-[#858b94]">No shared notes yet.</p>}</div></> : <><form onSubmit={(event) => handleAddNote(event, 'question')} className="mt-4 flex gap-2"><input value={questionDraft} onChange={(event) => setQuestionDraft(event.target.value)} placeholder="Ask a question to your workspace..." className="min-w-0 flex-1 rounded border border-[#e0e3e8] px-3 py-2 text-[11px] outline-none focus:border-[#9caacc]"/><button disabled={createNote.isPending} className="rounded bg-[#182d72] px-3 text-[10px] text-white">Post question</button></form><div className="mt-4 space-y-2">{sharedQuestions.map((note) => <article key={note.id} className="rounded bg-[#fafbfc] p-3"><p className="text-[11px] font-medium text-[#505762]">{note.content}</p><p className="mt-2 text-[9px] text-[#9298a0]">{note.author.name} · {new Date(note.createdAt).toLocaleString()}</p></article>)}{!sharedQuestions.length && <p className="py-5 text-center text-[11px] text-[#858b94]">No questions yet. Ask your workspace above.</p>}</div></>}</div></main>}
      </div>
    </div>
    {toast && <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#202b45] px-4 py-2 text-xs font-medium text-white shadow-lg">{toast}</div>}
    {memberDialog && <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#172033]/25 p-4" onClick={() => setMemberDialog(null)}><section role="dialog" aria-modal="true" className="w-full max-w-xs rounded-lg border border-[#e7e9ee] bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}><h2 className="text-sm font-semibold text-[#303641]">{memberDialog.name}</h2><p className="mt-1 text-[10px] text-[#858b94]">{memberDialog.email}</p><p className="mt-3 text-[10px] text-[#6e7580]">Workspace role: {memberDialog.role}</p>{workspaceAdmin && memberDialog.id !== user?.id && <button onClick={() => handleRemoveMember(memberDialog.id)} className="mt-4 w-full rounded border border-[#f0dddd] py-2 text-[10px] text-[#a34444] hover:bg-[#fff6f6]">Remove workspace access</button>}<button onClick={() => setMemberDialog(null)} className="mt-2 w-full rounded border border-[#e5e7eb] py-2 text-[10px] text-[#505762] hover:bg-[#f8f9fb]">Close</button></section></div>}
    {editingTask && <TaskDetailsDialog task={editingTask.task} workspaceId={workspaceId} boardId={boardId} title={taskTitle} setTitle={setTaskTitle} description={taskDescription} setDescription={setTaskDescription} dueDate={taskDueDate} setDueDate={setTaskDueDate} assignees={workspace?.members ?? []} assigneeIds={assigneeIds} setAssigneeIds={setAssigneeIds} comments={comments} commentDraft={commentDraft} setCommentDraft={setCommentDraft} createComment={createComment} onSave={saveTask} onArchive={() => handleArchiveTask(editingTask.task.id)} onClose={() => setEditingTask(null)} saving={updateCard.isPending}/>}
  </div>;
}

function TaskDetailsDialog({ task, workspaceId, boardId, title, setTitle, description, setDescription, dueDate, setDueDate, assignees, assigneeIds, setAssigneeIds, comments, commentDraft, setCommentDraft, createComment, onSave, onArchive, onClose, saving }: {
  task: BoardCard; workspaceId: string; boardId: string; title: string; setTitle: (value: string) => void; description: string; setDescription: (value: string) => void; dueDate: string; setDueDate: (value: string) => void; assignees: { id: string; userId: string; role: string; user: { name: string; email: string } }[]; assigneeIds: string[]; setAssigneeIds: (value: string[]) => void; comments: CardComment[]; commentDraft: string; setCommentDraft: (value: string) => void; createComment: ReturnType<typeof useCreateCardComment>; onSave: (event: React.FormEvent) => void; onArchive: () => void; onClose: () => void; saving: boolean;
}) {
  const [commentError, setCommentError] = useState('');
  const [commentPending, setCommentPending] = useState(false);
  const submitComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!commentDraft.trim() || commentPending) return;
    setCommentPending(true); setCommentError('');
    try { await createComment.mutateAsync(commentDraft.trim()); setCommentDraft(''); }
    catch (error) { const response = (error as { response?: Response })?.response; setCommentError(response ? (await response.clone().json().catch(() => ({})))?.error ?? 'Comment failed' : 'Comment failed'); }
    finally { setCommentPending(false); }
  };
  return <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#172033]/25 p-4" onClick={onClose}><section role="dialog" aria-modal="true" aria-labelledby="task-dialog-title" onClick={(event) => event.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#e7e9ee] bg-white shadow-xl"><header className="flex items-center justify-between border-b border-[#eceef1] px-5 py-4"><h2 id="task-dialog-title" className="text-sm font-semibold text-[#303641]">Task details</h2><button type="button" onClick={onClose} aria-label="Close task details" className="text-lg text-[#858b94]">×</button></header><form id="task-edit-form" onSubmit={onSave} className="space-y-3 p-5"><label className="block text-[10px] font-medium text-[#616875]">Title<input value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={255} className="mt-1 w-full rounded border border-[#e0e3e8] px-3 py-2 text-[11px] text-[#303641] outline-none focus:border-[#9caacc]"/></label><label className="block text-[10px] font-medium text-[#616875]">Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="mt-1 w-full resize-y rounded border border-[#e0e3e8] px-3 py-2 text-[11px] text-[#303641] outline-none focus:border-[#9caacc]"/></label><label className="block text-[10px] font-medium text-[#616875]">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-1 block rounded border border-[#e0e3e8] px-2 py-1.5 text-[10px] outline-none"/></label><fieldset><legend className="text-[10px] font-medium text-[#616875]">Assign teammates</legend><div className="mt-2 grid grid-cols-2 gap-2">{assignees.map((member) => <label key={member.userId} className="flex items-center gap-2 rounded border border-[#eceef1] p-2 text-[10px] text-[#505762]"><input type="checkbox" checked={assigneeIds.includes(member.userId)} onChange={(event) => setAssigneeIds(event.target.checked ? [...assigneeIds, member.userId] : assigneeIds.filter((id) => id !== member.userId))} className="accent-[#293d80]"/>{member.user.name}</label>)}</div></fieldset></form><section className="px-5 pb-4"><div className="rounded bg-[#f8f9fb] p-3"><p className="text-[10px] font-semibold text-[#505762]">Team comments ({comments.length})</p><div className="mt-2 max-h-32 space-y-2 overflow-y-auto">{comments.map((comment) => <article key={comment.id} className="rounded bg-white px-2 py-1.5"><p className="text-[10px] text-[#505762]">{comment.content}</p><p className="mt-1 text-[8px] text-[#9298a0]">{comment.author.name} · {new Date(comment.createdAt).toLocaleString()}</p></article>)}{!comments.length && <p className="py-2 text-[9px] text-[#9298a0]">No comments yet.</p>}</div>{commentError && <p className="mt-2 text-[9px] text-[#b34b4b]">{commentError}</p>}<form onSubmit={submitComment} className="mt-2 flex gap-2"><input value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} placeholder="Write a comment..." className="min-w-0 flex-1 rounded border border-[#e0e3e8] px-2 py-1.5 text-[10px] outline-none"/><button disabled={commentPending || !commentDraft.trim()} className="rounded bg-[#182d72] px-2 text-[9px] text-white disabled:opacity-50">Send</button></form></div></section><footer className="flex justify-between border-t border-[#eceef1] px-5 py-3"><button type="button" onClick={onArchive} className="text-[10px] text-[#a34444]">Archive task</button><div className="flex gap-2"><button type="button" onClick={onClose} className="rounded border border-[#e5e7eb] px-3 py-2 text-[10px] text-[#505762]">Cancel</button><button type="submit" form="task-edit-form" disabled={saving} className="rounded bg-[#182d72] px-3 py-2 text-[10px] text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save changes'}</button></div></footer></section></div>;
}

export default function DashboardPage() { return <Dashboard/>; }
