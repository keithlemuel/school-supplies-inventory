import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { cn } from "cn";

import { Empty } from "@/components/empty";
import { SubmitButton } from "@/components/form";
import { LinkButton } from "@/components/link-button";
import { PageHeader } from "@/components/page-header";
import { PageBoundary } from "@/components/page-boundary";
import { Pager } from "@/components/pager";
import { getCurrentUser } from "@/features/auth/session";
import { setOrderPaid } from "@/features/orders/actions";
import { PaymentBadge } from "@/features/orders/components/payment-badge";
import { getUnpaidSummary, listDeliveryReceipts, type PaymentFilter } from "@/features/orders/queries";
import { count, date, money } from "@/lib/format";

export const metadata: Metadata = { title: "Orders" };

const SHOW: { key: PaymentFilter | undefined; label: string }[] = [
  { key: undefined, label: "All orders" },
  { key: "unpaid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
];

async function Content({ searchParams }: PageProps<"/orders">) {
  await getCurrentUser();
  const params = await searchParams;
  const payment = SHOW.find((option) => option.key && option.key === params.show)?.key;
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);
  const [{ rows: receipts, hasMore }, unpaid] = await Promise.all([
    listDeliveryReceipts({ payment, page }),
    getUnpaidSummary(),
  ]);
  const pageHref = (target: number) => {
    const query = new URLSearchParams();
    if (payment) query.set("show", payment);
    if (target > 1) query.set("page", String(target));
    return query.size > 0 ? `/orders?${query}` : "/orders";
  };

  return (
    <>
      <PageHeader
        title="Orders"
        description="What customers ordered and were given. Each order has its delivery receipt, ready to print."
        actions={
          <LinkButton href="/orders/new">
            <Plus /> New order
          </LinkButton>
        }
      />

      {unpaid.count > 0 ? (
        <p className="mb-4 flex flex-wrap items-baseline gap-x-2 rounded-md border border-aging/30 bg-aging/8 px-4 py-3">
          <strong className="tabular font-heading text-xl text-aging">{money(unpaid.total)}</strong>
          <span>
            still to collect from {count(unpaid.count)} unpaid {unpaid.count === 1 ? "order" : "orders"}.
          </span>
        </p>
      ) : null}

      {receipts.length > 0 || payment ? (
        <nav aria-label="Filter orders" className="mb-4 flex flex-wrap gap-1.5">
          {SHOW.map((option) => {
            const active = option.key === payment;
            return (
              <Link
                key={option.label}
                href={option.key ? `/orders?show=${option.key}` : "/orders"}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex h-8 items-center rounded-full border px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/40",
                  active ? "border-board bg-board text-white" : "border-input bg-white hover:bg-muted",
                )}
              >
                {option.label}
              </Link>
            );
          })}
        </nav>
      ) : null}

      {receipts.length === 0 && payment ? (
        <Empty title={payment === "unpaid" ? "Every order is paid" : "No paid orders yet"} action={<LinkButton href="/orders" variant="outline">Show all orders</LinkButton>}>
          {payment === "unpaid" ? "Nothing left to collect." : "Mark an order paid once the customer settles it."}
        </Empty>
      ) : receipts.length === 0 ? (
        <Empty title="No orders yet" action={<LinkButton href="/orders/new">Make the first order</LinkButton>}>
          When a school or office orders, list what they are getting. The items come off the stock and the delivery
          receipt is made for you.
        </Empty>
      ) : (
        // One table for every screen. On a phone (below sm) the header row is
        // hidden and each order is laid out as a card: who it was sold to and
        // the total, then the delivery number and date, then the payment with
        // its button. The max-sm classes are that phone layout.
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[44rem] text-left text-[0.95rem] max-sm:block max-sm:min-w-0">
            <thead className="border-b text-sm whitespace-nowrap text-muted-foreground max-sm:hidden">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Delivery No.</th>
                <th className="px-4 py-2.5 font-semibold">Date</th>
                <th className="px-4 py-2.5 font-semibold">Sold to</th>
                <th className="px-4 py-2.5 text-right font-semibold">Items</th>
                <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                <th className="px-4 py-2.5 font-semibold">Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y max-sm:block">
              {receipts.map((receipt) => (
                <tr
                  key={receipt.id}
                  className="hover:bg-muted/50 max-sm:relative max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-1 max-sm:px-4 max-sm:py-3"
                >
                  <td className="tabular px-4 py-3 max-sm:col-start-1 max-sm:row-start-2 max-sm:block max-sm:p-0 max-sm:wrap-anywhere">
                    {/* On a phone the link covers the whole card, so a tap anywhere on it opens the order. */}
                    <Link
                      href={`/orders/${receipt.id}`}
                      className="font-semibold text-link underline-offset-4 outline-none hover:underline focus-visible:underline max-sm:after:absolute max-sm:after:inset-0"
                    >
                      <span className="sm:hidden">No. </span>
                      {receipt.number}
                    </Link>
                  </td>
                  <td className="tabular px-4 py-3 whitespace-nowrap max-sm:col-start-2 max-sm:row-start-2 max-sm:block max-sm:p-0 max-sm:text-right max-sm:text-muted-foreground">
                    {date(receipt.deliveredOn)}
                  </td>
                  <td className="px-4 py-3 font-medium max-sm:col-start-1 max-sm:row-start-1 max-sm:block max-sm:p-0 max-sm:font-semibold max-sm:wrap-anywhere">
                    {receipt.customerName}
                  </td>
                  <td className="tabular px-4 py-3 text-right max-sm:col-start-1 max-sm:row-start-3 max-sm:block max-sm:self-center max-sm:p-0 max-sm:text-left max-sm:text-sm max-sm:text-muted-foreground">
                    {count(receipt.lineCount)}
                    <span className="sm:hidden"> {receipt.lineCount === 1 ? "item" : "items"}</span>
                  </td>
                  <td className="tabular px-4 py-3 text-right font-semibold whitespace-nowrap max-sm:col-start-2 max-sm:row-start-1 max-sm:block max-sm:p-0">
                    {money(receipt.total)}
                  </td>
                  <td className="px-4 py-2 max-sm:col-start-2 max-sm:row-start-3 max-sm:block max-sm:self-center max-sm:justify-self-end max-sm:p-0">
                    {receipt.paidOn ? (
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <PaymentBadge paid />
                        <span className="tabular text-sm whitespace-nowrap text-muted-foreground">{date(receipt.paidOn)}</span>
                      </span>
                    ) : (
                      <form
                        action={async () => {
                          "use server";
                          await setOrderPaid(receipt.id, true);
                        }}
                        // Lifted above the card-wide link, so Mark paid gets its own taps.
                        className="flex items-center gap-2 max-sm:relative"
                      >
                        <PaymentBadge paid={false} />
                        <SubmitButton variant="outline" size="sm" pendingLabel="Saving…" className="h-7 px-2.5 max-sm:h-10 max-sm:px-3.5">
                          Mark paid
                        </SubmitButton>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pager page={page} hasMore={hasMore} hrefFor={pageHref} previousLabel="Newer" nextLabel="Older" />
    </>
  );
}

export default function OrdersPage(props: PageProps<"/orders">) {
  return (
    <PageBoundary>
      <Content {...props} />
    </PageBoundary>
  );
}
