import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowLeft,
  Bold,
  ExternalLink,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";
import {
  getBlogPost,
  publishBlogPost,
  saveBlogPost,
  unpublishBlogPost,
} from "@/lib/blog.functions";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/sites/$siteId/blog/$postId/edit")({
  head: () => ({
    meta: [
      { title: "Edit blog post — Sitebuilder" },
      {
        name: "description",
        content: "Write and format a blog post, then prepare it for publishing.",
      },
      { property: "og:title", content: "Edit a blog post in Sitebuilder" },
      {
        property: "og:description",
        content: "Edit your article content, excerpt, and search description.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BlogEditor,
});

function BlogEditor() {
  const { siteId, postId } = Route.useParams();
  const qc = useQueryClient();
  const getFn = useServerFn(getBlogPost);
  const saveFn = useServerFn(saveBlogPost);
  const pubFn = useServerFn(publishBlogPost);
  const unpubFn = useServerFn(unpublishBlogPost);

  const q = useQuery({
    queryKey: ["blog-post", postId],
    queryFn: () => getFn({ data: { id: postId } }),
  });

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!q.data || loaded) return;
    const p = q.data.post;
    setTitle(p.title);
    setSlug(p.slug);
    setExcerpt(p.excerpt ?? "");
    setContentHtml(p.contentHtml ?? "");
    setSeoTitle(p.seoTitle ?? "");
    setSeoDescription(p.seoDescription ?? "");
    setLoaded(true);
  }, [q.data, loaded]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, HTMLAttributes: { class: "underline" } },
      }),
    ],
    content: contentHtml,
    immediatelyRender: false,
    onUpdate: ({ editor }) => setContentHtml(editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          "min-h-[400px] w-full px-5 py-4 text-sm leading-7 focus:outline-none [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-5 [&_h3]:font-semibold [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_blockquote]:my-4 [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground [&_a]:text-primary [&_a]:underline",
      },
    },
  });

  useEffect(() => {
    if (editor && loaded && editor.getHTML() !== contentHtml) {
      editor.commands.setContent(contentHtml || "", { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const saveMut = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          id: postId,
          title,
          slug,
          excerpt: excerpt || null,
          contentHtml,
          seoTitle: seoTitle || null,
          seoDescription: seoDescription || null,
        },
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["blog-post", postId] }),
  });
  const pubMut = useMutation({
    mutationFn: async () => {
      await saveMut.mutateAsync();
      return pubFn({ data: { id: postId } });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blog-post", postId] });
      qc.invalidateQueries({ queryKey: ["blog-posts", siteId] });
    },
  });
  const unpubMut = useMutation({
    mutationFn: () => unpubFn({ data: { id: postId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["blog-post", postId] });
      qc.invalidateQueries({ queryKey: ["blog-posts", siteId] });
    },
  });

  if (q.isLoading || !loaded) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div
          className="h-[32rem] animate-pulse rounded-lg border bg-card"
          aria-label="Loading post editor"
        />
      </div>
    );
  }
  if (q.error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <p
          role="alert"
          className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive"
        >
          {(q.error as Error).message}
        </p>
      </div>
    );
  }

  const post = q.data!.post;
  const site = q.data!.site;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Button asChild variant="ghost" size="sm" className="mb-5 -ml-3 text-muted-foreground">
        <Link to="/sites/$siteId/blog" params={{ siteId }}>
          <ArrowLeft />
          All posts
        </Link>
      </Button>

      <PageHeader
        title="Edit post"
        description="Write your article and control how it appears on your website."
        actions={
          <>
            <Badge variant={post.status === "published" ? "success" : "warning"}>
              {post.status === "published" ? "Published" : "Draft"}
            </Badge>
            <Button asChild variant="outline">
              <a href={`/s/${site.slug}/blog/${post.slug}`} target="_blank" rel="noreferrer">
                Preview
                <ExternalLink />
              </a>
            </Button>
            <Button
              variant="outline"
              onClick={() => saveMut.mutate()}
              disabled={saveMut.isPending || pubMut.isPending}
            >
              {saveMut.isPending ? "Saving…" : "Save draft"}
            </Button>
            {post.status === "published" ? (
              <Button
                variant="outline"
                onClick={() => unpubMut.mutate()}
                disabled={unpubMut.isPending}
              >
                {unpubMut.isPending ? "Unpublishing…" : "Unpublish"}
              </Button>
            ) : (
              <Button onClick={() => pubMut.mutate()} disabled={pubMut.isPending}>
                {pubMut.isPending ? "Publishing…" : "Publish"}
              </Button>
            )}
          </>
        }
      />

      {saveMut.error || pubMut.error || unpubMut.error ? (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive"
        >
          {((saveMut.error || pubMut.error || unpubMut.error) as Error).message}
        </p>
      ) : null}

      <div className="space-y-6">
        <section className="space-y-5 rounded-lg border bg-card p-5">
          <div className="space-y-2">
            <Label htmlFor="blog-post-title">Post title</Label>
            <Input
              id="blog-post-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Post title"
              className="h-12 px-4 text-xl font-semibold tracking-tight"
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="blog-post-slug">Post address</Label>
              <Input
                id="blog-post-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="post-slug"
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                className="font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="blog-post-excerpt">Short excerpt</Label>
              <Input
                id="blog-post-excerpt"
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="Shown in the post list"
                maxLength={500}
              />
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border bg-card" aria-label="Post content">
          <div
            className="flex flex-wrap items-center gap-1 border-b bg-muted/35 p-2"
            role="toolbar"
            aria-label="Text formatting"
          >
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleBold().run()}
              label="Bold"
              active={!!editor?.isActive("bold")}
            >
              <Bold />
            </ToolbarButton>
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleItalic().run()}
              label="Italic"
              active={!!editor?.isActive("italic")}
            >
              <Italic />
            </ToolbarButton>
            <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              label="Heading 2"
              active={!!editor?.isActive("heading", { level: 2 })}
            >
              <Heading2 />
            </ToolbarButton>
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
              label="Heading 3"
              active={!!editor?.isActive("heading", { level: 3 })}
            >
              <Heading3 />
            </ToolbarButton>
            <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleBulletList().run()}
              label="Bullet list"
              active={!!editor?.isActive("bulletList")}
            >
              <List />
            </ToolbarButton>
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleOrderedList().run()}
              label="Numbered list"
              active={!!editor?.isActive("orderedList")}
            >
              <ListOrdered />
            </ToolbarButton>
            <ToolbarButton
              editor={editor}
              command={() => editor?.chain().focus().toggleBlockquote().run()}
              label="Quote"
              active={!!editor?.isActive("blockquote")}
            >
              <Quote />
            </ToolbarButton>
            <ToolbarButton
              editor={editor}
              command={() => {
                const url = window.prompt("Link URL");
                if (url) editor?.chain().focus().setLink({ href: url }).run();
              }}
              label="Add link"
              active={!!editor?.isActive("link")}
            >
              <Link2 />
            </ToolbarButton>
          </div>
          <EditorContent editor={editor} />
        </section>

        <details className="group rounded-lg border bg-card p-5">
          <summary className="cursor-pointer text-sm font-medium">Search engine settings</summary>
          <p className="mt-2 text-sm text-muted-foreground">
            Optional text for search results and shared links.
          </p>
          <div className="mt-5 grid gap-5">
            <div className="space-y-2">
              <Label htmlFor="blog-seo-title">Search title</Label>
              <Input
                id="blog-seo-title"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Defaults to the post title"
                maxLength={200}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="blog-seo-description">Search description</Label>
              <Textarea
                id="blog-seo-description"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="A short summary of this post"
                rows={3}
                maxLength={500}
              />
            </div>
          </div>
        </details>
      </div>
    </div>
  );
}

function ToolbarButton({
  editor,
  command,
  label,
  active,
  children,
}: {
  editor: ReturnType<typeof useEditor> | null;
  command: () => void;
  label: string;
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "ghost"}
      size="icon"
      className="size-8"
      disabled={!editor}
      onClick={command}
      aria-label={label}
      aria-pressed={active}
      title={label}
    >
      {children}
    </Button>
  );
}
