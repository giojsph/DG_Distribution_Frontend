import { Printer } from "lucide-react";

/**
 * Dedicated printable-page shell per CLAUDE.md: forces a light/white
 * background regardless of the app's normal dark theme (standard print
 * convention — dark UI wastes ink and reads badly on paper), shows a
 * company header with a generation timestamp and the active filters, and
 * hides everything non-printable via `print:hidden`. Table headers repeat
 * across pages via `thead { display: table-header-group }`.
 *
 * This is a plain component, not a router layout — printable pages render
 * it directly rather than nesting under DashboardLayout, so none of the
 * app chrome (sidebar, header, nav) is even in the DOM to hide.
 */
export default function PrintLayout({ title, generatedAt, filtersSummary, children }) {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="max-w-5xl mx-auto px-8 py-8 print:p-0">
        <div className="flex justify-end mb-4 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-semibold hover:bg-gray-700 transition-colors"
          >
            <Printer className="w-4 h-4" strokeWidth={2} />
            Print
          </button>
        </div>

        <div className="border-b-2 border-gray-900 pb-4 mb-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-lg font-bold tracking-tight">DG Distribution</p>
              <h1 className="text-base font-semibold text-gray-700 mt-0.5">{title}</h1>
            </div>
            <p className="text-xs text-gray-500 text-right shrink-0">Generated {generatedAt}</p>
          </div>
          {filtersSummary && <p className="text-xs text-gray-500 mt-2">{filtersSummary}</p>}
        </div>

        {children}

        <style>{`
          @media print {
            @page { margin: 1.5cm; }
            thead { display: table-header-group; }
            tr { break-inside: avoid; }
          }
        `}</style>
      </div>
    </div>
  );
}
