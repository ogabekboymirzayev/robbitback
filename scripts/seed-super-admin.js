const fs = require('fs');
const path = require('path');
const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcryptjs');

function parseEnv(file) {
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  const env = {};
  for (const line of lines) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) {
      let val = m[2];
      // strip surrounding quotes
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      env[m[1]] = val;
    }
  }
  return env;
}

async function main() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) {
    console.error('.env not found in project root');
    process.exit(1);
  }

  const env = parseEnv(envPath);
  const { SUPER_ADMIN_USERNAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = env;
  if (!SUPER_ADMIN_USERNAME || !SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD) {
    console.error('SUPER_ADMIN_* variables not set in .env');
    process.exit(1);
  }

  const prisma = new PrismaClient();
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ username: SUPER_ADMIN_USERNAME }, { email: SUPER_ADMIN_EMAIL }],
    },
  });

  if (existing) {
    console.log(`Super admin already exists: ${existing.username} (${existing.email})`);
    await prisma.$disconnect();
    return;
  }

  const passwordHash = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 10);

  await prisma.user.create({
    data: {
      username: SUPER_ADMIN_USERNAME,
      email: SUPER_ADMIN_EMAIL,
      passwordHash,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
  });

  console.log(`✅ Super admin created: ${SUPER_ADMIN_USERNAME} (${SUPER_ADMIN_EMAIL})`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
