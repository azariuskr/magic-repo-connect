import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowRight, Globe2, Plus, X } from "lucide-react";
import { listSites, createSite } from "@/lib/sites.functions";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({ meta: [
    { title: "Your sites — Sitebuilder" },
    { name: "description", content: "Manage, edit, and publish your websites from your Sitebuilder workspace." },
    { property: "og:title", content: "Your Sitebuilder sites" },
    { property: "og:description", content: "Your websites, all in one place." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Dashboard,
});

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}

function Dashboard() {
  const list = useServerFn(listSites);
  const create = useServerFn(createSite);
  const navigate = useNavigate();
  const sitesQuery = useQuery({ queryKey: ["sites"], queryFn: () => list() });
  const createMut = useMutation({
    mutationFn: (input: { name: string; slug: string }) => create({ data: input }),
    onSuccess: (site) => navigate({ to: "/sites/$siteId/pages", params: { siteId: site.id } }),
  });
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Your sites"
        description="Open a site to edit its content, or create a new one."
        actions={<Button onClick={() => setOpen((value) => !value)}>{open ? <X /> : <Plus />}{open ? "Cancel" : "New site"}</Button>}
      />

      {open ? (
        <form
          onSubmit={(event) => { event.preventDefault(); createMut.mutate({ name, slug }); }}
          className="mb-8 rounded-lg border bg-card p-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="site-name">Site name</Label>
              <Input id="site-name" autoFocus required placeholder="Site name" value={name} onChange={(event) => { setName(event.target.value); if (!slugTouched) setSlug(slugify(event.target.value)); }} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="site-slug">Public address</Label>
              <div className="flex items-center rounded-md border border-input bg-background focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
                <span className="border-r px-3 text-sm text-muted-foreground">/s/</span>
                <input id="site-slug" required placeholder="slug (lowercase, dashes)" pattern={"[a-z0-9\\-]{2,64}"} value={slug} onChange={(event) => { setSlugTouched(true); setSlug(event.target.value); }} className="h-10 min-w-0 flex-1 rounded-r-md bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground/75" />
              </div>
              <p className="text-xs text-muted-foreground">Use lowercase letters, numbers, and dashes.</p>
            </div>
          </div>
          {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
          <div className="mt-5 flex justify-end border-t pt-4">
            <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creating…" : "Create"}<ArrowRight /></Button>
          </div>
        </form>
      ) : null}

      {sitesQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading sites">
          {[1, 2, 3].map((item) => <div key={item} className="h-40 animate-pulse rounded-lg border bg-card" />)}
        </div>
      ) : sitesQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(sitesQuery.error as Error).message}</div>
      ) : sitesQuery.data?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sitesQuery.data.map((site) => (
            <Link key={site.id} to="/sites/$siteId/pages" params={{ siteId: site.id }} className="group flex min-h-40 flex-col rounded-lg border bg-card p-5 transition-colors hover:border-primary/35 hover:bg-accent/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-9 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><Globe2 className="size-4" strokeWidth={1.8} /></span>
                <Badge variant={site.publishedAt ? "success" : "secondary"}>{site.publishedAt ? "Published" : "Draft"}</Badge>
              </div>
              <h2 className="mt-5 font-semibold tracking-tight">{site.name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">/s/{site.slug}</p>
              <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                <span className="text-xs text-muted-foreground">Updated {new Date(site.updatedAt).toLocaleDateString()}</span>
                <ArrowRight className="size-4 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed bg-card/50 px-6 py-16 text-center">
          <Globe2 className="mx-auto size-6 text-muted-foreground" strokeWidth={1.6} />
          <h2 className="mt-4 font-semibold">Create your first website</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Start with a name and public address. You can add pages and content next.</p>
          <Button className="mt-5" onClick={() => setOpen(true)}><Plus />New site</Button>
        </div>
      )}
    </div>
  );
}
