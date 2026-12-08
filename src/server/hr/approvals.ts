import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { single } from "@/server/db/query";
import * as t from "@/server/db/schema";
import type { HrContext } from "./context";
import { approvableEmployeeIds } from "./org.service";

/** How many requests wait for the caller's decision (header badge). */
export async function pendingApprovalCount(ctx: HrContext): Promise<number> {
  const ids = await approvableEmployeeIds(ctx);
  if (ids.length === 0) return 0;
  const count = (table: typeof t.hrLeaveRequests | typeof t.hrRegularisations | typeof t.hrTimesheets | typeof t.hrRequests) =>
    single(db.select({ n: sql<number>`count(*)::int` }).from(table).where(and(inArray(table.employeeId, ids), eq(table.status, "pending"))));
  const [a, b, c, d] = await Promise.all([count(t.hrLeaveRequests), count(t.hrRegularisations), count(t.hrTimesheets), count(t.hrRequests)]);
  return a.n + b.n + c.n + d.n;
}
