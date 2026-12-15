import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { listAuditLogs } from "@/lib/audit.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export const Route = createFileRoute("/_authenticated/sites/$siteId/audit/")({
  head: () => ({
    meta: [
      { title: "Activity — Sitebuilder" },
      { name: "description", content: "Review recent publishing, integration, order, and AI activity on your website." },
      { property: "og:title", content: "Website activity in Sitebuilder" },
      { property: "og:description", content: "See who changed important website content and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuditIndex,
});

function AuditIndex() {
  const { siteId } = Route.useParams();
  const listFn = useServerFn(listAuditLogs);
  const logsQuery = useQuery({ queryKey: ["audit", siteId], queryFn: () => listFn({ data: { siteId } }), refetchInterval: 15_000 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader title="Activity" description="A record of important changes to your website, including publishing, integrations, orders, and AI edits." />

      {logsQuery.isLoading ? (
        <div className="h-72 animate-pulse rounded-lg border bg-card" aria-label="Loading activity" />
      ) : logsQuery.error ? (
        <p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(logsQuery.error as Error).message}</p>
      ) : !logsQuery.data || logsQuery.data.length === 0 ? (
        <EmptyState icon={History} title="No activity yet" description="Important changes will appear here as you and your team work on the website." />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="border-b bg-muted/35 text-left text-xs font-medium text-muted-foreground">
              <tr><th scope="col" className="px-4 py-3">When</th><th scope="col" className="px-4 py-3">Action</th><th scope="col" className="px-4 py-3">Resource</th><th scope="col" className="px-4 py-3">Who</th><th scope="col" className="px-4 py-3">Details</th></tr>
            </thead>
            <tbody>
              {logsQuery.data.map((row) => (
                <tr key={row.id} className="border-b align-top transition-colors last:border-0 hover:bg-muted/25">
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground">{new Date(row.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3.5 font-mono text-xs font-medium">{row.action}</td>
                  <td className="px-4 py-3.5 text-xs"><span className="text-muted-foreground">{row.resourceType}</span>{row.resourceId ? <span className="ml-1 font-mono text-muted-foreground/70">{row.resourceId.slice(0, 8)}…</span> : null}</td>
                  <td className="max-w-48 truncate px-4 py-3.5 text-xs" title={row.userEmail ?? row.userId ?? "System"}>{row.userEmail ?? row.userId ?? "System"}</td>
                  <td className="px-4 py-3.5">{row.metadataJson === "{}" ? <span className="text-xs text-muted-foreground">—</span> : <pre className="max-w-md overflow-x-auto rounded-md bg-muted/40 p-2 text-xs leading-5">{formatMetadata(row.metadataJson)}</pre>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function formatMetadata(value: string) {
  try { return JSON.stringify(JSON.parse(value), null, 2); } catch { return value; }
}
