"use client";

import { useEffect, useRef, useState } from "react";
import { Circle, MonitorUp, Square, X } from "lucide-react";
import { screenRecordingAction } from "@/server/actions/support.actions";
import { Form, useFormAction } from "@/components/ui/form";
import { Field, Input, Textarea } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { FormMessage } from "@/components/ui/form-message";
import { Button } from "@/components/ui/button";

const MAX_SECONDS = 120;
const BITRATE = 300_000; // ≈ 4.5 MB for two minutes, under the 10 MB upload limit

type Phase = "intro" | "recording" | "review" | "unsupported";

/** Records the screen (up to 2 minutes) in the browser and sends it with a description. */
export function ScreenRecorder({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, action] = useFormAction(screenRecordingAction);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === "undefined") setPhase("unsupported");
    return () => {
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);

  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => {
      if (s + 1 >= MAX_SECONDS) recorder.current?.stop();
      return s + 1;
    }), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  async function start() {
    setError(null);
    try {
      const media = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 15 }, audio: false });
      stream.current = media;
      const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(media, { mimeType, videoBitsPerSecond: BITRATE });
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        media.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
        setClip({ blob, url: URL.createObjectURL(blob) });
        setPhase("review");
      };
      // If the person stops sharing from the browser's own bar, finish the recording.
      media.getVideoTracks()[0]?.addEventListener("ended", () => rec.state !== "inactive" && rec.stop());
      recorder.current = rec;
      rec.start(1000);
      setSeconds(0);
      setPhase("recording");
    } catch {
      setError("Screen sharing was cancelled or blocked. Allow it in your browser to record.");
    }
  }

  const submit = (form: FormData) => {
    if (!clip) return;
    const ext = clip.blob.type.includes("mp4") ? "mp4" : "webm";
    form.set("recording", new File([clip.blob], `screen-recording.${ext}`, { type: clip.blob.type }));
    return action(form);
  };

  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && phase !== "recording" && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Record your screen" className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-lg font-medium">Record your screen</h2>
          {phase !== "recording" && <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-lg hover:bg-paper"><X className="size-4" /></button>}
        </div>
        <div className="p-5">
          {phase === "unsupported" && <p className="text-sm text-ink-muted">Your browser can’t record the screen. Please use Chrome, Edge or Firefox on a computer, or use Chat with us instead.</p>}

          {phase === "intro" && (
            <div className="space-y-4 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-tint text-brand"><MonitorUp className="size-7" aria-hidden /></span>
              <p className="text-sm text-ink-muted">Show us the problem in up to 2 minutes. You choose which tab or window to share, and only our support team can watch the recording.</p>
              {error && <p className="text-sm font-medium text-danger">{error}</p>}
              <Button onClick={start} size="lg" className="w-full"><Circle className="size-4 fill-current" aria-hidden /> Start recording</Button>
            </div>
          )}

          {phase === "recording" && (
            <div className="space-y-4 text-center">
              <p className="flex items-center justify-center gap-2 text-2xl font-medium text-ink tabular-nums"><span className="size-3 animate-pulse rounded-full bg-danger" aria-hidden /> {mmss(seconds)} / {mmss(MAX_SECONDS)}</p>
              <div className="h-2 overflow-hidden rounded-full bg-paper"><div className="h-full bg-brand transition-all" style={{ width: `${(seconds / MAX_SECONDS) * 100}%` }} /></div>
              <p className="text-sm text-ink-muted">Recording… go to the page with the problem. Come back here and stop when you’re done.</p>
              <Button onClick={() => recorder.current?.stop()} variant="secondary" size="lg" className="w-full"><Square className="size-4 fill-current" aria-hidden /> Stop recording</Button>
            </div>
          )}

          {phase === "review" && clip && (
            state.ok ? (
              <div className="space-y-4"><FormMessage state={state} /><Button onClick={onClose} className="w-full">Done</Button></div>
            ) : (
              <Form state={state} action={submit} className="space-y-4">
                <video src={clip.url} controls className="aspect-video w-full rounded-lg bg-ink" />
                <p className="text-xs text-ink-muted">{mmss(seconds)} · {(clip.blob.size / 1024 / 1024).toFixed(1)} MB</p>
                <Field label="Subject" name="subject" errors={state.fieldErrors?.subject}>{(p) => <Input {...p} required placeholder="e.g. Invoice button does nothing" />}</Field>
                <Field label="What should we look at?" name="message" errors={state.fieldErrors?.message}>{(p) => <Textarea {...p} rows={3} required />}</Field>
                <FormMessage state={state} />
                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => { setClip(null); setPhase("intro"); }}>Record again</Button>
                  <SubmitButton className="flex-1" pendingLabel="Uploading…">Send recording</SubmitButton>
                </div>
              </Form>
            )
          )}
        </div>
      </div>
    </div>
  );
}
