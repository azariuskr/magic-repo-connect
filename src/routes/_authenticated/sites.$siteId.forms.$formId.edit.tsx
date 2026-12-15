import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Inbox, Plus, Trash2 } from "lucide-react";
import { getForm, saveForm } from "@/lib/forms.functions";
import type { FormField } from "@/db/schema";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/sites/$siteId/forms/$formId/edit")({
  head: () => ({
    meta: [
      { title: "Edit form — Sitebuilder" },
      { name: "description", content: "Build a website form and customize its fields and confirmation message." },
      { property: "og:title", content: "Edit a form in Sitebuilder" },
      { property: "og:description", content: "Arrange form fields and manage visitor submissions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FormEditor,
});

const TYPES: FormField["type"][] = ["text", "email", "textarea", "tel"];

function FormEditor() {
  const { siteId, formId } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(getForm);
  const saveFn = useServerFn(saveForm);

  const formQuery = useQuery({
    queryKey: ["form", formId],
    queryFn: () => getFn({ data: { id: formId } }),
  });

  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [fields, setFields] = useState<FormField[]>([]);
  const [submitLabel, setSubmitLabel] = useState("Send");
  const [successMessage, setSuccessMessage] = useState("");
  const [notifyEmail, setNotifyEmail] = useState("");

  useEffect(() => {
    if (!formQuery.data) return;
    const f = formQuery.data.form;
    setName(f.name);
    setKey(f.key ?? "");
    setFields(f.schema?.fields ?? []);
    setSubmitLabel(f.settings?.submitLabel ?? "Send");
    setSuccessMessage(f.settings?.successMessage ?? "");
    setNotifyEmail(f.settings?.notifyEmail ?? "");
  }, [formQuery.data]);

  const saveMut = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          id: formId,
          name,
          key: key || undefined,
          fields,
          settings: {
            submitLabel,
            successMessage,
            notifyEmail: notifyEmail || null,
          },
        },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["form", formId] });
      qc.invalidateQueries({ queryKey: ["forms", siteId] });
    },
  });

  const updateField = (idx: number, patch: Partial<FormField>) => {
    setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
  };
  const removeField = (idx: number) => setFields((prev) => prev.filter((_, i) => i !== idx));
  const addField = () =>
    setFields((prev) => [
      ...prev,
      { key: `field_${prev.length + 1}`, label: "New field", type: "text", required: false },
    ]);
  const move = (idx: number, dir: -1 | 1) =>
    setFields((prev) => {
      const next = prev.slice();
      const j = idx + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[idx], next[j]] = [next[j], next[idx]];
      return next;
    });

  if (formQuery.isLoading) {
    return <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><div className="h-[32rem] animate-pulse rounded-lg border bg-card" aria-label="Loading form editor" /></div>;
  }
  if (formQuery.error) {
    return <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6"><p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(formQuery.error as Error).message}</p></div>;
  }

  const site = formQuery.data?.site;
  const shareUrl = site && key ? `/s/${site.slug}/f/${key}` : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Button asChild variant="ghost" size="sm" className="mb-5 -ml-3 text-muted-foreground">
        <Link to="/sites/$siteId/forms" params={{ siteId }}><ArrowLeft />All forms</Link>
      </Button>

      <PageHeader
        title="Edit form"
        description="Add the information you need and choose what visitors see after submitting."
        actions={
          <>
            {shareUrl ? <Button asChild variant="outline"><a href={shareUrl} target="_blank" rel="noreferrer">View form<ExternalLink /></a></Button> : null}
            <Button asChild variant="outline"><Link to="/sites/$siteId/forms/$formId/submissions" params={{ siteId, formId }}><Inbox />Inbox</Link></Button>
            <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending}>{saveMut.isPending ? "Saving…" : "Save form"}</Button>
          </>
        }
      />

      {saveMut.error ? <p role="alert" className="mb-6 rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">{(saveMut.error as Error).message}</p> : null}
      {saveMut.isSuccess ? <p role="status" className="mb-6 rounded-lg border border-success/25 bg-success/5 p-4 text-sm text-success">Your form changes are saved.</p> : null}

      <div className="space-y-6">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-5 text-sm font-semibold">Form details</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="form-name">Form name</Label>
              <Input id="form-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="form-key">Form address</Label>
              <Input id="form-key" value={key} onChange={(e) => setKey(e.target.value)} pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$" className="font-mono" />
              <p className="text-xs text-muted-foreground">Use lowercase letters, numbers, and dashes.</p>
            </div>
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Form fields</h2>
              <p className="mt-1 text-xs text-muted-foreground">Arrange fields in the order visitors should complete them.</p>
            </div>
            <Button variant="outline" size="sm" onClick={addField}><Plus />Add field</Button>
          </div>
          <div className="space-y-3">
            {fields.length === 0 ? (
              <div className="rounded-md border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No fields yet. Add your first field to start building the form.</div>
            ) : null}
            {fields.map((field, idx) => (
              <div key={idx} className="rounded-md border bg-background p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-muted-foreground">Field {idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => move(idx, -1)} disabled={idx === 0} aria-label={`Move field ${idx + 1} up`}><ArrowUp /></Button>
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => move(idx, 1)} disabled={idx === fields.length - 1} aria-label={`Move field ${idx + 1} down`}><ArrowDown /></Button>
                    <Button variant="ghost" size="icon" className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => removeField(idx)} aria-label={`Remove field ${idx + 1}`}><Trash2 /></Button>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`field-label-${idx}`}>Label</Label>
                    <Input id={`field-label-${idx}`} value={field.label} onChange={(e) => updateField(idx, { label: e.target.value })} placeholder="Your name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`field-key-${idx}`}>Field key</Label>
                    <Input id={`field-key-${idx}`} value={field.key} onChange={(e) => updateField(idx, { key: e.target.value })} placeholder="field_key" className="font-mono" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`field-type-${idx}`}>Input type</Label>
                    <NativeSelect id={`field-type-${idx}`} value={field.type} onChange={(e) => updateField(idx, { type: e.target.value as FormField["type"] })}>
                      {TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                    </NativeSelect>
                  </div>
                  <div className="flex items-end pb-2">
                    <div className="flex items-center gap-2">
                      <Checkbox id={`field-required-${idx}`} checked={!!field.required} onCheckedChange={(checked) => updateField(idx, { required: checked === true })} />
                      <Label htmlFor={`field-required-${idx}`} className="font-normal">Required field</Label>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-5 text-sm font-semibold">Submission settings</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="form-submit-label">Submit button label</Label>
              <Input id="form-submit-label" value={submitLabel} onChange={(e) => setSubmitLabel(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="form-notify-email">Notification email</Label>
              <Input id="form-notify-email" value={notifyEmail} onChange={(e) => setNotifyEmail(e.target.value)} type="email" placeholder="you@example.com" />
              <p className="text-xs text-muted-foreground">Used by email actions when connected.</p>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="form-success-message">Success message</Label>
              <Textarea id="form-success-message" value={successMessage} onChange={(e) => setSuccessMessage(e.target.value)} rows={3} placeholder="Thanks — we’ll be in touch soon." />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
