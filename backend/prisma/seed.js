const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding ApexTracker database...');

  // Reset database rows
  await prisma.comment.deleteMany({});
  await prisma.issue.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.user.deleteMany({});

  // 1. Create Users
  const alice = await prisma.user.create({
    data: {
      email: 'alice@apex.dev',
      name: 'Alice',
      password: 'hashed_password_1'
    }
  });

  const bob = await prisma.user.create({
    data: {
      email: 'bob@apex.dev',
      name: 'Bob',
      password: 'hashed_password_2'
    }
  });

  console.log(`Created Users: ${alice.name} (${alice.id}), ${bob.name} (${bob.id})`);

  // 2. Create Project
  const project = await prisma.project.create({
    data: {
      name: 'ApexTracker Core',
      project_key: 'APEX'
    }
  });

  console.log(`Created Project: ${project.name} (${project.id})`);

  // 3. Create Issues
  await prisma.issue.create({
    data: {
      project_id: project.id,
      title: 'Set up project skeleton',
      description: 'Initialize backend and frontend folders',
      status: 'done',
      priority: 'medium',
      board_order: 0,
      reporter_id: alice.id,
      assignee_id: alice.id,
      custom_fields: '{}'
    }
  });

  await prisma.issue.create({
    data: {
      project_id: project.id,
      title: 'Design database schema',
      description: 'Users, Projects, Issues, Comments',
      status: 'in_progress',
      priority: 'high',
      board_order: 0,
      reporter_id: alice.id,
      assignee_id: bob.id,
      custom_fields: '{}'
    }
  });

  await prisma.issue.create({
    data: {
      project_id: project.id,
      title: 'Build Kanban board UI',
      description: 'Drag and drop cards between columns',
      status: 'todo',
      priority: 'high',
      board_order: 0,
      reporter_id: bob.id,
      assignee_id: null,
      custom_fields: '{}'
    }
  });

  console.log('Successfully seeded 3 issues!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
