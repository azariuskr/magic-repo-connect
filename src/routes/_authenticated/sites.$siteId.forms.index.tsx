import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, FormInput, Plus, X } from "lucide-react";
import { getSite } from "@/lib/sites.functions";
import { createForm, deleteForm, listForms } from "@/lib/forms.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/sites/$siteId/forms/")({
  head: () => ({
    meta: [
      { title: "Forms — Sitebuilder" },
      { name: "description", content: "Build website forms and review visitor submissions." },
      { property: "og:title", content: "Forms in Sitebuilder" },
      { property: "og:description", content: "Create contact and lead forms for your website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FormsIndex,
});

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

function FormsIndex() {
  const { siteId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getSiteFn = useServerFn(getSite);
  const listFn = useServerFn(listForms);
  const createFn = useServerFn(createForm);
  const deleteFn = useServerFn(deleteForm);

  const siteQuery = useQuery({ queryKey: ["site", siteId], queryFn: () => getSiteFn({ data: { id: siteId } }) });
  const formsQuery = useQuery({ queryKey: ["forms", siteId], queryFn: () => listFn({ data: { siteId } }) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["forms", siteId] });
  const createMut = useMutation({
    mutationFn: (input: { name: string; key: string }) => createFn({ data: { siteId, ...input } }),
    onSuccess: (form) => {
      invalidate();
      navigate({ to: "/sites/$siteId/forms/$formId/edit", params: { siteId, formId: form.id } });
    },
  });
  const deleteMut = useMutation({ mutationFn: (id: string) => deleteFn({ data: { id } }), onSuccess: invalidate });

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [keyTouched, setKeyTouched] = useState(false);
  const site = siteQuery.data;
  const forms = formsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Forms"
        description="Create contact and lead forms, then review the responses in your inbox."
        actions={<Button onClick={() => setOpen((value) => !value)}>{open ? <X /> : <Plus />}{open ? "Cancel" : "New form"}</Button>}
      />

      {open ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createMut.mutate({ name, key: key || slugify(name) });
          }}
          className="mb-8 rounded-lg border bg-card p-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="form-name">Form name</Label>
              <Input
                id="form-name"
                autoFocus
                required
                placeholder="Form name (e.g. Contact)"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!keyTouched) setKey(slugify(event.target.value));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="form-key">Form address</Label>
              <Input
                id="form-key"
                required
                placeholder="contact"
                value={key}
                onChange={(event) => { setKeyTouched(true); setKey(event.target.value); }}
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">Visitors will see this at /f/{key || "contact"}.</p>
            </div>
          </div>
          {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
          <div className="mt-5 flex justify-end border-t pt-4">
            <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creating…" : "Create form"}</Button>
          </div>
        </form>
      ) : null}

      {formsQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-lg border bg-card" aria-label="Loading forms" />
      ) : formsQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">
          {(formsQuery.error as Error).message}
        </div>
      ) : forms.length === 0 ? (
        <EmptyState
          icon={FormInput}
          title="No forms yet"
          description="Add a contact form to start collecting messages from your website visitors."
          action={<Button onClick={() => setOpen(true)}><Plus />New form</Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b bg-muted/35 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Address</th>
                <th scope="col" className="px-4 py-3">Submissions</th>
                <th scope="col" className="relative px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {forms.map((form) => (
                <tr key={form.id} className="border-b transition-colors last:border-0 hover:bg-muted/25">
                  <td className="px-4 py-3.5 font-medium">{form.name}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                    {form.key ? `/f/${form.key}` : "No public address"}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span>{form.submissionCount}</span>
                      {form.unreadCount > 0 ? <Badge variant="secondary">{form.unreadCount} new</Badge> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      {site && form.key ? (
                        <Button asChild size="sm" variant="ghost">
                          <a href={`/s/${site.slug}/f/${form.key}`} target="_blank" rel="noreferrer" aria-label={`View ${form.name}`}>
                            <ExternalLink />
                          </a>
                        </Button>
                      ) : null}
                      <Button asChild size="sm" variant="outline">
                        <Link to="/sites/$siteId/forms/$formId/submissions" params={{ siteId, formId: form.id }}>Inbox</Link>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link to="/sites/$siteId/forms/$formId/edit" params={{ siteId, formId: form.id }}>Edit</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => { if (confirm(`Delete form "${form.name}"?`)) deleteMut.mutate(form.id); }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
