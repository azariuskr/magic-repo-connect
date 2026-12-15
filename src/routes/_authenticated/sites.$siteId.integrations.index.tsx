import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Globe2, KeyRound, Mail, Plug, Plus, Trash2, Webhook, X } from "lucide-react";
import {
  PROVIDER_KEYS,
  PROVIDER_META,
  type IntegrationAccountSummary,
  type ProviderKey,
  createAccount,
  deleteAccount,
  listAccounts,
  testAccount,
  updateAccount,
} from "@/lib/integrations.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/sites/$siteId/integrations/")({
  head: () => ({
    meta: [
      { title: "Integrations — Sitebuilder" },
      { name: "description", content: "Connect webhooks, email, and external services to your website." },
      { property: "og:title", content: "Website integrations in Sitebuilder" },
      { property: "og:description", content: "Connect and test external services with securely stored credentials." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: IntegrationsIndex,
});

const providerIcons = { webhook: Webhook, email_resend: Mail, http_generic: Globe2 };

function IntegrationsIndex() {
  const { siteId } = Route.useParams();
  const qc = useQueryClient();
  const listFn = useServerFn(listAccounts);
  const createFn = useServerFn(createAccount);
  const deleteFn = useServerFn(deleteAccount);

  const accountsQuery = useQuery({ queryKey: ["integrations", siteId], queryFn: () => listFn({ data: { siteId } }) });
  const [creating, setCreating] = useState<ProviderKey | null>(null);
  const deleteMut = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["integrations", siteId] }),
  });
  const accounts = accountsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title="Integrations" description="Connect external services to power workflow steps and notifications." />

      <section aria-labelledby="add-integration-heading">
        <h2 id="add-integration-heading" className="mb-3 text-sm font-semibold">Add an integration</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {PROVIDER_KEYS.map((providerKey) => {
            const Icon = providerIcons[providerKey] ?? Plug;
            return (
              <button
                key={providerKey}
                onClick={() => setCreating(creating === providerKey ? null : providerKey)}
                aria-pressed={creating === providerKey}
                className="rounded-lg border bg-card p-5 text-left transition-colors hover:border-primary/40 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-9 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><Icon className="size-4" strokeWidth={1.8} aria-hidden="true" /></span>
                <span className="mt-4 block text-sm font-medium">{PROVIDER_META[providerKey].label}</span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">{PROVIDER_META[providerKey].description}</span>
                <span className="mt-4 flex items-center gap-1.5 text-xs font-medium text-primary"><Plus className="size-3.5" aria-hidden="true" />Connect</span>
              </button>
            );
          })}
        </div>
      </section>

      {creating ? (
        <NewAccountForm
          siteId={siteId}
          providerKey={creating}
          onCancel={() => setCreating(null)}
          onCreated={() => { setCreating(null); qc.invalidateQueries({ queryKey: ["integrations", siteId] }); }}
          createFn={(input) => createFn({ data: input })}
        />
      ) : null}

      <section className="mt-10" aria-labelledby="connected-accounts-heading">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="connected-accounts-heading" className="text-sm font-semibold">Connected accounts</h2>
          {accounts.length > 0 ? <span className="text-xs text-muted-foreground">{accounts.length} connected</span> : null}
        </div>
        {accountsQuery.isLoading ? (
          <div className="h-52 animate-pulse rounded-lg border bg-card" aria-label="Loading integrations" />
        ) : accountsQuery.error ? (
          <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(accountsQuery.error as Error).message}</p>
        ) : accounts.length === 0 ? (
          <EmptyState icon={Plug} title="No integrations connected" description="Choose a service above to add its settings and securely store its credentials." />
        ) : (
          <ul className="space-y-3">{accounts.map((account) => <AccountRow key={account.id} acc={account} onDelete={() => deleteMut.mutate(account.id)} />)}</ul>
        )}
        {deleteMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(deleteMut.error as Error).message}</p> : null}
      </section>
    </div>
  );
}

function NewAccountForm({
  siteId,
  providerKey,
  onCancel,
  onCreated,
  createFn,
}: {
  siteId: string;
  providerKey: ProviderKey;
  onCancel: () => void;
  onCreated: () => void;
  createFn: (input: { siteId: string; providerKey: ProviderKey; name: string; settings: Record<string, string>; credentials: Record<string, string> }) => Promise<{ id: string }>;
}) {
  const meta = PROVIDER_META[providerKey];
  const [name, setName] = useState(meta.label);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [creds, setCreds] = useState<Record<string, string>>({});
  const createMut = useMutation({
    mutationFn: () => createFn({ siteId, providerKey, name: name.trim(), settings, credentials: creds }),
    onSuccess: () => onCreated(),
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(); }} className="mt-4 rounded-lg border bg-card p-5">
      <div className="mb-5 flex items-center justify-between gap-3 border-b pb-4">
        <div><h3 className="text-sm font-semibold">Connect {meta.label}</h3><p className="mt-1 text-xs text-muted-foreground">Credentials are encrypted and never returned to your browser.</p></div>
        <Button type="button" variant="ghost" size="icon" onClick={onCancel} aria-label="Close integration form"><X /></Button>
      </div>
      <div className="grid gap-5">
        <div className="space-y-2"><Label htmlFor="integration-name">Display name</Label><Input id="integration-name" required value={name} onChange={(e) => setName(e.target.value)} /></div>
        {meta.settingsFields.map((field) => (
          <div key={field.key} className="space-y-2"><Label htmlFor={`setting-${field.key}`}>{field.label}</Label><Input id={`setting-${field.key}`} required={field.required} placeholder={field.placeholder} value={settings[field.key] ?? ""} onChange={(e) => setSettings((current) => ({ ...current, [field.key]: e.target.value }))} className="font-mono" /></div>
        ))}
        {meta.credentialsFields.map((field) => (
          <div key={field.key} className="space-y-2"><Label htmlFor={`credential-${field.key}`}>{field.label}</Label><Input id={`credential-${field.key}`} required={field.required} type="password" autoComplete="new-password" placeholder={field.placeholder} value={creds[field.key] ?? ""} onChange={(e) => setCreds((current) => ({ ...current, [field.key]: e.target.value }))} className="font-mono" /></div>
        ))}
      </div>
      {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
      <div className="mt-5 flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button><Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Connecting…" : "Connect integration"}</Button></div>
    </form>
  );
}

function AccountRow({ acc, onDelete }: { acc: IntegrationAccountSummary; onDelete: () => void }) {
  const meta = PROVIDER_META[acc.providerKey];
  const qc = useQueryClient();
  const testFn = useServerFn(testAccount);
  const updateFn = useServerFn(updateAccount);
  const [editingCred, setEditingCred] = useState(false);
  const [creds, setCreds] = useState<Record<string, string>>({});
  const testMut = useMutation({ mutationFn: () => testFn({ data: { id: acc.id } }) });
  const updateMut = useMutation({
    mutationFn: () => updateFn({ data: { id: acc.id, credentials: creds } }),
    onSuccess: () => { setEditingCred(false); setCreds({}); qc.invalidateQueries({ queryKey: ["integrations"] }); },
  });

  return (
    <li className="rounded-lg border bg-card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-medium">{acc.name}</h3><Badge variant="secondary">{meta.label}</Badge><Badge variant={acc.status === "active" ? "success" : "secondary"}>{acc.status}</Badge></div>
          <p className="mt-2 break-words text-xs leading-5 text-muted-foreground">{Object.entries(acc.settings).map(([key, value]) => `${key}: ${value}`).join(" · ") || "No additional settings"}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><KeyRound className="size-3.5" aria-hidden="true" />{acc.hasCredentials ? "Credentials stored securely" : "No credentials stored"}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => testMut.mutate()} disabled={testMut.isPending}>{testMut.isPending ? "Testing…" : "Test connection"}</Button>
          <Button variant="outline" size="sm" onClick={() => setEditingCred((value) => !value)}>{editingCred ? "Close" : "Update credentials"}</Button>
          <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => { if (confirm(`Delete integration "${acc.name}"?`)) onDelete(); }}><Trash2 />Delete</Button>
        </div>
      </div>
      {testMut.data ? <p role="status" className={`mt-4 rounded-md border px-3 py-2 text-xs ${testMut.data.ok ? "border-success/25 bg-success/5 text-success" : "border-destructive/25 bg-destructive/5 text-destructive"}`}>{testMut.data.ok ? "Connection successful · " : "Connection failed · "}{testMut.data.detail}</p> : null}
      {testMut.error ? <p role="alert" className="mt-4 text-xs text-destructive">{(testMut.error as Error).message}</p> : null}
      {editingCred ? (
        <div className="mt-5 rounded-md border bg-background p-4">
          <h4 className="text-xs font-medium">Replace stored credentials</h4>
          <div className="mt-4 grid gap-4">
            {meta.credentialsFields.map((field) => <div key={field.key} className="space-y-2"><Label htmlFor={`${acc.id}-${field.key}`}>{field.label}</Label><Input id={`${acc.id}-${field.key}`} type="password" autoComplete="new-password" placeholder={field.placeholder} value={creds[field.key] ?? ""} onChange={(e) => setCreds((current) => ({ ...current, [field.key]: e.target.value }))} className="font-mono" /></div>)}
          </div>
          {updateMut.error ? <p role="alert" className="mt-3 text-xs text-destructive">{(updateMut.error as Error).message}</p> : null}
          <Button className="mt-4" size="sm" onClick={() => updateMut.mutate()} disabled={updateMut.isPending || Object.keys(creds).length === 0}>{updateMut.isPending ? "Saving…" : "Save credentials"}</Button>
        </div>
      ) : null}
    </li>
  );
}
