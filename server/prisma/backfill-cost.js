// Isi snapshot harga pokok pada transaksi lama yang belum punya unit_cost.
// Dipakai sekali setelah `prisma db push`; aman dijalankan berulang kali.
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

try {
  const affected = await prisma.$executeRaw`
    UPDATE transaction_details td
    JOIN products p ON p.id = td.product_id
    SET td.unit_cost = p.cost_price
    WHERE td.unit_cost IS NULL
  `;
  console.log(`Backfill harga pokok selesai: ${affected} baris diisi.`);
} catch (e) {
  console.error('Backfill harga pokok gagal:', e.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
