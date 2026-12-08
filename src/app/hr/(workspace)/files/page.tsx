import type { Metadata } from "next";
import { Download, FileText, Image as ImageIcon } from "lucide-react";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { files } from "@/server/hr/people.service";
import { deleteFileAction, uploadFileAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { MiniAction } from "@/components/hr/decision";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "Files" };

const size = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default async function FilesPage() {
  const ctx = await requireHr();
  const [list, people] = await Promise.all([files(ctx), ctx.isAdmin ? employeeOptions(ctx.org.id) : Promise.resolve([])]);
  const shared = list.filter((f) => !f.file.employeeId);
  const personal = list.filter((f) => f.file.employeeId);
  const rows = (items: typeof list) => (
    <ul className="divide-y divide-line">
      {items.map(({ file, owner, size: bytes, type }) => (
        <li key={file.id} className="flex items-center gap-3 px-5 py-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-paper text-ink-soft">{type.startsWith("image/") ? <ImageIcon className="size-4" /> : <FileText className="size-4" />}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-ink">{file.name}</span><span className="text-xs text-ink-muted">{owner ? `${owner} · ` : ""}{size(bytes)}</span></span>
          <a href={`/hr/download/${file.id}`} className="grid size-8 place-items-center rounded-lg border border-line hover:bg-paper" aria-label={`Open ${file.name}`}><Download className="size-4" /></a>
          {(ctx.isAdmin || file.uploadedBy === ctx.me.id) && <MiniAction action={deleteFileAction} values={{ id: file.id }} label="Delete" tone="danger" confirm={`Delete ${file.name}?`} />}
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <PageTitle title="Files" description="PDFs and images up to 5 MB. Personal documents are visible only to the employee and HR." />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Panel title="Company files" padded={false}>{shared.length === 0 ? <Empty>No company policies shared yet.</Empty> : rows(shared)}</Panel>
          <Panel title={ctx.isAdmin ? "Employee documents" : "My documents"} padded={false}>{personal.length === 0 ? <Empty>No documents.</Empty> : rows(personal)}</Panel>
        </div>
        <Panel title="Upload" className="xl:self-start">
          <HrForm
            action={uploadFileAction}
            submitLabel="Upload"
            fields={[
              { name: "file", label: "File", type: "file", accept: "application/pdf,image/png,image/jpeg,image/webp" },
              { name: "name", label: "Name", placeholder: "Leave policy 2026" },
              ctx.isAdmin
                ? { name: "employeeId", label: "Share with", type: "select", defaultValue: "org", options: [{ value: "org", label: "Everyone (company file)" }, ...people.map((p) => ({ value: p.id, label: `${p.name}: private` }))] }
                : { name: "employeeId", label: "Saved to", type: "select", defaultValue: ctx.me.id, options: [{ value: ctx.me.id, label: "My documents (private)" }] },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}
