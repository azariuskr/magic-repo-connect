import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, Package, Plus, X } from "lucide-react";
import { getSite } from "@/lib/sites.functions";
import { createProduct, deleteProduct, listProducts } from "@/lib/commerce.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/sites/$siteId/products/")({
  head: () => ({
    meta: [
      { title: "Products — Sitebuilder" },
      { name: "description", content: "Manage the products and prices in your online shop." },
      { property: "og:title", content: "Products in Sitebuilder" },
      { property: "og:description", content: "Create products and manage your storefront catalog." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductsIndex,
});

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
}

function money(cents: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

function ProductsIndex() {
  const { siteId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getSiteFn = useServerFn(getSite);
  const listFn = useServerFn(listProducts);
  const createFn = useServerFn(createProduct);
  const deleteFn = useServerFn(deleteProduct);

  const siteQuery = useQuery({ queryKey: ["site", siteId], queryFn: () => getSiteFn({ data: { id: siteId } }) });
  const productsQuery = useQuery({ queryKey: ["products", siteId], queryFn: () => listFn({ data: { siteId } }) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["products", siteId] });
  const createMut = useMutation({
    mutationFn: (input: { name: string; slug: string }) => createFn({ data: { siteId, ...input } }),
    onSuccess: (product) => {
      invalidate();
      navigate({ to: "/sites/$siteId/products/$productId/edit", params: { siteId, productId: product.id } });
    },
  });
  const deleteMut = useMutation({ mutationFn: (id: string) => deleteFn({ data: { id } }), onSuccess: invalidate });

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const site = siteQuery.data;
  const products = productsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Products"
        description="Manage your catalog, pricing, inventory, and publishing status."
        actions={
          <>
            <Button asChild variant="outline"><Link to="/sites/$siteId/orders" params={{ siteId }}>Orders</Link></Button>
            {site ? (
              <Button asChild variant="outline">
                <a href={`/s/${site.slug}/shop`} target="_blank" rel="noreferrer">View shop<ExternalLink /></a>
              </Button>
            ) : null}
            <Button onClick={() => setOpen((value) => !value)}>{open ? <X /> : <Plus />}{open ? "Cancel" : "New product"}</Button>
          </>
        }
      />

      {open ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            createMut.mutate({ name, slug: slug || slugify(name) });
          }}
          className="mb-8 rounded-lg border bg-card p-5"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="product-name">Product name</Label>
              <Input
                id="product-name"
                autoFocus
                required
                placeholder="Product name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!slugTouched) setSlug(slugify(event.target.value));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-slug">Product address</Label>
              <Input
                id="product-slug"
                required
                placeholder="product-name"
                pattern="^[a-z0-9]+(?:-[a-z0-9]+)*$"
                value={slug}
                onChange={(event) => { setSlugTouched(true); setSlug(event.target.value); }}
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">Use lowercase letters, numbers, and dashes.</p>
            </div>
          </div>
          {createMut.error ? <p role="alert" className="mt-4 text-sm text-destructive">{(createMut.error as Error).message}</p> : null}
          <div className="mt-5 flex justify-end border-t pt-4">
            <Button type="submit" disabled={createMut.isPending}>{createMut.isPending ? "Creating…" : "Create product"}</Button>
          </div>
        </form>
      ) : null}

      {productsQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-lg border bg-card" aria-label="Loading products" />
      ) : productsQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">
          {(productsQuery.error as Error).message}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products yet"
          description="Add your first product to begin building your online catalog."
          action={<Button onClick={() => setOpen(true)}><Plus />New product</Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b bg-muted/35 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Product</th>
                <th scope="col" className="px-4 py-3">Price</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="relative px-4 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b transition-colors last:border-0 hover:bg-muted/25">
                  <td className="px-4 py-3.5">
                    <div className="font-medium">{product.name}</div>
                    <div className="mt-0.5 font-mono text-xs text-muted-foreground">/{product.slug}</div>
                  </td>
                  <td className="px-4 py-3.5 font-medium">{money(product.priceCents, product.currency)}</td>
                  <td className="px-4 py-3.5"><Badge variant={product.status === "published" ? "success" : "warning"}>{product.status === "published" ? "Published" : "Draft"}</Badge></td>
                  <td className="px-4 py-3.5">
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link to="/sites/$siteId/products/$productId/edit" params={{ siteId, productId: product.id }}>Edit</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => { if (confirm(`Delete "${product.name}"?`)) deleteMut.mutate(product.id); }}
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
