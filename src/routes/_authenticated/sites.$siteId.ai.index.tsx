import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Code2, FileText, History, Palette, Sparkles } from "lucide-react";
import { listPages } from "@/lib/pages.functions";
import { applyGeneration, generatePagePatch, generateThemePatch, listGenerations, rejectGeneration, rollbackApplication } from "@/lib/ai.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/sites/$siteId/ai/")({
  head: () => ({
    meta: [
      { title: "AI assistant — Sitebuilder" },
      { name: "description", content: "Generate reviewable page layouts and website themes with AI." },
      { property: "og:title", content: "AI website assistant in Sitebuilder" },
      { property: "og:description", content: "Review, apply, or reject suggested page and theme changes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiIndex,
});

function AiIndex() {
  const { siteId } = Route.useParams();
  const qc = useQueryClient();
  const listPagesFn = useServerFn(listPages);
  const listGenFn = useServerFn(listGenerations);
  const genPageFn = useServerFn(generatePagePatch);
  const genThemeFn = useServerFn(generateThemePatch);
  const applyFn = useServerFn(applyGeneration);
  const rejectFn = useServerFn(rejectGeneration);
  const rollbackFn = useServerFn(rollbackApplication);

  const pagesQ = useQuery({ queryKey: ["pages", siteId], queryFn: () => listPagesFn({ data: { siteId } }) });
  const gensQ = useQuery({ queryKey: ["ai-generations", siteId], queryFn: () => listGenFn({ data: { siteId } }), refetchInterval: 4000 });

  const pages = pagesQ.data ?? [];
  const [pageId, setPageId] = useState<string>("");
  const currentPageId = pageId || pages[0]?.id || "";
  const [pagePrompt, setPagePrompt] = useState("Rewrite this page to be a modern, welcoming landing page.");
  const [themePrompt, setThemePrompt] = useState("Make a warm cafe theme, cream background, espresso brown text.");

  const invalidateGens = () => qc.invalidateQueries({ queryKey: ["ai-generations", siteId] });
  const genPageMut = useMutation({ mutationFn: () => genPageFn({ data: { pageId: currentPageId, prompt: pagePrompt } }), onSuccess: invalidateGens });
  const genThemeMut = useMutation({ mutationFn: () => genThemeFn({ data: { siteId, prompt: themePrompt } }), onSuccess: invalidateGens });
  const applyMut = useMutation({ mutationFn: (id: string) => applyFn({ data: { id } }), onSuccess: () => { invalidateGens(); qc.invalidateQueries({ queryKey: ["site", siteId] }); } });
  const rejectMut = useMutation({ mutationFn: (id: string) => rejectFn({ data: { id } }), onSuccess: invalidateGens });
  const rollbackMut = useMutation({ mutationFn: (genId: string) => rollbackFn({ data: { generationId: genId } }), onSuccess: () => { invalidateGens(); qc.invalidateQueries({ queryKey: ["site", siteId] }); } });
  const gens = gensQ.data ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title="AI assistant" description="Generate page content and themes. Every suggestion needs your approval and can be rolled back." />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="rounded-lg border bg-card p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><FileText className="size-4" strokeWidth={1.8} aria-hidden="true" /></span>
            <div><h2 className="text-sm font-semibold">Generate a page draft</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Suggest a full layout for an existing page using approved blocks.</p></div>
          </div>
          <div className="mt-5 space-y-5">
            <div className="space-y-2"><Label htmlFor="ai-page">Page to rewrite</Label><NativeSelect id="ai-page" value={currentPageId} onChange={(e) => setPageId(e.target.value)} disabled={pagesQ.isLoading || pages.length === 0}>{pages.length === 0 ? <option value="">No pages available</option> : pages.map((page) => <option key={page.id} value={page.id}>{page.title} — {page.path}</option>)}</NativeSelect></div>
            <div className="space-y-2"><Label htmlFor="ai-page-prompt">What should change?</Label><Textarea id="ai-page-prompt" rows={5} value={pagePrompt} onChange={(e) => setPagePrompt(e.target.value)} placeholder="Describe what you want on this page" /></div>
            <Button disabled={!currentPageId || !pagePrompt.trim() || genPageMut.isPending} onClick={() => genPageMut.mutate()}><Sparkles />{genPageMut.isPending ? "Generating…" : "Generate page draft"}</Button>
            {genPageMut.error ? <p role="alert" className="text-sm text-destructive">{(genPageMut.error as Error).message}</p> : null}
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><Palette className="size-4" strokeWidth={1.8} aria-hidden="true" /></span>
            <div><h2 className="text-sm font-semibold">Generate a theme</h2><p className="mt-1 text-xs leading-5 text-muted-foreground">Suggest a coordinated set of colors for the whole website.</p></div>
          </div>
          <div className="mt-5 space-y-5">
            <div className="space-y-2"><Label htmlFor="ai-theme-prompt">Describe the visual style</Label><Textarea id="ai-theme-prompt" rows={5} value={themePrompt} onChange={(e) => setThemePrompt(e.target.value)} placeholder="For example: dark barbershop, coastal, or minimal" /></div>
            <Button disabled={!themePrompt.trim() || genThemeMut.isPending} onClick={() => genThemeMut.mutate()}><Sparkles />{genThemeMut.isPending ? "Generating…" : "Generate theme"}</Button>
            {genThemeMut.error ? <p role="alert" className="text-sm text-destructive">{(genThemeMut.error as Error).message}</p> : null}
          </div>
        </section>
      </div>

      <section className="mt-10" aria-labelledby="generations-heading">
        <div className="mb-4 flex items-center gap-2"><History className="size-4 text-muted-foreground" aria-hidden="true" /><h2 id="generations-heading" className="text-sm font-semibold">Suggestions and history</h2></div>
        {applyMut.error || rejectMut.error || rollbackMut.error ? <p role="alert" className="mb-4 rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">{((applyMut.error || rejectMut.error || rollbackMut.error) as Error).message}</p> : null}
        {gensQ.isLoading ? <div className="h-56 animate-pulse rounded-lg border bg-card" aria-label="Loading AI suggestions" /> : gensQ.error ? <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(gensQ.error as Error).message}</p> : gens.length === 0 ? (
          <EmptyState icon={Sparkles} title="No suggestions yet" description="Generate a page draft or theme above. It will appear here for your review before anything changes." />
        ) : (
          <ul className="space-y-3">{gens.map((generation) => <GenerationCard key={generation.id} gen={generation} pages={pages} onApply={() => applyMut.mutate(generation.id)} onReject={() => rejectMut.mutate(generation.id)} onRollback={() => rollbackMut.mutate(generation.id)} busy={applyMut.isPending || rejectMut.isPending || rollbackMut.isPending} />)}</ul>
        )}
      </section>
    </div>
  );
}

type Gen = { id: string; prompt: string; targetType: string; targetId: string | null; status: string; createdAt: Date | string; proposedPatchJson: string };

function GenerationCard({ gen, pages, onApply, onReject, onRollback, busy }: { gen: Gen; pages: Array<{ id: string; title: string; path: string }>; onApply: () => void; onReject: () => void; onRollback: () => void; busy: boolean }) {
  const [showJson, setShowJson] = useState(false);
  const patch = useMemo<Record<string, unknown>>(() => { try { return JSON.parse(gen.proposedPatchJson) as Record<string, unknown>; } catch { return {}; } }, [gen.proposedPatchJson]);
  const pageLabel = useMemo(() => gen.targetType !== "page" ? null : pages.find((page) => page.id === gen.targetId)?.title ?? "Selected page", [gen, pages]);
  const summary = summarizePatch(gen.targetType, patch);

  return (
    <li className="rounded-lg border bg-card p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs"><Badge variant="secondary">{gen.targetType}</Badge>{pageLabel ? <span className="text-muted-foreground">{pageLabel}</span> : null}<StatusBadge status={gen.status} /><span className="text-muted-foreground">{new Date(gen.createdAt).toLocaleString()}</span></div>
          <p className="mt-3 text-sm font-medium leading-6">{gen.prompt}</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{summary}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {gen.status === "pending" ? <><Button size="sm" disabled={busy} onClick={onApply}>Apply suggestion</Button><Button size="sm" variant="outline" disabled={busy} onClick={onReject}>Reject</Button></> : gen.status === "applied" ? <Button size="sm" variant="outline" disabled={busy} onClick={onRollback}>Roll back</Button> : null}
          <Button size="sm" variant="ghost" onClick={() => setShowJson((value) => !value)} aria-expanded={showJson}><Code2 />{showJson ? "Hide details" : "View details"}</Button>
        </div>
      </div>
      {showJson ? <pre className="mt-4 max-h-80 overflow-auto rounded-md bg-muted/40 p-4 text-xs leading-5">{JSON.stringify(patch, null, 2)}</pre> : null}
    </li>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant = status === "pending" ? "warning" : status === "applied" ? "success" : "secondary";
  return <Badge variant={variant}>{status}</Badge>;
}

function summarizePatch(targetType: string, patch: Record<string, unknown>): string {
  if (targetType === "page") {
    const content = (patch as { content?: Array<{ type: string }> }).content ?? [];
    if (!content.length) return "Empty page suggestion";
    return `${content.length} blocks: ${content.map((block) => block.type).join(" · ")}`;
  }
  if (targetType === "theme") {
    const tokens = (patch as { tokens?: Record<string, string> }).tokens ?? {};
    return `Background ${tokens.bg} · Brand ${tokens.brand} · Text ${tokens.fg}`;
  }
  return "Suggestion details";
}
