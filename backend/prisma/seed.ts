import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Role } from '../src/generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding Illajwala Super Admin...');

  const adminPhone = (process.env.ADMIN_PHONE || '9308184693').trim();
  const adminName = (process.env.ADMIN_NAME || 'Arjun Kumar').trim();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { phone: adminPhone },
    update: { name: adminName, passwordHash: adminHash, role: Role.SUPER_ADMIN },
    create: {
      phone: adminPhone,
      name: adminName,
      passwordHash: adminHash,
      role: Role.SUPER_ADMIN,
    },
  });

  console.log(`Super Admin ready (phone: ${adminPhone})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
