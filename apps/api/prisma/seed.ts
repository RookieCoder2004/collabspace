import { PrismaClient, WorkspaceRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  const alice = await prisma.user.upsert({
    where: { email: 'alice@collabspace.dev' },
    update: {},
    create: { email: 'alice@collabspace.dev', name: 'Alice Kim', passwordHash },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@collabspace.dev' },
    update: {},
    create: { email: 'bob@collabspace.dev', name: 'Bob Roy', passwordHash },
  });

  const workspace = await prisma.workspace.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      description: 'Demo workspace for CollabSpace',
      createdById: alice.id,
      members: {
        create: [
          { userId: alice.id, role: WorkspaceRole.ADMIN },
          { userId: bob.id,   role: WorkspaceRole.MEMBER },
        ],
      },
    },
  });

  const existingBoard = await prisma.board.findFirst({
    where: { workspaceId: workspace.id, name: 'Product Roadmap' },
    include: { lists: { orderBy: { position: 'asc' } } },
  });
  const board = existingBoard ?? await prisma.board.create({
    data: {
      name: 'Product Roadmap',
      workspaceId: workspace.id,
      createdById: alice.id,
      lists: { create: [
        { name: 'Backlog', position: 0 },
        { name: 'In Progress', position: 1 },
        { name: 'In Review', position: 2 },
        { name: 'Done', position: 3 },
      ] },
    },
    include: { lists: { orderBy: { position: 'asc' } } },
  });

  const [backlog, inProgress] = board.lists;

  const existingCards = await prisma.card.count({ where: { list: { boardId: board.id } } });
  if (!existingCards) await prisma.card.createMany({
    data: [
      { title: 'Design token system',   listId: backlog.id,     createdById: alice.id, position: 0 },
      { title: 'Write unit tests',      listId: backlog.id,     createdById: bob.id,   position: 1 },
      { title: 'User authentication',   listId: inProgress.id,  createdById: alice.id, position: 0, dueDate: new Date('2025-07-28') },
      { title: 'Kanban drag-and-drop',  listId: inProgress.id,  createdById: alice.id, position: 1 },
    ],
  });

  const existingNotes = await prisma.note.count({ where: { workspaceId: workspace.id } });
  if (!existingNotes) await prisma.note.createMany({
    data: [
      {
        title: 'Q3 Product Roadmap',
        content: '# Q3 Product Roadmap\n\n## Overview\n\nKey initiatives for Q3 2025.\n\n## Core features\n\n- Real-time collaborative editing\n- Kanban boards\n- Workspace invites\n',
        workspaceId: workspace.id,
        authorId: alice.id,
      },
      {
        title: 'API Design Guidelines',
        content: '# API Design Guidelines\n\n## REST conventions\n\nAll endpoints follow RESTful conventions with proper HTTP status codes.\n',
        workspaceId: workspace.id,
        authorId: bob.id,
      },
    ],
  });

  console.log('✅ Seed complete');
  console.log('   alice@collabspace.dev / password123');
  console.log('   bob@collabspace.dev   / password123');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
