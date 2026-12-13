import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { AlertCircle, ArrowLeft, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    if (data?.user) throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "Sign in or create an account — Sitebuilder" },
      { name: "description", content: "Access your Sitebuilder workspace to create and manage your business websites." },
      { property: "og:title", content: "Your Sitebuilder workspace" },
      { property: "og:description", content: "Sign in to continue building your website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await authClient.signUp.email({ email, password, name: name || email.split("@")[0] });
        if (error) throw new Error(error.message);
      } else {
        const { error } = await authClient.signIn.email({ email, password });
        if (error) throw new Error(error.message);
      }
      await router.invalidate();
      navigate({ to: "/dashboard" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background px-4 py-5 text-foreground sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between">
        <Brand />
        <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft />Back home</Link></Button>
      </div>

      <main className="mx-auto flex min-h-[calc(100vh-100px)] w-full max-w-sm items-center py-12">
        <div className="w-full">
          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-[-0.03em]">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {mode === "signin" ? "Sign in to continue working on your websites." : "Set up your workspace and start building your first site."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 rounded-lg border bg-card p-5 sm:p-6" noValidate={false}>
            {mode === "signup" ? (
              <div className="space-y-2">
                <Label htmlFor="name">Your name</Label>
                <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" aria-describedby={mode === "signup" ? "password-hint" : undefined} />
              {mode === "signup" ? <p id="password-hint" className="text-xs leading-5 text-muted-foreground">Use at least 8 characters.</p> : null}
            </div>

            {error ? (
              <div role="alert" className="flex gap-2 rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm leading-5 text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <Button type="submit" disabled={loading} className="w-full" aria-live="polite">
              {loading ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
              {loading ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "New to Sitebuilder?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }} className="rounded font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {mode === "signin" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
