import { PanelsTopLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Brand({ className, linked = true }: { className?: string; linked?: boolean }) {
  const content = (
    <>
      <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <PanelsTopLeft className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <span className="text-[15px] font-semibold tracking-[-0.02em]">Sitebuilder</span>
    </>
  );

  if (!linked) {
    return <div className={cn("flex items-center gap-2.5", className)}>{content}</div>;
  }

  return (
    <Link to="/" className={cn("flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", className)} aria-label="Sitebuilder home">
      {content}
    </Link>
  );
}
