import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Inbox } from "lucide-react";
import { getForm, listSubmissions, markSubmissionRead, deleteSubmission } from "@/lib/forms.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/sites/$siteId/forms/$formId/submissions")({
  head: () => ({
    meta: [
      { title: "Form submissions — Sitebuilder" },
      { name: "description", content: "Read and manage responses submitted through your website form." },
      { property: "og:title", content: "Form submissions in Sitebuilder" },
      { property: "og:description", content: "Your form responses, organized in one inbox." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubmissionsInbox,
});

function SubmissionsInbox() {
  const { siteId, formId } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(getForm);
  const listFn = useServerFn(listSubmissions);
  const markFn = useServerFn(markSubmissionRead);
  const deleteFn = useServerFn(deleteSubmission);
  const formQuery = useQuery({ queryKey: ["form", formId], queryFn: () => getFn({ data: { id: formId } }) });
  const submissionsQuery = useQuery({ queryKey: ["submissions", formId], queryFn: () => listFn({ data: { formId } }) });
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["submissions", formId] });
    qc.invalidateQueries({ queryKey: ["forms", siteId] });
  };
  const markMut = useMutation({ mutationFn: (value: { submissionId: string; read: boolean }) => markFn({ data: value }), onSuccess: invalidate });
  const deleteMut = useMutation({ mutationFn: (submissionId: string) => deleteFn({ data: { submissionId } }), onSuccess: invalidate });
  const form = formQuery.data?.form;
  const submissions = submissionsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Button asChild variant="ghost" size="sm" className="mb-5 -ml-3 text-muted-foreground">
        <Link to="/sites/$siteId/forms" params={{ siteId }}><ArrowLeft />All forms</Link>
      </Button>
      <PageHeader
        title={form ? `${form.name} submissions` : "Submissions"}
        description="Read visitor responses and keep track of what still needs attention."
        actions={<Button asChild variant="outline"><Link to="/sites/$siteId/forms/$formId/edit" params={{ siteId, formId }}>Edit form</Link></Button>}
      />

      {submissionsQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-lg border bg-card" aria-label="Loading submissions" />
      ) : submissionsQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">
          {(submissionsQuery.error as Error).message}
        </div>
      ) : submissions.length === 0 ? (
        <EmptyState icon={Inbox} title="No submissions yet" description="New responses will appear here after someone submits this form on your website." />
      ) : (
        <ul className="space-y-3">
          {submissions.map((submission) => {
            const data = (submission.data ?? {}) as Record<string, string>;
            const isUnread = !submission.readAt;
            return (
              <li key={submission.id} className="rounded-lg border bg-card p-4 sm:p-5">
                <div className="mb-4 flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {isUnread ? <Badge variant="secondary">Unread</Badge> : null}
                    <time>{new Date(submission.createdAt).toLocaleString()}</time>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" disabled={markMut.isPending} onClick={() => markMut.mutate({ submissionId: submission.id, read: isUnread })}>
                      Mark as {isUnread ? "read" : "unread"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => { if (confirm("Delete this submission?")) deleteMut.mutate(submission.id); }}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[minmax(100px,160px)_1fr]">
                  {Object.entries(data).map(([key, value]) => (
                    <div key={key} className="contents">
                      <dt className="font-mono text-xs leading-6 text-muted-foreground">{key}</dt>
                      <dd className="whitespace-pre-wrap break-words leading-6">{String(value)}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
