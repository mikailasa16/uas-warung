import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function getInitialUser({ role, title, usernameKey, passwordKey, nameKey, defaultName }) {
  const username = process.env[usernameKey]?.trim();
  const password = process.env[passwordKey];
  const name = process.env[nameKey]?.trim() || defaultName;
  const hasCredentials = Boolean(process.env[usernameKey] || password);
  if (!hasCredentials) return null;
  if (!username || !password) {
    throw new Error(`${usernameKey} dan ${passwordKey} harus diisi bersama.`);
  }
  if (password.length < 12) {
    throw new Error(`${passwordKey} harus memiliki minimal 12 karakter.`);
  }
  return { role, title, username, password, name };
}

async function createInitialUser({ role, title, username, password, name }) {
  const existing = await prisma.user.findUnique({ where: { username } });
  if (existing) {
    if (existing.role !== role) {
      throw new Error(`Username "${username}" sudah digunakan oleh akun dengan peran berbeda.`);
    }
    console.log(`Akun ${title} "${username}" sudah ada; tidak ada perubahan akun.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: { username, name, role, passwordHash },
  });
  console.log(`Akun ${title} "${username}" berhasil dibuat.`);
}

async function main() {
  const initialUsers = [
    getInitialUser({
    role: 'admin',
    title: 'pemilik',
    usernameKey: 'INITIAL_ADMIN_USERNAME',
    passwordKey: 'INITIAL_ADMIN_PASSWORD',
    nameKey: 'INITIAL_ADMIN_NAME',
    defaultName: 'Pemilik Warung',
    }),
    getInitialUser({
    role: 'operator',
    title: 'kasir',
    usernameKey: 'INITIAL_OPERATOR_USERNAME',
    passwordKey: 'INITIAL_OPERATOR_PASSWORD',
    nameKey: 'INITIAL_OPERATOR_NAME',
    defaultName: 'Kasir Warung',
    }),
  ].filter(Boolean);

  if (initialUsers.length === 0) {
    console.log('Tidak ada akun awal yang dibuat. Atur variabel INITIAL_ADMIN_* dan/atau INITIAL_OPERATOR_* untuk membuat akun.');
    return;
  }

  for (const user of initialUsers) await createInitialUser(user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
