"use client";

import { Form, useFormAction } from "@/components/ui/form";
import { uploadDocumentationAction, uploadLogoAction, uploadScreenshotAction } from "@/server/actions/developer.actions";
import { Input } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";

type Kind = "logo" | "screenshot" | "documentation";

const ACTIONS = { logo: uploadLogoAction, screenshot: uploadScreenshotAction, documentation: uploadDocumentationAction };
const ACCEPT = { logo: "image/png,image/jpeg,image/webp", screenshot: "image/png,image/jpeg,image/webp", documentation: "application/pdf" };
const LABEL = { logo: "Upload logo", screenshot: "Add screenshot", documentation: "Upload PDF" };

export function UploadForm({ productId, kind, disabled }: { productId: string; kind: Kind; disabled?: boolean }) {
  const [state, action] = useFormAction(ACTIONS[kind]);
  return (
    <Form state={state} action={action} className="space-y-2">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`file-${kind}`}>{LABEL[kind]}</label>
        <input id={`file-${kind}`} type="file" name="file" accept={ACCEPT[kind]} required disabled={disabled} className="max-w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-paper file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink hover:file:bg-line" />
        {kind === "screenshot" && <Input name="caption" placeholder="Caption (optional)" className="h-9 w-48" disabled={disabled} maxLength={140} />}
        <SubmitButton size="sm" variant="secondary" disabled={disabled} pendingLabel="Uploading…">{LABEL[kind]}</SubmitButton>
      </div>
      <FormMessage state={state} />
    </Form>
  );
}
