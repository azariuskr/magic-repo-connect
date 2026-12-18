import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Puck, type Data } from "@measured/puck";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ExternalLink, History, LoaderCircle, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getSite, saveSite } from "@/lib/sites.functions";
import {
  getPage,
  listPages,
  listPageVersions,
  publishPage,
  revertPageVersion,
  savePage,
} from "@/lib/pages.functions";
import { buildPuckConfig } from "@/lib/blocks";
import { DEFAULT_THEME, PRESETS, ThemeRoot, type SiteTheme } from "@/lib/theme";

export const Route = createFileRoute("/_authenticated/sites/$siteId/pages/$pageId/edit")({
  head: () => ({
    meta: [
      { title: "Page editor — Sitebuilder" },
      { name: "description", content: "Edit page content, manage themes, review versions, and publish your website." },
      { property: "og:title", content: "Sitebuilder page editor" },
      { property: "og:description", content: "A focused visual editor for your website pages." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "stylesheet", href: "/vendor/puck.css" }],
  }),
  component: EditPage,
});

function EditPage() {
  const { siteId, pageId } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const getPageFn = useServerFn(getPage);
  const getSiteFn = useServerFn(getSite);
  const listPagesFn = useServerFn(listPages);
  const savePageFn = useServerFn(savePage);
  const saveSiteFn = useServerFn(saveSite);
  const publishFn = useServerFn(publishPage);
  const listVersionsFn = useServerFn(listPageVersions);
  const revertFn = useServerFn(revertPageVersion);

  const pageQuery = useQuery({
    queryKey: ["page", pageId],
    queryFn: () => getPageFn({ data: { id: pageId } }),
  });
  const siteQuery = useQuery({
    queryKey: ["site", siteId],
    queryFn: () => getSiteFn({ data: { id: siteId } }),
  });
  const pagesQuery = useQuery({
    queryKey: ["pages", siteId],
    queryFn: () => listPagesFn({ data: { siteId } }),
  });
  const [showVersions, setShowVersions] = useState(false);
  const versionsQuery = useQuery({
    queryKey: ["page-versions", pageId],
    queryFn: () => listVersionsFn({ data: { pageId } }),
    enabled: showVersions,
  });

  const saveMut = useMutation({
    mutationFn: (input: { data?: Data; title?: string }) =>
      savePageFn({ data: { id: pageId, ...input } }),
  });
  const saveThemeMut = useMutation({
    mutationFn: (theme: SiteTheme) => saveSiteFn({ data: { id: siteId, theme } }),
  });
  const publishMut = useMutation({
    mutationFn: () => publishFn({ data: { id: pageId } }),
    onSuccess: () => {
      pageQuery.refetch();
      qc.invalidateQueries({ queryKey: ["pages", siteId] });
      qc.invalidateQueries({ queryKey: ["page-versions", pageId] });
    },
  });
  const revertMut = useMutation({
    mutationFn: (versionId: string) => revertFn({ data: { pageId, versionId } }),
    onSuccess: () => {
      pageQuery.refetch();
      qc.invalidateQueries({ queryKey: ["page-versions", pageId] });
    },
  });

  const siteSlug = siteQuery.data?.slug as string | undefined;
  const [theme, setTheme] = useState<SiteTheme>(DEFAULT_THEME);
  const config = useMemo(() => ({
    ...buildPuckConfig(siteId, siteSlug),
    root: { render: ({ children }: { children: React.ReactNode }) => <ThemeRoot theme={theme}>{children}</ThemeRoot> },
  }), [siteId, siteSlug, theme]);
  const [showTheme, setShowTheme] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const themeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (siteQuery.data?.theme) setTheme(siteQuery.data.theme as SiteTheme);
  }, [siteQuery.data?.id]);

  if (pageQuery.isLoading || siteQuery.isLoading)
    return <p className="p-8 text-sm text-muted-foreground">Loading…</p>;
  if (pageQuery.error)
    return <p className="p-8 text-sm text-destructive">{(pageQuery.error as Error).message}</p>;
  if (!pageQuery.data || !siteQuery.data) return null;

  const { page } = pageQuery.data;
  const site = siteQuery.data;
  const pages = pagesQuery.data ?? [];

  const initialData: Data =
    (page.puckData as Data) && (page.puckData as Data).content
      ? (page.puckData as Data)
      : ({ content: [], root: { props: {} }, zones: {} } as Data);

  function schedulePageSave(next: Partial<{ data: Data }>) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => saveMut.mutate(next), 800);
  }
  function scheduleThemeSave(next: SiteTheme) {
    if (themeDebounceRef.current) clearTimeout(themeDebounceRef.current);
    themeDebounceRef.current = setTimeout(() => saveThemeMut.mutate(next), 600);
  }

  const livePath = page.path === "/" ? `/s/${site.slug}` : `/s/${site.slug}${page.path}`;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col bg-muted/30">
      <style>{`
        .puck-shell { height: 100%; }
        .puck-shell [class*="_Puck"] { --puck-color-azure-04: var(--primary); --puck-color-azure-05: var(--primary); }
        .puck-shell [class*="PuckCanvas"] { background: var(--muted); }
        .puck-shell [class*="SidebarSection"] { background: var(--card); }
        .puck-shell [class*="Puck-portal"] { z-index: 60; }
        .puck-shell button[class*="IconButton"]:hover { background: var(--accent); }
        .puck-shell [class*="Drawer-item"] { border-radius: 0.375rem; transition: background-color 150ms ease, border-color 150ms ease; }
        .puck-shell [class*="Drawer-item"]:hover { border-color: color-mix(in oklab, var(--primary) 35%, transparent); background: var(--accent); }
        .puck-shell [class*="Drawer-item"] * { font-family: var(--font-sans); }
        @media (prefers-reduced-motion: reduce) { .puck-shell * { scroll-behavior: auto !important; transition-duration: 0.01ms !important; } }
      `}</style>
      <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-card px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/sites/$siteId/pages"
            params={{ siteId }}
            className="rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            ← Pages
          </Link>
          <div className="h-5 w-px bg-border" />
          <span className="truncate text-sm font-semibold">{site.name}</span>
          <select
            value={pageId}
            onChange={(e) => {
              const next = e.target.value;
              if (next === "__new__") {
                navigate({ to: "/sites/$siteId/pages", params: { siteId } });
                return;
              }
              navigate({
                to: "/sites/$siteId/pages/$pageId/edit",
                params: { siteId, pageId: next },
              });
            }}
            className="rounded-md border bg-background px-2 py-1 text-xs"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
                {p.isHome ? " (home)" : ""}
              </option>
            ))}
            <option value="__new__">+ Manage pages…</option>
          </select>
          <span className="hidden truncate rounded-full bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
            {page.path}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {saveMut.isPending ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
              Saving…
            </span>
          ) : saveMut.isSuccess ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Saved
            </span>
          ) : null}
          <button
            onClick={() => setShowVersions((v) => !v)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              showVersions ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"
            }`}
          >
            🕘 Versions
          </button>
          <button
            onClick={() => setShowTheme((v) => !v)}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              showTheme ? "border-primary bg-primary/10 text-primary" : "hover:bg-accent"
            }`}
          >
            🎨 Theme
          </button>
          <a
            href={livePath}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            Preview ↗
          </a>
          <button
            onClick={() => publishMut.mutate()}
            disabled={publishMut.isPending}
            className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow disabled:opacity-50"
          >
            {publishMut.isPending ? "Publishing…" : page.publishedAt ? "Republish page" : "Publish page"}
          </button>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div className="puck-shell h-full">
          <Puck
            key={pageId}
            config={config}
            data={initialData}
            onChange={(next) => schedulePageSave({ data: next })}
          />
        </div>
        {showTheme && (
          <ThemePanel
            theme={theme}
            onChange={(next) => {
              setTheme(next);
              scheduleThemeSave(next);
            }}
            onClose={() => setShowTheme(false)}
          />
        )}
        {showVersions && (
          <VersionsPanel
            versions={versionsQuery.data ?? []}
            loading={versionsQuery.isLoading}
            reverting={revertMut.isPending}
            currentPublishedAt={page.publishedAt as Date | null}
            onRevert={(versionId) => {
              if (confirm("Revert this page to the selected version? Current content will be replaced.")) {
                revertMut.mutate(versionId);
              }
            }}
            onClose={() => setShowVersions(false)}
          />
        )}
      </div>
    </div>
  );
}

function ThemePanel({
  theme,
  onChange,
  onClose,
}: {
  theme: SiteTheme;
  onChange: (t: SiteTheme) => void;
  onClose: () => void;
}) {
  const setToken = (key: keyof SiteTheme["tokens"], value: string) =>
    onChange({ ...theme, tokens: { ...theme.tokens, [key]: value } });

  return (
    <div className="absolute right-4 top-4 z-50 w-80 rounded-lg border bg-card p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Theme</h3>
        <button onClick={onClose} className="text-xs text-muted-foreground">
          Close
        </button>
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-xs font-medium">Preset</label>
        <select
          value={theme.preset || "barber-dark"}
          onChange={(e) => {
            const preset = e.target.value;
            onChange({ preset, tokens: PRESETS[preset] || theme.tokens });
          }}
          className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        >
          {Object.keys(PRESETS).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ColorField label="Background" value={theme.tokens.bg} onChange={(v) => setToken("bg", v)} />
        <ColorField label="Surface" value={theme.tokens.surface} onChange={(v) => setToken("surface", v)} />
        <ColorField label="Brand" value={theme.tokens.brand} onChange={(v) => setToken("brand", v)} />
        <ColorField label="Text" value={theme.tokens.fg} onChange={(v) => setToken("fg", v)} />
        <ColorField label="Muted" value={theme.tokens.muted} onChange={(v) => setToken("muted", v)} />
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs font-medium">Radius</label>
        <select
          value={theme.tokens.radius}
          onChange={(e) => setToken("radius", e.target.value)}
          className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        >
          <option value="0">Square</option>
          <option value="0.25rem">Small</option>
          <option value="0.5rem">Medium</option>
          <option value="0.75rem">Large</option>
          <option value="1rem">XL</option>
        </select>
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs font-medium">Font</label>
        <select
          value={theme.tokens.font}
          onChange={(e) => setToken("font", e.target.value)}
          className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
        >
          <option value="Inter, system-ui, sans-serif">Inter (sans)</option>
          <option value="Georgia, serif">Georgia (serif)</option>
          <option value='ui-monospace, "SFMono-Regular", monospace'>Monospace</option>
        </select>
      </div>
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium">{label}</span>
      <div className="flex items-center gap-1">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-8 cursor-pointer rounded border"
        />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-input bg-background px-2 py-1 text-xs"
        />
      </div>
    </label>
  );
}

type VersionRow = {
  id: string;
  versionNumber: number;
  label: string | null;
  source: string;
  title: string;
  createdAt: Date | string;
  createdBy: string | null;
};

function VersionsPanel({
  versions,
  loading,
  reverting,
  currentPublishedAt,
  onRevert,
  onClose,
}: {
  versions: VersionRow[];
  loading: boolean;
  reverting: boolean;
  currentPublishedAt: Date | null;
  onRevert: (versionId: string) => void;
  onClose: () => void;
}) {
  return (
    <div className="absolute right-4 top-4 z-50 flex max-h-[80vh] w-96 flex-col rounded-lg border bg-card shadow-lg">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <div>
          <h3 className="text-sm font-semibold">Page versions</h3>
          {currentPublishedAt && (
            <p className="text-[10px] text-muted-foreground">
              Last published {new Date(currentPublishedAt).toLocaleString()}
            </p>
          )}
        </div>
        <button onClick={onClose} className="text-xs text-muted-foreground hover:text-foreground">
          Close
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">Loading…</p>
        ) : versions.length === 0 ? (
          <p className="px-2 py-4 text-xs text-muted-foreground">
            No versions yet. Publish the page to create your first snapshot.
          </p>
        ) : (
          <ul className="space-y-1">
            {versions.map((v, idx) => (
              <li
                key={v.id}
                className="flex items-center justify-between rounded-md border border-transparent px-2 py-2 hover:border-border hover:bg-accent/50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">v{v.versionNumber}</span>
                    {idx === 0 && (
                      <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600">
                        current
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] capitalize text-muted-foreground">
                      {v.source}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {v.label ?? new Date(v.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={() => onRevert(v.id)}
                  disabled={reverting || idx === 0}
                  className="rounded-md border px-2 py-1 text-[11px] font-medium hover:bg-accent disabled:opacity-40"
                >
                  {idx === 0 ? "Current" : "Revert"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
