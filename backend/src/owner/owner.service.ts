import { Inject, Injectable } from '@nestjs/common';
import { DATABASE, type Database } from '../database/database.types.js';

interface BranchMetricRow {
  id: string;
  branch_code: string;
  name: string;
  city: string;
  orders_today: number;
  revenue_today: string;
}

interface LowStockRow {
  branch_id: string;
  low_stock: number;
}

interface SlaRow {
  branch_id: string;
  sla_minutes: number | null;
}

export interface OwnerBranchMetric {
  id: string;
  code: string;
  name: string;
  city: string;
  orders_today: number;
  revenue_today: number;
  low_stock: number;
  sla_minutes: number | null;
}

export interface OwnerSummary {
  totals: {
    branches: number;
    orders_today: number;
    revenue_today: number;
    low_stock: number;
    average_sla_minutes: number | null;
  };
  branches: OwnerBranchMetric[];
  generated_at: string;
}

function toAmount(value: string | number): number {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    throw new Error('Nilai nominal dari database tidak valid.');
  }
  return Math.round(amount);
}

@Injectable()
export class OwnerService {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async summary(): Promise<OwnerSummary> {
    const branchResult = await this.db.query<BranchMetricRow>(
      `WITH today AS (
         SELECT date_trunc('day', NOW() AT TIME ZONE 'Asia/Jakarta')
                AT TIME ZONE 'Asia/Jakarta' AS start_at
       )
       SELECT b.id, b.branch_code, b.name, r.name AS city,
              COUNT(o.id)::int AS orders_today,
              COALESCE(SUM(o.grand_total), 0)::text AS revenue_today
       FROM branches b
       JOIN regions r ON r.id = b.region_id
       LEFT JOIN orders o
         ON o.branch_id = b.id
        AND o.created_at >= (SELECT start_at FROM today)
        AND o.order_status <> 'cancelled'
       WHERE b.is_active = TRUE
       GROUP BY b.id, r.name
       ORDER BY r.name, b.branch_code`,
    );

    const lowStockResult = await this.db.query<LowStockRow>(
      `SELECT bi.branch_id, COUNT(*)::int AS low_stock
       FROM branch_inventories bi
       JOIN branches b ON b.id = bi.branch_id
       WHERE b.is_active = TRUE
         AND (bi.is_available = FALSE OR bi.stock_qty <= b.safety_stock_buffer)
       GROUP BY bi.branch_id`,
    );
    const lowStockByBranch = new Map(
      lowStockResult.rows.map((row) => [row.branch_id, row.low_stock]),
    );

    const slaResult = await this.db.query<SlaRow>(
      `SELECT o.branch_id,
              ROUND(AVG(EXTRACT(EPOCH FROM (e.created_at - o.created_at)) / 60))::int
                AS sla_minutes
       FROM orders o
       JOIN order_status_events e ON e.order_id = o.id AND e.status = 'completed'
       WHERE o.created_at >= NOW() - INTERVAL '7 days'
       GROUP BY o.branch_id`,
    );
    const slaByBranch = new Map(slaResult.rows.map((row) => [row.branch_id, row.sla_minutes]));

    const branches: OwnerBranchMetric[] = branchResult.rows.map((row) => ({
      id: row.id,
      code: row.branch_code,
      name: row.name,
      city: row.city,
      orders_today: row.orders_today,
      revenue_today: toAmount(row.revenue_today),
      low_stock: lowStockByBranch.get(row.id) ?? 0,
      sla_minutes: slaByBranch.get(row.id) ?? null,
    }));

    const slaValues = branches
      .map((branch) => branch.sla_minutes)
      .filter((value): value is number => value !== null);
    const averageSla =
      slaValues.length > 0
        ? Math.round(slaValues.reduce((sum, value) => sum + value, 0) / slaValues.length)
        : null;

    return {
      totals: {
        branches: branches.length,
        orders_today: branches.reduce((sum, branch) => sum + branch.orders_today, 0),
        revenue_today: branches.reduce((sum, branch) => sum + branch.revenue_today, 0),
        low_stock: branches.reduce((sum, branch) => sum + branch.low_stock, 0),
        average_sla_minutes: averageSla,
      },
      branches,
      generated_at: new Date().toISOString(),
    };
  }
}
