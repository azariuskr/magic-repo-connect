import { createFileRoute, redirect } from "@tanstack/react-router";

// Legacy single-page editor. Now redirects to the per-page editor list.
export const Route = createFileRoute("/_authenticated/sites/$siteId/edit")({
  head: () => ({
    meta: [
      { title: "Page editor — Sitebuilder" },
      { name: "description", content: "Open your website pages in the visual editor." },
      { property: "og:title", content: "Page editor in Sitebuilder" },
      { property: "og:description", content: "Choose a website page to edit and publish." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/sites/$siteId/pages", params: { siteId: params.siteId } });
  },
  component: () => null,
});
