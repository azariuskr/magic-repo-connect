import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Globe2, LayoutGrid, Palette, PenLine } from "lucide-react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sitebuilder — a simpler website builder for small businesses" },
      {
        name: "description",
        content: "Create pages, write content, add products and forms, and publish your small-business website from one focused workspace.",
      },
      { property: "og:title", content: "Sitebuilder — websites made manageable" },
      { property: "og:description", content: "Everything a small business needs to build and maintain its website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: LayoutGrid, title: "Build with blocks", body: "Combine heroes, services, pricing, contact details, maps, products, and posts into pages that fit your business." },
  { icon: PenLine, title: "Edit without the guesswork", body: "Write directly in rich text, reorder content visually, and keep a version history you can return to." },
  { icon: Palette, title: "Make it yours", body: "Choose a theme, adjust colors and typography, and manage navigation while seeing the result." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-6">
          <Brand />
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
            <a href="#features" className="hidden rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:block">Features</a>
            <Button asChild variant="ghost" className="hidden sm:inline-flex"><Link to="/auth">Sign in</Link></Button>
            <Button asChild><Link to="/auth">Start building</Link></Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl">
              Your business website, without the busywork.
            </h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Pages, blog, forms, products, and navigation in one calm workspace. Start with the essentials and publish when you’re ready.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/auth">Create your website <ArrowRight /></Link>
              </Button>
              <Button asChild size="lg" variant="outline"><a href="#how-it-works">See how it works</a></Button>
            </div>
            <div className="mt-8 flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:gap-5">
              <span className="flex items-center gap-2"><Check className="size-4 text-primary" />No design experience needed</span>
              <span className="flex items-center gap-2"><Check className="size-4 text-primary" />Edit anytime</span>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border bg-card" aria-label="Website editor preview">
            <div className="flex h-11 items-center justify-between border-b px-4">
              <div className="flex items-center gap-2 text-xs font-medium"><span className="size-2 rounded-sm bg-primary" />Home page</div>
              <span className="rounded-md border px-2 py-1 text-[11px] text-muted-foreground">Saved</span>
            </div>
            <div className="grid min-h-[350px] grid-cols-[92px_1fr] sm:grid-cols-[120px_1fr]">
              <div className="border-r bg-sidebar p-3">
                <p className="mb-3 px-1 text-[11px] font-medium text-muted-foreground">Blocks</p>
                {["Hero", "Services", "Pricing", "Contact"].map((item, index) => (
                  <div key={item} className={`mb-2 rounded border bg-card px-2 py-2 text-[11px] ${index === 0 ? "border-primary/40" : ""}`}>{item}</div>
                ))}
              </div>
              <div className="p-4 sm:p-7">
                <div className="mb-5 flex items-center justify-between border-b pb-3 text-[10px] text-muted-foreground">
                  <span className="font-semibold text-foreground">Northside Studio</span>
                  <span>Services&nbsp;&nbsp; About&nbsp;&nbsp; Contact</span>
                </div>
                <div className="py-7 text-center sm:py-10">
                  <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Good design. Friendly service.</h2>
                  <p className="mx-auto mt-3 max-w-xs text-xs leading-5 text-muted-foreground">A simple website for a local studio, built one block at a time.</p>
                  <span className="mt-5 inline-flex rounded-md bg-primary px-3 py-2 text-[11px] font-medium text-primary-foreground">Book a consultation</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {["Design", "Build", "Support"].map((item) => <div key={item} className="rounded-md border bg-muted/40 p-3 text-center text-[10px] font-medium">{item}</div>)}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-y bg-card">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">The tools your site actually needs</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">A focused set of features for running a small-business website, not a maze of options.</p>
            </div>
            <div className="mt-10 grid border-y sm:grid-cols-3 sm:divide-x">
              {features.map(({ icon: Icon, title, body }) => (
                <article key={title} className="border-b py-7 last:border-b-0 sm:border-b-0 sm:px-7 sm:first:pl-0 sm:last:pr-0">
                  <Icon className="size-5 text-primary" strokeWidth={1.7} />
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr]">
            <div>
              <Globe2 className="size-5 text-primary" strokeWidth={1.7} />
              <h2 className="mt-4 text-2xl font-semibold tracking-[-0.03em]">From blank page to published site</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Keep control of your content with clear steps and no hidden publishing process.</p>
            </div>
            <ol className="divide-y border-y">
              {[
                ["Create your site", "Choose a name and a public address for your business."],
                ["Add your content", "Build pages, write posts, create forms, or add products."],
                ["Preview and publish", "Check the result, then publish. Come back and edit whenever you need."],
              ].map(([title, body], index) => (
                <li key={title} className="grid gap-2 py-5 sm:grid-cols-[36px_1fr] sm:gap-4">
                  <span className="text-sm font-medium text-primary">0{index + 1}</span>
                  <div><h3 className="font-medium">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{body}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-y bg-card">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div><h2 className="text-xl font-semibold tracking-tight">Ready when you are.</h2><p className="mt-1 text-sm text-muted-foreground">Start with one page and grow from there.</p></div>
            <Button asChild size="lg"><Link to="/auth">Start building <ArrowRight /></Link></Button>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-7 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Brand linked={false} className="scale-90 origin-left" />
        <p>Practical websites for independent businesses.</p>
      </footer>
    </div>
  );
}
