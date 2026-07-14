const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

const BCRYPT_SALT_ROUNDS = 10;
const DEMO_PASSWORD = 'demo123';

async function main() {
  console.log('Seeding ApexTracker database...');

  // Reset database rows
  await prisma.comment.deleteMany({});
  await prisma.issue.deleteMany({});
  await prisma.project.deleteMany({});
  await prisma.user.deleteMany({});

  // SQLite's AUTOINCREMENT keeps climbing even after deleteMany() empties a
  // table — it never reuses old ids. Without this reset, re-running the
  // seed repeatedly would keep bumping Alice/Bob to higher and higher ids,
  // drifting out of sync with the frontend's hardcoded demo login ids
  // (see frontend/store/authStore.js DUMMY_USERS, which assumes id 1 = Alice,
  // id 2 = Bob).
  await prisma.$executeRawUnsafe(
    `DELETE FROM sqlite_sequence WHERE name IN ('User', 'Project', 'Issue', 'Comment')`
  );

  // 1. Create Users
  // Both demo accounts share the same password (see DEMO_PASSWORD above) so
  // the login page's "quick demo login" cards work against the real
  // POST /api/login endpoint, not a hardcoded frontend check.
  const demoPasswordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_SALT_ROUNDS);

  const alice = await prisma.user.create({
    data: {
      email: 'alice@apex.dev',
      name: 'Alice',
      password: demoPasswordHash
    }
  });

  const bob = await prisma.user.create({
    data: {
      email: 'bob@apex.dev',
      name: 'Bob',
      password: demoPasswordHash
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
