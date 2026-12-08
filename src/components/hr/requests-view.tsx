import type { HrContext } from "@/server/hr/context";
import { myRequests, pendingRequests, type RequestKind } from "@/server/hr/people.service";
import { formatDay } from "@/domain/hr";
import { formatMoney } from "@/lib/format";
import { cancelRequestAction, decideRequestAction } from "@/server/actions/hr.actions";
import { Decision, MiniAction } from "./decision";
import { Avatar, Empty, HrStatus, Panel } from "./ui";

/** Shared list for Travel and Benefits: my requests, and requests waiting for me. */
export async function RequestsView({ ctx, kind, form }: { ctx: HrContext; kind: RequestKind; form: React.ReactNode }) {
  const [mine, waiting] = await Promise.all([myRequests(ctx, kind), pendingRequests(ctx, kind)]);
  const detail = (r: (typeof mine)[number]) => [r.amount ? formatMoney(r.amount, 2) : null, ...Object.entries(r.details).map(([k, v]) => `${k}: ${/^\d{4}-\d{2}-\d{2}$/.test(v) ? formatDay(v) : v}`)].filter(Boolean).join(" · ");
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        {waiting.length > 0 && (
          <Panel title={`Waiting for your approval (${waiting.length})`} padded={false}>
            <ul className="divide-y divide-line">
              {waiting.map(({ request: r, employee }) => (
                <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3"><Avatar name={employee} size="sm" /><div className="min-w-0"><p className="text-sm font-medium text-ink">{employee} · {r.title}</p><p className="truncate text-xs text-ink-muted">{detail(r)}</p></div></div>
                  <Decision action={decideRequestAction} id={r.id} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title="My requests" padded={false}>
          {mine.length === 0 ? <Empty>Nothing submitted yet.</Empty> : (
            <ul className="divide-y divide-line">
              {mine.map((r) => (
                <li key={r.id} className="flex items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1"><p className="text-sm font-medium text-ink">{r.title}</p><p className="text-xs text-ink-muted">{detail(r)}</p>{r.note && <p className="mt-1 text-xs text-ink-soft">Note: {r.note}</p>}</div>
                  <HrStatus status={r.status} />
                  {r.status === "pending" && <MiniAction action={cancelRequestAction} values={{ id: r.id }} label="Withdraw" tone="danger" />}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      {form}
    </div>
  );
}
