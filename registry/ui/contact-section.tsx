"use client";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Alert } from "./alert";
import { AvatarGroup, type AvatarGroupMember } from "./avatar-group";
import { Button } from "./button";
import { Field, isEmail } from "./field";
import { Input } from "./input";
import { cn } from "./lib/cn";
import { SelectMenu } from "./select-menu";
import { Textarea } from "./textarea";
import "./shared/section-title.css";

/** One way to reach you. `copy` adds a Copy button for the value; `href` adds a link labelled `action` (default "Open"). */
export type ContactDetail = { label: string; value: string; href?: string; action?: string; copy?: boolean };
export type ContactResult = void | { error?: string; fields?: { name?: string; email?: string; message?: string } };

/** A contact form beside the direct ways to reach you, optionally laid over a photo of the place with the people who
    read the messages and the local time there. It sends nothing itself and keeps the message if sending fails. */
export function ContactSection({
  eyebrow,
  title = "Contact us",
  description,
  details,
  topics,
  media,
  people,
  peopleLabel = "Read by the team",
  localTime,
  onSubmit,
  successTitle = "Message sent",
  successText = "Thanks. We will reply within one business day.",
  className,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  details?: readonly ContactDetail[];
  topics?: readonly string[];
  /** A photo of the studio or office; the details sit on it. Decorative photos take `alt: ""`. */
  media?: { src: string; alt: string };
  /** Faces shown on the photo. */
  people?: readonly AvatarGroupMember[];
  peopleLabel?: string;
  /** A live clock on the photo, such as `{ place: "Leeds", timeZone: "Europe/London" }`. */
  localTime?: { place: string; timeZone: string };
  onSubmit: (values: { name: string; email: string; topic: string; message: string }) => Promise<ContactResult> | ContactResult;
  successTitle?: string;
  successText?: string;
  className?: string;
}) {
  const [values, setValues] = useState({ name: "", email: "", topic: topics?.[0] ?? "", message: "", website: "" });
  const [touched, setTouched] = useState({ name: false, email: false, message: false });
  const [server, setServer] = useState<{ error?: string; fields?: { name?: string; email?: string; message?: string } }>({});
  const [pending, setPending] = useState(false),
    [sent, setSent] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const refocus = useRef<string | null>(null);
  const heading = useId();
  const thanks = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (pending || !refocus.current) return;
    form.current?.querySelector<HTMLElement>(`[name="${refocus.current}"]`)?.focus();
    refocus.current = null;
  }, [pending]);
  useEffect(() => {
    if (sent) thanks.current?.focus();
  }, [sent]);

  const local = {
    name: !values.name.trim() ? "Tell us your name." : "",
    email: !values.email.trim() ? "Enter your email address." : !isEmail(values.email) ? "Enter a valid email address, like name@example.com." : "",
    message: values.message.trim().length < 10 ? "Write a few words about what you need (at least 10 characters)." : "",
  };
  const errors = {
    name: (touched.name && local.name) || server.fields?.name || "",
    email: (touched.email && local.email) || server.fields?.email || "",
    message: (touched.message && local.message) || server.fields?.message || "",
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setTouched({ name: true, email: true, message: true });
    setServer({});
    const first = (["name", "email", "message"] as const).find((k) => local[k]);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    // Real people never see the hidden field; if it has text, pretend it worked.
    if (values.website) {
      setSent(true);
      return;
    }
    setPending(true);
    let target: string | undefined;
    try {
      const result = await onSubmit({ name: values.name.trim(), email: values.email.trim(), topic: values.topic, message: values.message.trim() });
      if (result && (result.error || result.fields)) {
        setServer(result);
        target = (["name", "email", "message"] as const).find((k) => result.fields?.[k]);
      } else setSent(true);
    } catch (error) {
      setServer({ error: error instanceof Error ? error.message : "Something went wrong. Your message is still here; try again." });
    } finally {
      setPending(false);
    }
    if (target) refocus.current = target;
  };

  const intro = (
    <div className="grid content-start gap-3">
      {eyebrow && <p className="text-[13px] font-medium text-muted-foreground">{eyebrow}</p>}
      <h2 id={heading} data-slot="section-title" className="max-w-[16ch]">
        {title}
      </h2>
      {description && <p className="max-w-[44ch] text-base text-pretty text-muted-foreground">{description}</p>}
    </div>
  );

  const body = sent ? (
    <div ref={thanks} tabIndex={-1} role="status" className="grid justify-items-start gap-3 outline-none">
      <CheckCircle2 aria-hidden="true" className="size-6 text-success" />
      <h3 className="text-lg font-semibold">{successTitle}</h3>
      <p className="text-sm text-muted-foreground">{successText}</p>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setSent(false);
          setValues({ name: "", email: "", topic: topics?.[0] ?? "", message: "", website: "" });
          setTouched({ name: false, email: false, message: false });
        }}
      >
        Send another message
      </Button>
    </div>
  ) : (
    <form ref={form} noValidate aria-labelledby={heading} onSubmit={submit} className="grid gap-4">
      {server.error && <Alert variant="error" title={server.error} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={errors.name} required>
          {(control) => <Input {...control} name="name" autoComplete="name" value={values.name} disabled={pending} onChange={(e) => setValues({ ...values, name: e.target.value })} onBlur={() => setTouched((t) => ({ ...t, name: true }))} />}
        </Field>
        <Field label="Email" error={errors.email} required>
          {(control) => (
            <Input {...control} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={values.email} disabled={pending} onChange={(e) => setValues({ ...values, email: e.target.value })} onBlur={() => setTouched((t) => ({ ...t, email: true }))} />
          )}
        </Field>
      </div>
      {topics && topics.length > 0 && (
        <Field label="Topic">
          {(control) => <SelectMenu {...control} name="topic" value={values.topic} disabled={pending} onValueChange={(topic) => setValues({ ...values, topic })} options={topics.map((t) => ({ value: t, label: t }))} />}
        </Field>
      )}
      <Field label="Message" error={errors.message} required description={`${values.message.trim().length} characters`}>
        {(control) => <Textarea {...control} name="message" rows={5} value={values.message} disabled={pending} onChange={(e) => setValues({ ...values, message: e.target.value })} onBlur={() => setTouched((t) => ({ ...t, message: true }))} />}
      </Field>
      {/* Hidden from people; automated forms fill it in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => setValues({ ...values, website: e.target.value })} />
        </label>
      </div>
      <Button type="submit" loading={pending} className="justify-self-start">
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );

  const rows = details && details.length > 0 ? <ContactRows details={details} onMedia={Boolean(media)} /> : null;

  if (!media)
    return (
      <section data-slot="contact" aria-labelledby={heading} className={cn("mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16", className)}>
        <div className="grid content-start gap-8">
          {intro}
          {rows}
        </div>
        <div className="rounded-overlay border border-border bg-background p-5 shadow-resting sm:p-8">{body}</div>
      </section>
    );

  return (
    <section data-slot="contact" aria-labelledby={heading} className={cn("mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14", className)}>
      <figure data-slot="contact-media" className="group relative isolate m-0 flex min-h-[30rem] flex-col justify-between gap-6 overflow-hidden rounded-overlay bg-muted p-3 sm:min-h-[36rem] sm:p-4">
        <img src={media.src} alt={media.alt} loading="lazy" decoding="async" className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-[var(--duration-showcase)] ease-out motion-safe:group-hover:scale-[1.03]" />
        {/* A scrim at the top only, so the faces and the clock stay legible on a bright photo. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-black/35 to-transparent" />
        <div className="flex flex-wrap items-center justify-between gap-3 p-1 text-white">
          {people && people.length > 0 ? (
            <div className="flex items-center gap-2.5">
              <AvatarGroup members={people} label={peopleLabel} max={4} />
              <p className="text-[13px] font-medium [text-shadow:0_1px_2px_rgb(0_0_0/30%)]">{peopleLabel}</p>
            </div>
          ) : (
            <span />
          )}
          {localTime && <LocalTime {...localTime} />}
        </div>
        {rows}
      </figure>
      <div className="grid content-center gap-8">
        {intro}
        {body}
      </div>
    </section>
  );
}

function LocalTime({ place, timeZone }: { place: string; timeZone: string }) {
  // Rendered after mount only, so the server and the browser never disagree about the minute.
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    let format: Intl.DateTimeFormat;
    try {
      format = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone });
    } catch {
      return;
    }
    const tick = () => setTime(format.format(new Date()));
    tick();
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, [timeZone]);
  if (!time) return null;
  return (
    <p data-slot="contact-time" className="inline-flex h-8 items-center gap-2 rounded-full bg-black/40 px-3 text-[13px] font-medium tabular-nums backdrop-blur-md">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
      <span>
        {place} <span aria-hidden="true">·</span> <time>{time}</time>
        <span className="sr-only"> local time</span>
      </span>
    </p>
  );
}

function ContactRows({ details, onMedia }: { details: readonly ContactDetail[]; onMedia: boolean }) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (detail: ContactDetail, value: HTMLElement | null) => {
    try {
      await navigator.clipboard.writeText(detail.value);
    } catch {
      // No clipboard access (an insecure page or a refused permission): select the value so it can be copied by hand.
      if (value) getSelection()?.selectAllChildren(value);
      return;
    }
    setCopied(detail.label);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1600);
  };
  return (
    <div
      data-slot="contact-details"
      className={cn(
        onMedia
          ? "rounded-surface border border-white/40 bg-[var(--elevated-glass)] p-1.5 backdrop-blur-[20px] backdrop-saturate-[1.4] [box-shadow:var(--shadow-overlay),inset_0_1px_0_var(--edge-light)] dark:border-white/10"
          : "border-t border-border",
      )}
    >
      <dl className="m-0 grid">
        {details.map((d) => (
          // Label above value on narrow screens, beside it from sm; the action spans both rows.
          <div key={d.label} className={cn("grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 sm:grid-cols-[4rem_minmax(0,1fr)_auto]", onMedia ? "rounded-control px-3.5 py-2.5 transition-colors duration-[var(--duration-fast)] hover:bg-background/50" : "border-b border-border py-3.5")}>
            <dt className="col-start-1 row-start-1 text-[13px] text-muted-foreground">{d.label}</dt>
            <dd className="col-start-1 row-start-2 m-0 min-w-0 text-[15px] font-medium [overflow-wrap:anywhere] sm:col-start-2 sm:row-start-1">{d.value}</dd>
            {d.copy ? (
              <Button variant="secondary" size="sm" className="col-start-2 row-span-2 row-start-1 min-w-[4.75rem] sm:col-start-3 sm:row-span-1" onClick={(e) => copy(d, e.currentTarget.previousElementSibling as HTMLElement | null)} aria-label={copied === d.label ? `${d.label} copied` : `Copy ${d.label.toLowerCase()}`}>
                {copied === d.label ? "Copied" : "Copy"}
              </Button>
            ) : (
              d.href && (
                <Button asChild variant="secondary" size="sm" className="col-start-2 row-span-2 row-start-1 min-w-[4.75rem] sm:col-start-3 sm:row-span-1">
                  <a href={d.href} aria-label={`${d.action ?? "Open"}: ${d.value}`}>
                    {d.action ?? "Open"}
                  </a>
                </Button>
              )
            )}
          </div>
        ))}
      </dl>
      <span role="status" className="sr-only">
        {copied ? `${copied} copied` : ""}
      </span>
    </div>
  );
}
