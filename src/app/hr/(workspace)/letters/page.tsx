import type { Metadata } from "next";
import Link from "next/link";
import { requireHr } from "@/server/hr/context";
import { employeeOptions } from "@/server/hr/org.service";
import { letterTemplates, letters } from "@/server/hr/people.service";
import { LETTER_PLACEHOLDERS, formatDay } from "@/domain/hr";
import { issueLetterAction, saveTemplateAction } from "@/server/actions/hr.actions";
import { HrForm } from "@/components/hr/hr-form";
import { Empty, PageTitle, Panel } from "@/components/hr/ui";

export const metadata: Metadata = { title: "HR Letters" };

export default async function LettersPage() {
  const ctx = await requireHr();
  const [issued, templates, people] = await Promise.all([letters(ctx), ctx.isAdmin ? letterTemplates(ctx.org.id) : Promise.resolve([]), ctx.isAdmin ? employeeOptions(ctx.org.id) : Promise.resolve([])]);
  return (
    <>
      <PageTitle title="HR Letters" description={ctx.isAdmin ? "Issue letters from templates. Employees see their own letters here." : "Letters HR has issued to you, ready to print or save as PDF."} />
      <div className={ctx.isAdmin ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]" : ""}>
        <Panel title="Issued letters" padded={false}>
          {issued.length === 0 ? <Empty>No letters yet.</Empty> : (
            <ul className="divide-y divide-line">
              {issued.map(({ letter, employee }) => (
                <li key={letter.id}><Link href={`/hr/letters/${letter.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-paper"><span><span className="block text-sm font-medium text-ink">{letter.title}</span><span className="text-xs text-ink-muted">{employee} · {formatDay(letter.createdAt.toISOString().slice(0, 10))}</span></span><span className="text-sm font-medium text-brand">Open</span></Link></li>
              ))}
            </ul>
          )}
        </Panel>
        {ctx.isAdmin && (
          <div className="space-y-6 xl:self-start">
            <Panel title="Issue a letter">
              <HrForm action={issueLetterAction} submitLabel="Issue letter" fields={[{ name: "employeeId", label: "Employee", type: "select", options: people.map((p) => ({ value: p.id, label: p.name })) }, { name: "templateId", label: "Template", type: "select", options: templates.map((t) => ({ value: t.id, label: t.name })) }]} />
            </Panel>
            <Panel title="Templates">
              <details>
                <summary className="cursor-pointer text-sm font-medium text-brand">Add or update a template</summary>
                <div className="mt-4">
                  <HrForm action={saveTemplateAction} submitLabel="Save template" fields={[{ name: "name", label: "Name", hint: "Saving with an existing name replaces that template." }, { name: "body", label: "Letter", type: "textarea", hint: `Placeholders: ${LETTER_PLACEHOLDERS.map((p) => `{{${p}}}`).join(" ")}` }]} />
                </div>
              </details>
              <ul className="mt-4 space-y-1 text-sm text-ink-soft">{templates.map((t) => <li key={t.id}>{t.name}</li>)}</ul>
            </Panel>
          </div>
        )}
      </div>
    </>
  );
}
