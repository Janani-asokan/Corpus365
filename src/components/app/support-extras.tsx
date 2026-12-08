import { MessageCircle, Video, FileText } from "lucide-react";

const CHANNEL = {
  form: { label: "Form", Icon: FileText },
  chat: { label: "Chat", Icon: MessageCircle },
  recording: { label: "Screen recording", Icon: Video },
} as const;

export function ChannelChip({ channel }: { channel: string | null }) {
  const c = CHANNEL[(channel ?? "form") as keyof typeof CHANNEL] ?? CHANNEL.form;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-ink-soft">
      <c.Icon className="size-3" aria-hidden /> {c.label}
    </span>
  );
}

/** Private recording, streamed through the access-checked attachments route. */
export function RecordingPlayer({ requestId }: { requestId: string }) {
  return (
    <video controls preload="metadata" className="mt-3 aspect-video w-full max-w-xl rounded-lg border border-line bg-black" src={`/api/support/attachments/${requestId}`}>
      Your browser cannot play this recording.
    </video>
  );
}
