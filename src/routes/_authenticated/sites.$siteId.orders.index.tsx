import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShoppingBag } from "lucide-react";
import { getSite } from "@/lib/sites.functions";
import { listOrders, updateOrderStatus } from "@/lib/commerce.functions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

export const Route = createFileRoute("/_authenticated/sites/$siteId/orders/")({
  head: () => ({
    meta: [
      { title: "Orders — Sitebuilder" },
      { name: "description", content: "Review customer orders and update their fulfillment status." },
      { property: "og:title", content: "Orders in Sitebuilder" },
      { property: "og:description", content: "Manage orders placed through your website." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OrdersIndex,
});

function money(cents: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}

const STATUSES = ["pending", "confirmed", "fulfilled", "cancelled"] as const;

function OrdersIndex() {
  const { siteId } = Route.useParams();
  const qc = useQueryClient();
  const getSiteFn = useServerFn(getSite);
  const listFn = useServerFn(listOrders);
  const updateFn = useServerFn(updateOrderStatus);
  const siteQuery = useQuery({ queryKey: ["site", siteId], queryFn: () => getSiteFn({ data: { id: siteId } }) });
  const ordersQuery = useQuery({ queryKey: ["orders", siteId], queryFn: () => listFn({ data: { siteId } }) });
  const updateMut = useMutation({
    mutationFn: (input: { id: string; status: (typeof STATUSES)[number] }) => updateFn({ data: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders", siteId] }),
  });
  const orders = ordersQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        title="Orders"
        description="Review new orders and keep their fulfillment status up to date."
        actions={<Button asChild variant="outline"><Link to="/sites/$siteId/products" params={{ siteId }}>Manage products</Link></Button>}
      />

      {ordersQuery.isLoading ? (
        <div className="h-64 animate-pulse rounded-lg border bg-card" aria-label="Loading orders" />
      ) : ordersQuery.error ? (
        <div role="alert" className="rounded-lg border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive">
          {(ordersQuery.error as Error).message}
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders yet"
          description={siteQuery.data ? `Orders placed through ${siteQuery.data.name}'s shop will appear here.` : "Orders placed through your shop will appear here."}
          action={<Button asChild variant="outline"><Link to="/sites/$siteId/products" params={{ siteId }}>View products</Link></Button>}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b bg-muted/35 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Customer</th>
                <th scope="col" className="px-4 py-3">Total</th>
                <th scope="col" className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b transition-colors last:border-0 hover:bg-muted/25">
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3.5">
                    <div className="font-medium">{order.customerName}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{order.customerEmail}</div>
                  </td>
                  <td className="px-4 py-3.5 font-medium">{money(order.totalCents, order.currency)}</td>
                  <td className="px-4 py-3.5">
                    <div className="w-40 space-y-1">
                      <Label htmlFor={`order-status-${order.id}`} className="sr-only">Order status</Label>
                      <NativeSelect
                        id={`order-status-${order.id}`}
                        value={order.status}
                        disabled={updateMut.isPending}
                        onChange={(event) => updateMut.mutate({ id: order.id, status: event.target.value as (typeof STATUSES)[number] })}
                        className="h-9"
                      >
                        {STATUSES.map((status) => <option key={status} value={status}>{status.charAt(0).toUpperCase() + status.slice(1)}</option>)}
                      </NativeSelect>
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
