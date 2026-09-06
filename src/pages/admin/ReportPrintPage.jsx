import { useEffect, useRef } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import PrintLayout from "../../layouts/PrintLayout";
import useSalesReport from "../../hooks/useSalesReport";
import useInventoryReport from "../../hooks/useInventoryReport";
import useAgentPerformanceReport from "../../hooks/useAgentPerformanceReport";
import { formatCurrency, formatDateTime } from "../../utils/format";

const TITLES = {
  sales: "Sales Report",
  inventory: "Inventory Report",
  agents: "Agent Performance Report",
};

/**
 * Printable version of one report type, opened in a new tab from
 * ReportsPage with the same filters carried over as query params. Fetches
 * only the report matching `:type` — the other two hooks stay disabled.
 */
export default function ReportPrintPage() {
  const { type } = useParams();
  const [searchParams] = useSearchParams();
  const from = searchParams.get("from") || undefined;
  const to = searchParams.get("to") || undefined;
  const userId = searchParams.get("user_id") || undefined;

  const salesQuery = useSalesReport({ from, to, userId, enabled: type === "sales" });
  const inventoryQuery = useInventoryReport({ enabled: type === "inventory" });
  const agentsQuery = useAgentPerformanceReport({ from, to, userId, enabled: type === "agents" });

  const query = type === "sales" ? salesQuery : type === "inventory" ? inventoryQuery : agentsQuery;

  const printedRef = useRef(false);
  useEffect(() => {
    if (query.isSuccess && !printedRef.current) {
      printedRef.current = true;
      // Give the table a moment to paint before the print dialog steals focus.
      const t = setTimeout(() => window.print(), 300);
      return () => clearTimeout(t);
    }
  }, [query.isSuccess]);

  const filtersSummary = [
    from && `From ${from}`,
    to && `To ${to}`,
    userId && "Filtered to one agent",
  ]
    .filter(Boolean)
    .join(" · ") || "All records";

  const generatedAt = new Date().toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <PrintLayout title={TITLES[type] || "Report"} generatedAt={generatedAt} filtersSummary={filtersSummary}>
      {query.isLoading ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : query.isError ? (
        <p className="text-sm text-red-600">
          {query.error?.response?.data?.message || "Failed to load report."}
        </p>
      ) : type === "sales" ? (
        <SalesPrintTable data={query.data?.data} />
      ) : type === "inventory" ? (
        <InventoryPrintTable data={query.data?.data} />
      ) : (
        <AgentsPrintTable records={query.data?.data ?? []} />
      )}
    </PrintLayout>
  );
}

function SalesPrintTable({ data }) {
  const summary = data?.summary;
  const records = data?.records ?? [];
  return (
    <>
      {summary && (
        <SummaryRow
          items={[
            ["Transactions", summary.transaction_count],
            ["Gross sales", formatCurrency(summary.gross_sales)],
            ["Discounts", formatCurrency(summary.discounts)],
            ["Net sales", formatCurrency(summary.net_sales)],
          ]}
        />
      )}
      <PrintTable
        columns={["Date", "Agent", "Store", "Items", "Subtotal", "Discount", "Total", "Promo"]}
        rows={records.map((r) => [
          formatDateTime(r.createdAt),
          r.storeVisit?.user?.name || "—",
          r.storeVisit?.customer?.store_name || "—",
          (r.items ?? []).length,
          formatCurrency(r.subtotal_amount),
          formatCurrency(r.discount_amount),
          formatCurrency(r.total_amount),
          r.promoCode?.code || "—",
        ])}
        emptyMessage="No sales in this range."
      />
    </>
  );
}

function InventoryPrintTable({ data }) {
  const summary = data?.summary;
  const records = data?.records ?? [];
  return (
    <>
      {summary && (
        <SummaryRow
          items={[
            ["Products", summary.product_count],
            ["Warehouse units", summary.warehouse_units],
            ["Low stock", summary.low_stock_count],
            ["Out of stock", summary.out_of_stock_count],
          ]}
        />
      )}
      <PrintTable
        columns={["Product", "Model", "Brand", "Warehouse qty", "Reorder at", "Store qty"]}
        rows={records.map((r) => [
          r.product_name,
          r.model?.model_name || "—",
          r.model?.brand?.brand_name || "—",
          r.inventory?.quantity ?? 0,
          r.inventory?.reorder_level ?? "—",
          (r.storeInventory ?? []).reduce((sum, s) => sum + (s.quantity || 0), 0),
        ])}
        emptyMessage="No products found."
      />
    </>
  );
}

function AgentsPrintTable({ records }) {
  return (
    <PrintTable
      columns={["Agent", "Assigned", "Visited", "Unvisited", "Reports", "Sales count", "Total sales"]}
      rows={records.map((r) => [
        r.name || r.email || "—",
        r.assigned_stores,
        r.visited_stores,
        r.unvisited_stores,
        r.reports_created,
        r.sales_count,
        formatCurrency(r.total_sales),
      ])}
      emptyMessage="No agent activity in this range."
    />
  );
}

function SummaryRow({ items }) {
  return (
    <div className="grid grid-cols-4 gap-3 mb-5">
      {items.map(([label, value]) => (
        <div key={label} className="border border-gray-300 rounded-lg p-2.5">
          <p className="text-base font-bold">{value}</p>
          <p className="text-[10px] text-gray-500 uppercase tracking-wide mt-0.5">{label}</p>
        </div>
      ))}
    </div>
  );
}

function PrintTable({ columns, rows, emptyMessage }) {
  if (rows.length === 0) {
    return <p className="text-sm text-gray-500">{emptyMessage}</p>;
  }
  return (
    <table className="w-full text-left text-xs border-collapse">
      <thead>
        <tr className="border-b-2 border-gray-900">
          {columns.map((c, i) => (
            <th key={c} className={`py-2 pr-3 font-semibold ${i > 0 ? "text-right" : ""}`}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-gray-200">
            {row.map((cell, j) => (
              <td key={j} className={`py-1.5 pr-3 ${j > 0 ? "text-right tabular-nums" : ""}`}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
