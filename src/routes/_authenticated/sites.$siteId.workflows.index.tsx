import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ListPlus, Plus, Trash2, Webhook, Workflow, X } from "lucide-react";
import { listAccounts } from "@/lib/integrations.functions";
import {
  KNOWN_EVENT_TYPES,
  createWorkflow,
  deleteWorkflow,
  getWorkflow,
  listWorkflows,
  listWorkflowRuns,
  saveWorkflow,
  type KnownEventType,
} from "@/lib/workflows.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

export const Route = createFileRoute("/_authenticated/sites/$siteId/workflows/")({
  head: () => ({
    meta: [
      { title: "Workflows — Sitebuilder" },
      { name: "description", content: "Automate website actions when orders, forms, or blog events happen." },
      { property: "og:title", content: "Website workflows in Sitebuilder" },
      { property: "og:description", content: "Create automatic steps for important website events and review their runs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkflowsIndex,
});

type Step =
  | { id: string; type: "webhook"; url: string; method?: "POST" | "GET" }
  | { id: string; type: "log"; message: string }
  | {
      id: string;
      type: "integration_call";
      accountId: string;
      to?: string;
      subject?: string;
      text?: string;
      path?: string;
      method?: "GET" | "POST" | "PUT" | "DELETE";
    };

const EVENT_LABELS: Record<KnownEventType, string> = {
  "order.created": "Order placed",
  "form.submitted": "Form submitted",
  "blog.post.published": "Blog post published",
};

function newStepId() {
  return `s_${Math.random().toString(36).slice(2, 9)}`;
}

function WorkflowsIndex() {
  const { siteId } = Route.useParams();
  const qc = useQueryClient();
  const listFn = useServerFn(listWorkflows);
  const createFn = useServerFn(createWorkflow);
  const deleteFn = useServerFn(deleteWorkflow);

  const listQuery = useQuery({
    queryKey: ["workflows", siteId],
    queryFn: () => listFn({ data: { siteId } }),
  });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEvent, setNewEvent] = useState<KnownEventType>("order.created");

  const createMut = useMutation({
    mutationFn: (input: { name: string; eventType: KnownEventType }) => createFn({ data: { siteId, ...input } }),
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["workflows", siteId] });
      setCreating(false);
      setNewName("");
      setSelectedId(r.id);
    },
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workflows", siteId] });
      setSelectedId(null);
    },
  });

  const list = listQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Workflows"
        description="Run steps automatically when something happens on your website."
        actions={<Button onClick={() => setCreating((value) => !value)}>{creating ? <X /> : <Plus />}{creating ? "Cancel" : "New workflow"}</Button>}
      />

      {creating ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            createMut.mutate({ name: newName.trim(), eventType: newEvent });
          }}
          className="mb-8 rounded-lg border bg-card p-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="workflow-name">Workflow name</Label>
              <Input id="workflow-name" autoFocus required placeholder="Notify me about new orders" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workflow-event">Trigger</Label>
              <NativeSelect id="workflow-event" value={newEvent} onChange={(e) => setNewEvent(e.target.value as KnownEventType)}>
                {KNOWN_EVENT_TYPES.map((type) => <option key={type} value={type}>When {EVENT_LABELS[type].toLowerCase()}</option>)}
              </NativeSelect>
            </div>
          </div>
          {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
          <div className="mt-5 flex justify-end border-t pt-4">
            <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creating…" : "Create workflow"}</Button>
          </div>
        </form>
      ) : null}

      {listQuery.isLoading ? (
        <div className="h-72 animate-pulse rounded-lg border bg-card" aria-label="Loading workflows" />
      ) : listQuery.error ? (
        <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(listQuery.error as Error).message}</p>
      ) : list.length === 0 ? (
        <EmptyState icon={Workflow} title="No workflows yet" description="Create a workflow to respond automatically when someone places an order, submits a form, or publishes a post." action={<Button onClick={() => setCreating(true)}><Plus />New workflow</Button>} />
      ) : (
        <div className="grid items-start gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-lg border bg-card" aria-label="Your workflows">
            <div className="border-b bg-muted/35 px-4 py-3 text-xs font-medium text-muted-foreground">{list.length} workflow{list.length === 1 ? "" : "s"}</div>
            <ul>
              {list.map((workflow) => (
                <li key={workflow.id} className="border-b last:border-0">
                  <button
                    onClick={() => setSelectedId(workflow.id)}
                    aria-pressed={selectedId === workflow.id}
                    className={`flex w-full flex-col items-start gap-2 px-4 py-4 text-left transition-colors hover:bg-accent/40 ${selectedId === workflow.id ? "bg-accent/60" : ""}`}
                  >
                    <span className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{workflow.name}</span>
                      <Badge variant={workflow.status === "active" ? "success" : "secondary"}>{workflow.status}</Badge>
                    </span>
                    <span className="text-xs leading-5 text-muted-foreground">
                      {workflow.eventType ? EVENT_LABELS[workflow.eventType as KnownEventType] ?? workflow.eventType : "No trigger"}<br />
                      {workflow.stepCount} step{workflow.stepCount === 1 ? "" : "s"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <section className="min-w-0 rounded-lg border bg-card p-5 sm:p-6">
            {selectedId ? (
              <WorkflowEditor key={selectedId} siteId={siteId} workflowId={selectedId} onDeleted={() => deleteMut.mutate(selectedId)} />
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center text-center">
                <ListPlus className="size-6 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
                <h2 className="mt-4 text-sm font-semibold">Choose a workflow</h2>
                <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">Select a workflow to edit its trigger, steps, and recent runs.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function WorkflowEditor({ siteId, workflowId, onDeleted }: { siteId: string; workflowId: string; onDeleted: () => void }) {
  const qc = useQueryClient();
  const getFn = useServerFn(getWorkflow);
  const saveFn = useServerFn(saveWorkflow);
  const runsFn = useServerFn(listWorkflowRuns);
  const accountsFn = useServerFn(listAccounts);

  const q = useQuery({ queryKey: ["workflow", workflowId], queryFn: () => getFn({ data: { id: workflowId } }) });
  const runsQuery = useQuery({ queryKey: ["workflow-runs", workflowId], queryFn: () => runsFn({ data: { workflowId } }), refetchInterval: 5000 });
  const accountsQuery = useQuery({ queryKey: ["integrations", siteId], queryFn: () => accountsFn({ data: { siteId } }) });
  const accounts = accountsQuery.data ?? [];

  const [name, setName] = useState("");
  const [status, setStatus] = useState<"draft" | "active" | "paused">("draft");
  const [eventType, setEventType] = useState<KnownEventType>("order.created");
  const [steps, setSteps] = useState<Step[]>([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!q.data) return;
    setName(q.data.name);
    setStatus(q.data.status as "draft" | "active" | "paused");
    setEventType(q.data.eventType as KnownEventType);
    setSteps(q.data.steps as Step[]);
    setDirty(false);
  }, [q.data]);

  const saveMut = useMutation({
    mutationFn: () => saveFn({ data: { id: workflowId, name, status, eventType, graph: { nodes: steps, edges: [] } } }),
    onSuccess: () => {
      setDirty(false);
      qc.invalidateQueries({ queryKey: ["workflows"] });
      qc.invalidateQueries({ queryKey: ["workflow", workflowId] });
    },
  });

  const mark = <T,>(fn: (value: T) => void) => (value: T) => { fn(value); setDirty(true); };
  const addStep = (type: Step["type"]) => {
    const next: Step = type === "webhook"
      ? { id: newStepId(), type: "webhook", url: "", method: "POST" }
      : type === "log"
        ? { id: newStepId(), type: "log", message: "" }
        : { id: newStepId(), type: "integration_call", accountId: accounts[0]?.id ?? "" };
    setSteps((current) => [...current, next]);
    setDirty(true);
  };
  const updateStep = (id: string, patch: Partial<Step>) => {
    setSteps((current) => current.map((step) => step.id === id ? ({ ...step, ...patch } as Step) : step));
    setDirty(true);
  };
  const removeStep = (id: string) => {
    setSteps((current) => current.filter((step) => step.id !== id));
    setDirty(true);
  };

  const runs = runsQuery.data ?? [];
  const canPublish = useMemo(() => steps.length > 0, [steps]);

  if (q.isLoading) return <div className="h-72 animate-pulse rounded-md bg-muted/40" aria-label="Loading workflow" />;
  if (q.error) return <p role="alert" className="text-sm text-destructive">{(q.error as Error).message}</p>;

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <Label htmlFor="selected-workflow-name">Workflow name</Label>
          <Input id="selected-workflow-name" value={name} onChange={(e) => mark(setName)(e.target.value)} className="text-base font-semibold" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => saveMut.mutate()} disabled={!dirty || saveMut.isPending}>{saveMut.isPending ? "Saving…" : dirty ? "Save changes" : "Saved"}</Button>
          <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => { if (confirm("Delete this workflow?")) onDeleted(); }}><Trash2 />Delete</Button>
        </div>
      </div>
      {saveMut.error ? <p role="alert" className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{(saveMut.error as Error).message}</p> : null}

      <div className="grid gap-5 rounded-md border bg-background p-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="selected-workflow-trigger">Trigger</Label>
          <NativeSelect id="selected-workflow-trigger" value={eventType} onChange={(e) => mark(setEventType)(e.target.value as KnownEventType)}>
            {KNOWN_EVENT_TYPES.map((type) => <option key={type} value={type}>When {EVENT_LABELS[type].toLowerCase()}</option>)}
          </NativeSelect>
        </div>
        <div className="space-y-2">
          <Label htmlFor="selected-workflow-status">Status</Label>
          <NativeSelect id="selected-workflow-status" value={status} onChange={(e) => mark(setStatus)(e.target.value as typeof status)}>
            <option value="draft">Draft</option>
            <option value="active" disabled={!canPublish}>Active{!canPublish ? " — add a step first" : ""}</option>
            <option value="paused">Paused</option>
          </NativeSelect>
        </div>
      </div>

      <section>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold">Steps</h2>
            <p className="mt-1 text-xs text-muted-foreground">Steps run in order after the trigger.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => addStep("webhook")}><Webhook />Webhook</Button>
            <Button variant="outline" size="sm" onClick={() => addStep("log")}><Plus />Log</Button>
            <Button variant="outline" size="sm" onClick={() => addStep("integration_call")} disabled={accounts.length === 0} title={accounts.length === 0 ? "Connect an integration first" : ""}><Plus />Integration</Button>
          </div>
        </div>
        {steps.length === 0 ? (
          <div className="rounded-md border border-dashed px-5 py-9 text-center text-sm text-muted-foreground">No steps yet. Add a webhook, log entry, or connected integration.</div>
        ) : (
          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step.id} className="rounded-md border bg-background p-4">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-muted-foreground">Step {index + 1} · {step.type === "integration_call" ? "Integration" : step.type}</span>
                  <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => removeStep(step.id)}><Trash2 />Remove</Button>
                </div>
                {step.type === "webhook" ? (
                  <div className="grid gap-4 sm:grid-cols-[7rem_1fr]">
                    <div className="space-y-2"><Label htmlFor={`${step.id}-method`}>Method</Label><NativeSelect id={`${step.id}-method`} value={step.method ?? "POST"} onChange={(e) => updateStep(step.id, { method: e.target.value as "POST" | "GET" })}><option value="POST">POST</option><option value="GET">GET</option></NativeSelect></div>
                    <div className="space-y-2"><Label htmlFor={`${step.id}-url`}>Webhook URL</Label><Input id={`${step.id}-url`} value={step.url} onChange={(e) => updateStep(step.id, { url: e.target.value })} placeholder="https://example.com/webhook" className="font-mono" /></div>
                  </div>
                ) : step.type === "log" ? (
                  <div className="space-y-2"><Label htmlFor={`${step.id}-message`}>Log message</Label><Input id={`${step.id}-message`} value={step.message} onChange={(e) => updateStep(step.id, { message: e.target.value })} placeholder="Message to record server-side" /></div>
                ) : (
                  <div className="grid gap-4">
                    <div className="space-y-2"><Label htmlFor={`${step.id}-account`}>Connected integration</Label><NativeSelect id={`${step.id}-account`} value={step.accountId} onChange={(e) => updateStep(step.id, { accountId: e.target.value })}><option value="">Select an integration…</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.name} ({account.providerKey})</option>)}</NativeSelect></div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2"><Label htmlFor={`${step.id}-to`}>Recipient (optional)</Label><Input id={`${step.id}-to`} value={step.to ?? ""} onChange={(e) => updateStep(step.id, { to: e.target.value })} placeholder="Uses payload.email if blank" /></div>
                      <div className="space-y-2"><Label htmlFor={`${step.id}-subject`}>Subject (optional)</Label><Input id={`${step.id}-subject`} value={step.subject ?? ""} onChange={(e) => updateStep(step.id, { subject: e.target.value })} placeholder="Email subject" /></div>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Recent runs</h2>
        {runs.length === 0 ? <p className="rounded-md border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">No runs recorded yet.</p> : (
          <ul className="divide-y rounded-md border">
            {runs.map((run) => (
              <li key={run.id} className="flex flex-col gap-2 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant={run.status === "success" ? "success" : run.status === "error" ? "destructive" : "warning"}>{run.status}</Badge>
                  <span className="text-muted-foreground">{run.stepCount} step{run.stepCount === 1 ? "" : "s"}</span>
                  {run.error ? <span className="text-destructive">{run.error}</span> : null}
                </span>
                <span className="text-muted-foreground">{new Date(run.startedAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
