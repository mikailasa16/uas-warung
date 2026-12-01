import { z } from 'zod';
import { prisma } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { LOW_STOCK, parseYmd, startOfDay, ymd } from '../utils/dates.js';
import { transactionInclude } from './transactionController.js';

const num = (v) => Number(v) || 0;

// Harga pokok tercatat saat transaksi. Data lama yang belum punya snapshot memakai harga pokok produk.
const unitCostOf = (d) => (d.unitCost == null ? num(d.product?.costPrice) : num(d.unitCost));

function summarize(transactions) {
  let revenue = 0;
  let cogs = 0;
  let itemsSold = 0;
  let costFallbackCount = 0;

  for (const t of transactions) {
    revenue += num(t.totalAmount);
    for (const d of t.details || []) {
      if (d.unitCost == null) costFallbackCount += 1;
      const quantity = num(d.quantity);
      cogs += unitCostOf(d) * quantity;
      itemsSold += quantity;
    }
  }

  return {
    count: transactions.length,
    itemsSold,
    revenue,
    cogs,
    profit: revenue - cogs,
    costFallbackCount,
  };
}

export const dashboard = asyncHandler(async (_req, res) => {
  const start = startOfDay();
  const weekStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 6);

  const [week, lowStockCount, lowStockProducts] = await Promise.all([
    prisma.transaction.findMany({
      where: { createdAt: { gte: weekStart } },
      select: {
        totalAmount: true,
        createdAt: true,
        details: {
          select: { quantity: true, unitCost: true, product: { select: { costPrice: true } } },
        },
      },
    }),
    prisma.product.count({ where: { stock: { lt: LOW_STOCK } } }),
    prisma.product.findMany({ where: { stock: { lt: LOW_STOCK } }, orderBy: { stock: 'asc' }, take: 10, include: { category: true } }),
  ]);

  const today = week.filter((t) => t.createdAt >= start);
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const s = new Date(start.getFullYear(), start.getMonth(), start.getDate() - i);
    const e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1);
    last7Days.push({
      date: ymd(s),
      revenue: week
        .filter((t) => t.createdAt >= s && t.createdAt < e)
        .reduce((total, t) => total + num(t.totalAmount), 0),
    });
  }

  const todaySummary = summarize(today);

  res.json({
    success: true,
    data: {
      todayRevenue: todaySummary.revenue,
      todayCogs: todaySummary.cogs,
      todayProfit: todaySummary.profit,
      todayTransactions: todaySummary.count,
      lowStockCount,
      lowStockProducts,
      last7Days,
    },
  });
});

const querySchema = z.object({
  period: z.enum(['daily', 'monthly']).default('daily'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD').optional(),
});

export const transactions = asyncHandler(async (req, res) => {
  const { period, date } = querySchema.parse(req.query);
  const base = date ? parseYmd(date) : new Date();
  const from = period === 'monthly' ? new Date(base.getFullYear(), base.getMonth(), 1) : startOfDay(base);
  const to =
    period === 'monthly'
      ? new Date(base.getFullYear(), base.getMonth() + 1, 1)
      : new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);

  const transactions = await prisma.transaction.findMany({
    where: { createdAt: { gte: from, lt: to } },
    orderBy: { createdAt: 'desc' },
    include: transactionInclude,
  });

  const items = transactions.map((trx) => {
    let cogs = 0;
    let costFallbackCount = 0;
    const details = trx.details.map((d) => {
      if (d.unitCost == null) costFallbackCount += 1;
      const unitCost = unitCostOf(d);
      const costSubtotal = unitCost * num(d.quantity);
      cogs += costSubtotal;
      return {
        ...d,
        unitCost,
        costSubtotal,
        profit: num(d.subtotal) - costSubtotal,
      };
    });
    return {
      ...trx,
      details,
      cogs,
      profit: num(trx.totalAmount) - cogs,
      costFallbackCount,
    };
  });

  const summary = summarize(transactions);

  const byProduct = new Map();
  for (const trx of items) {
    for (const d of trx.details) {
      const row = byProduct.get(d.productId) || {
        productId: d.productId,
        productName: d.product?.productName || '(produk dihapus)',
        quantity: 0,
        revenue: 0,
        cogs: 0,
        profit: 0,
      };
      row.quantity += num(d.quantity);
      row.revenue += num(d.subtotal);
      row.cogs += d.costSubtotal;
      row.profit += d.profit;
      byProduct.set(d.productId, row);
    }
  }
  const topProducts = [...byProduct.values()].sort((a, b) => b.profit - a.profit).slice(0, 5);

  res.json({
    success: true,
    data: { period, from, to, summary, topProducts, items },
  });
});
