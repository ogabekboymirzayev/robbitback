import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { Logger } from '@nestjs/common';

const logger = new Logger('SuperAdminSeed');

export async function seedSuperAdmin(prisma: PrismaService) {
  const { SUPER_ADMIN_USERNAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } =
    process.env;

  if (!SUPER_ADMIN_USERNAME || !SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD) {
    logger.warn(
      'SUPER_ADMIN_* env vars not set — skipping super admin seed',
    );
    return;
  }

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { username: SUPER_ADMIN_USERNAME },
        { email: SUPER_ADMIN_EMAIL },
      ],
    },
  });

  if (existing) {
    logger.log(
      `Super admin already exists (username: ${existing.username}) — skipping`,
    );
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

  logger.log(
    `✅ Super admin created: ${SUPER_ADMIN_USERNAME} (${SUPER_ADMIN_EMAIL})`,
  );
}
