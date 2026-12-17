import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, FilePlus2, FileText, Plus, X } from "lucide-react";
import { getSite } from "@/lib/sites.functions";
import { createPage, deletePage, listPages } from "@/lib/pages.functions";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/sites/$siteId/pages/")({
  head: () => ({ meta: [
    { title: "Pages — Sitebuilder" },
    { name: "description", content: "Create, edit, publish, and organize the pages on your website." },
    { property: "og:title", content: "Website pages in Sitebuilder" },
    { property: "og:description", content: "Manage every page on your website." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PagesIndex,
});

function PagesIndex() {
  const { siteId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getSiteFn = useServerFn(getSite);
  const listFn = useServerFn(listPages);
  const createFn = useServerFn(createPage);
  const deleteFn = useServerFn(deletePage);
  const siteQuery = useQuery({ queryKey: ["site", siteId], queryFn: () => getSiteFn({ data: { id: siteId } }) });
  const pagesQuery = useQuery({ queryKey: ["pages", siteId], queryFn: () => listFn({ data: { siteId } }) });
  const createMut = useMutation({
    mutationFn: (input: { title: string; path: string }) => createFn({ data: { siteId, ...input } }),
    onSuccess: (page) => {
      qc.invalidateQueries({ queryKey: ["pages", siteId] });
      navigate({ to: "/sites/$siteId/pages/$pageId/edit", params: { siteId, pageId: page.id } });
    },
  });
  const deleteMut = useMutation({ mutationFn: (id: string) => deleteFn({ data: { id } }), onSuccess: () => qc.invalidateQueries({ queryKey: ["pages", siteId] }) });
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [path, setPath] = useState("");
  const site = siteQuery.data;
  const pages = pagesQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title={site?.name ? `${site.name} pages` : "Pages"}
        description="Each page has its own content, address, and publishing status."
        actions={<>
          {site ? <Button asChild variant="outline"><a href={`/s/${site.slug}`} target="_blank" rel="noreferrer">View live<ExternalLink /></a></Button> : null}
          <Button onClick={() => setOpen((value) => !value)}>{open ? <X /> : <Plus />}{open ? "Cancel" : "New page"}</Button>
        </>}
      />

      {open ? (
        <form onSubmit={(event) => { event.preventDefault(); createMut.mutate({ title, path }); }} className="mb-8 rounded-lg border bg-card p-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="page-title">Page title</Label><Input id="page-title" autoFocus required placeholder="Page title (e.g. About)" value={title} onChange={(event) => setTitle(event.target.value)} /></div>
            <div className="space-y-2"><Label htmlFor="page-path">Page path</Label><Input id="page-path" required placeholder="/about" pattern={"^/[a-z0-9/\\-]*$"} value={path} onChange={(event) => setPath(event.target.value)} className="font-mono" /><p className="text-xs text-muted-foreground">For example, /about or /services.</p></div>
          </div>
          {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
          <div className="mt-5 flex justify-end border-t pt-4"><Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creating…" : "Create"}<FilePlus2 /></Button></div>
        </form>
      ) : null}

      {pagesQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-lg border bg-card" aria-label="Loading pages" />
      ) : pagesQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(pagesQuery.error as Error).message}</div>
      ) : pages.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card/50 px-6 py-16 text-center">
          <FileText className="mx-auto size-6 text-muted-foreground" strokeWidth={1.6} />
          <h2 className="mt-4 font-semibold">No pages yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">Create a page to start building your website.</p>
          <Button className="mt-5" onClick={() => setOpen(true)}><Plus />New page</Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[620px] text-sm">
            <thead className="border-b bg-muted/35 text-left text-xs font-medium text-muted-foreground">
              <tr><th scope="col" className="px-4 py-3">Title</th><th scope="col" className="px-4 py-3">Path</th><th scope="col" className="px-4 py-3">Status</th><th scope="col" className="relative px-4 py-3"><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {pages.map((page) => (
                <tr key={page.id} className="border-b transition-colors last:border-0 hover:bg-muted/25">
                  <td className="px-4 py-3.5 font-medium"><div className="flex items-center gap-2">{page.title}{page.isHome ? <Badge variant="outline" className="text-[11px]">Home</Badge> : null}</div></td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">{page.path}</td>
                  <td className="px-4 py-3.5"><Badge variant={page.publishedAt ? "success" : "warning"}>{page.publishedAt ? "Published" : "Draft"}</Badge></td>
                  <td className="px-4 py-3.5"><div className="flex justify-end gap-2">
                    <Button asChild size="sm" variant="outline"><Link to="/sites/$siteId/pages/$pageId/edit" params={{ siteId, pageId: page.id }}>Edit</Link></Button>
                    {!page.isHome ? <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => { if (confirm(`Delete page "${page.title}"?`)) deleteMut.mutate(page.id); }}>Delete</Button> : null}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
