import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { deleteProduct, getProduct, publishProduct, saveProduct, unpublishProduct } from "@/lib/commerce.functions";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/sites/$siteId/products/$productId/edit")({
  head: () => ({
    meta: [
      { title: "Edit product — Sitebuilder" },
      { name: "description", content: "Update product details, pricing, inventory, images, and publishing status." },
      { property: "og:title", content: "Edit a product in Sitebuilder" },
      { property: "og:description", content: "Manage your product information and online catalog." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductEditor,
});

function ProductEditor() {
  const { siteId, productId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const getFn = useServerFn(getProduct);
  const saveFn = useServerFn(saveProduct);
  const publishFn = useServerFn(publishProduct);
  const unpublishFn = useServerFn(unpublishProduct);
  const deleteFn = useServerFn(deleteProduct);

  const query = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getFn({ data: { id: productId } }),
  });

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [priceCents, setPriceCents] = useState(0);
  const [currency, setCurrency] = useState("USD");
  const [inventory, setInventory] = useState<string>("");
  const [descriptionHtml, setDescription] = useState("");
  const [imagesText, setImagesText] = useState("");
  const [status, setStatus] = useState("draft");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");

  useEffect(() => {
    if (!query.data) return;
    const { product } = query.data;
    setName(product.name);
    setSlug(product.slug);
    setPriceCents(product.priceCents);
    setCurrency(product.currency);
    setInventory(product.inventoryQuantity == null ? "" : String(product.inventoryQuantity));
    setDescription(product.descriptionHtml ?? "");
    setImagesText(product.images.join("\n"));
    setStatus(product.status);
  }, [query.data]);

  const saveMut = useMutation({
    mutationFn: () => {
      setSaved("saving");
      const images = imagesText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const invNum = inventory.trim() === "" ? null : Number(inventory);
      return saveFn({
        data: {
          id: productId,
          name,
          slug,
          priceCents: Math.max(0, Math.round(priceCents)),
          currency: currency.toUpperCase(),
          inventoryQuantity: invNum,
          descriptionHtml: descriptionHtml || null,
          images,
        },
      });
    },
    onSuccess: () => {
      setSaved("saved");
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["products", siteId] });
      setTimeout(() => setSaved("idle"), 1500);
    },
    onError: () => setSaved("idle"),
  });

  const publishMut = useMutation({
    mutationFn: () => status === "published" ? unpublishFn({ data: { id: productId } }) : publishFn({ data: { id: productId } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product", productId] });
      qc.invalidateQueries({ queryKey: ["products", siteId] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: () => deleteFn({ data: { id: productId } }),
    onSuccess: () => navigate({ to: "/sites/$siteId/products", params: { siteId } }),
  });

  if (query.isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6"><div className="h-[32rem] animate-pulse rounded-lg border bg-card" aria-label="Loading product editor" /></div>;
  }
  if (query.error) {
    return <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6"><p role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">{(query.error as Error).message}</p></div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Button asChild variant="ghost" size="sm" className="mb-5 -ml-3 text-muted-foreground">
        <Link to="/sites/$siteId/products" params={{ siteId }}><ArrowLeft />All products</Link>
      </Button>

      <PageHeader
        title="Edit product"
        description="Keep your catalog details, price, and availability up to date."
        actions={
          <>
            <Badge variant={status === "published" ? "success" : "warning"}>{status === "published" ? "Published" : "Draft"}</Badge>
            {saved === "saving" ? <span className="text-xs text-muted-foreground">Saving…</span> : saved === "saved" ? <span role="status" className="text-xs text-success">Saved</span> : null}
            <Button variant="outline" onClick={() => saveMut.mutate()} disabled={saveMut.isPending}>Save changes</Button>
            <Button onClick={() => publishMut.mutate()} disabled={publishMut.isPending}>
              {publishMut.isPending ? "Updating…" : status === "published" ? "Unpublish" : "Publish"}
            </Button>
          </>
        }
      />

      {saveMut.error || publishMut.error || deleteMut.error ? (
        <p role="alert" className="mb-6 rounded-lg border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
          {((saveMut.error || publishMut.error || deleteMut.error) as Error).message}
        </p>
      ) : null}

      <div className="space-y-6">
        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-5 text-sm font-semibold">Product details</h2>
          <div className="grid gap-5">
            <div className="space-y-2">
              <Label htmlFor="product-name">Product name</Label>
              <Input id="product-name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
              <div className="space-y-2">
                <Label htmlFor="product-slug">Product address</Label>
                <Input id="product-slug" value={slug} onChange={(e) => setSlug(e.target.value)} className="font-mono" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-currency">Currency</Label>
                <Input id="product-currency" value={currency} maxLength={3} onChange={(e) => setCurrency(e.target.value.toUpperCase())} className="uppercase" />
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="product-price">Price ({currency})</Label>
                <Input id="product-price" type="number" min={0} step="0.01" value={(priceCents / 100).toString()} onChange={(e) => setPriceCents(Math.round((Number(e.target.value) || 0) * 100))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-inventory">Inventory</Label>
                <Input id="product-inventory" type="number" min={0} value={inventory} onChange={(e) => setInventory(e.target.value)} placeholder="Unlimited" />
                <p className="text-xs text-muted-foreground">Leave blank for unlimited stock.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5">
          <h2 className="mb-5 text-sm font-semibold">Media and description</h2>
          <div className="grid gap-5">
            <div className="space-y-2">
              <Label htmlFor="product-images">Image URLs</Label>
              <Textarea id="product-images" value={imagesText} onChange={(e) => setImagesText(e.target.value)} rows={4} placeholder="https://…" className="font-mono text-xs" />
              <p className="text-xs text-muted-foreground">Add one complete image URL per line.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-description">Description (HTML)</Label>
              <Textarea id="product-description" value={descriptionHtml} onChange={(e) => setDescription(e.target.value)} rows={9} placeholder="<p>Describe your product…</p>" className="font-mono text-xs leading-6" />
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 flex justify-end border-t pt-5">
        <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" disabled={deleteMut.isPending} onClick={() => { if (confirm(`Delete "${name}"? This cannot be undone.`)) deleteMut.mutate(); }}>
          <Trash2 />{deleteMut.isPending ? "Deleting…" : "Delete product"}
        </Button>
      </div>
    </div>
  );
}
