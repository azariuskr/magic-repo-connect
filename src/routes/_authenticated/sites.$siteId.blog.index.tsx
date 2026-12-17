import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { BookOpenText, ExternalLink, Plus, X } from "lucide-react";
import { getSite } from "@/lib/sites.functions";
import {
  createBlogPost,
  deleteBlogPost,
  listBlogPosts,
  publishBlogPost,
  unpublishBlogPost,
} from "@/lib/blog.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/sites/$siteId/blog/")({
  head: () => ({
    meta: [
      { title: "Blog posts — Sitebuilder" },
      { name: "description", content: "Write, publish, and manage blog posts for your website." },
      { property: "og:title", content: "Blog posts in Sitebuilder" },
      { property: "og:description", content: "Manage your website's blog content and publishing status." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlogIndex,
});

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
}

function BlogIndex() {
  const { siteId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getSiteFn = useServerFn(getSite);
  const listFn = useServerFn(listBlogPosts);
  const createFn = useServerFn(createBlogPost);
  const deleteFn = useServerFn(deleteBlogPost);
  const publishFn = useServerFn(publishBlogPost);
  const unpublishFn = useServerFn(unpublishBlogPost);

  const siteQuery = useQuery({ queryKey: ["site", siteId], queryFn: () => getSiteFn({ data: { id: siteId } }) });
  const postsQuery = useQuery({ queryKey: ["blog-posts", siteId], queryFn: () => listFn({ data: { siteId } }) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["blog-posts", siteId] });

  const createMut = useMutation({
    mutationFn: (input: { title: string; slug: string }) => createFn({ data: { siteId, ...input } }),
    onSuccess: (post) => {
      invalidate();
      navigate({ to: "/sites/$siteId/blog/$postId/edit", params: { siteId, postId: post.id } });
    },
  });
  const deleteMut = useMutation({ mutationFn: (id: string) => deleteFn({ data: { id } }), onSuccess: invalidate });
  const publishMut = useMutation({ mutationFn: (id: string) => publishFn({ data: { id } }), onSuccess: invalidate });
  const unpublishMut = useMutation({ mutationFn: (id: string) => unpublishFn({ data: { id } }), onSuccess: invalidate });

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const site = siteQuery.data;
  const posts = postsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Blog posts"
        description="Write and publish articles for your website."
        actions={
          <>
            {site ? (
              <Button asChild variant="outline">
                <a href={`/s/${site.slug}/blog`} target="_blank" rel="noreferrer">
                  View blog<ExternalLink />
                </a>
              </Button>
            ) : null}
            <Button onClick={() => setOpen((value) => !value)}>
              {open ? <X /> : <Plus />}{open ? "Cancel" : "New post"}
            </Button>
          </>
        }
      />

      {open ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createMut.mutate({ title, slug: slug || slugify(title) });
          }}
          className="mb-8 rounded-lg border bg-card p-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="post-title">Post title</Label>
              <Input
                id="post-title"
                autoFocus
                required
                placeholder="Post title"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (!slugTouched) setSlug(slugify(event.target.value));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="post-slug">Post address</Label>
              <Input
                id="post-slug"
                required
                placeholder="post-slug"
                value={slug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setSlug(event.target.value);
                }}
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">Use lowercase letters, numbers, and dashes.</p>
            </div>
          </div>
          {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
          <div className="mt-5 flex justify-end border-t pt-4">
            <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creating…" : "Create post"}</Button>
          </div>
        </form>
      ) : null}

      {postsQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-lg border bg-card" aria-label="Loading blog posts" />
      ) : postsQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">
          {(postsQuery.error as Error).message}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={BookOpenText}
          title="No posts yet"
          description="Create your first post, then publish it when it is ready for visitors."
          action={<Button onClick={() => setOpen(true)}><Plus />New post</Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b bg-muted/35 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Title</th>
                <th scope="col" className="px-4 py-3">Address</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="relative px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id} className="border-b transition-colors last:border-0 hover:bg-muted/25">
                  <td className="px-4 py-3.5 font-medium">{post.title}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">/blog/{post.slug}</td>
                  <td className="px-4 py-3.5">
                    <Badge variant={post.status === "published" ? "success" : "warning"}>
                      {post.status === "published" ? "Published" : "Draft"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link to="/sites/$siteId/blog/$postId/edit" params={{ siteId, postId: post.id }}>Edit</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={publishMut.isPending || unpublishMut.isPending}
                        onClick={() => post.status === "published" ? unpublishMut.mutate(post.id) : publishMut.mutate(post.id)}
                      >
                        {post.status === "published" ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => { if (confirm(`Delete post "${post.title}"?`)) deleteMut.mutate(post.id); }}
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
