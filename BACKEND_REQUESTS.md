# Open items tracker

Requests raised after the field-sales release. Backend repo: `DG_Distribution_Backend`
(changes are uncommitted there; migration `20261216000000_add_order_status_bad_stock_wholesale_price`).

**To try them:** rebuild the backend so the new migration runs (`docker compose up --build`
runs `prisma migrate deploy` on start). All three schema changes are additive, with defaults, so
existing rows stay valid.

## Done

| # | Item | Frontend | Backend |
|---|------|----------|---------|
| 1 | Sales Quota not working | `SetQuotaModal` sends start/end of day in Manila time; dates shown in Manila time | (the bug was the midnight-UTC end date; see note below) |
| 2 | Order suggestions: best seller first | `StoreOrderModal` ranks by 30-day units sold at the store, with #1, #2, #3 badges | none |
| 3 | Order status (Open / In transit / Delivered) | Status filter, badge and "Mark in transit / Mark delivered" (with confirm) on Orders; status shown in the agent's "View order" | `CustomerOrder.status` (default OPEN), `PATCH /api/orders/:id/status` (admin; forward one step only), `status` filter on `GET /api/orders` |
| 4 | Good stock / Bad stock | Inventory shows Good and Bad columns; new "Good & bad stock" dialog (mark bad, restore, write off) | `Inventory.bad_quantity` (default 0); `quantity` stays the good stock; `PATCH /api/inventory/:product_id/stock/bad` with `action` MARK_BAD / RESTORE / WRITE_OFF; products list returns `bad_stock` |
| 5 | Price 1 / Price 2 | Product form has Price 1 (regular) and Price 2 (wholesale, optional); product table shows both; the agent picks Price 1 or Price 2 when placing an order | `Product.wholesale_price` (nullable); `CustomerOrder.price_type` (PRICE_1 / PRICE_2); the chosen price is copied onto each order line; Price 2 is rejected when a product has none |
| 6 | My Performance "Actual" includes what customers order | no change needed (it shows what the API returns) | Delivered customer orders (final quantity x price) count as sales for every brand on the order, month-to-date and daily, dated by delivery |
| 7 | Quota total includes customer orders | no change needed | `QuotaRepository.salesTotal` adds delivered order value to SALE totals |
| 8 | Remove the agent "Sale" button; a sale counts once the item is delivered | "Sale" button, its dialog and hook removed from My Routes; copy on My Performance and the order screen says sales count once delivered | `CustomerOrder.delivered_at` (set when an admin marks the order Delivered; migration `20261216180000_add_order_delivered_at`); Performance, quota and the admin dashboard's monthly sales count only DELIVERED orders, by delivery time |

## Behaviour to know about

- **Existing quotas** saved before the fix still end at midnight UTC, so their last day is still not counted. Re-saving the period creates a second record with correct bounds (the old one stays listed).
- **A sale is a delivered order.** An order placed by an agent adds nothing to Actual, quota or the dashboard until an admin marks it Delivered; it then counts on the delivery day (Manila). Orders already Delivered before this change use their order time as the delivery time. Past SALE transactions still count (the API and reports still read them), but the app no longer lets an agent create new ones.
- **Order status** only moves forward: Open → In transit → Delivered. Only admins can change it. Orders that existed before this change read as Open.
- **Good/bad stock:** stock IN, deduct, low-stock alerts and the store suggestions all keep using good stock (`quantity`). Mark bad is logged as an ADJUSTMENT and restore as an IN movement. Write-off is not logged (stock movements have no reason field).
- **Reports** (`/api/report` sales report) still list SALE transactions only, so delivered orders do not appear there yet.

## Suggestion basis (done)

- Before: `suggested_quantity = max(0, 30-day OUT units for this store − counted quantity)`. A store counted for the first time, or one with no recorded OUT movements, got no suggestions.
- Now (migration `20261216120000_add_visit_count_depletion`): each visit count stores `previous_quantity` (the shelf count at the store's previous counted visit) and `units_depleted` = previous count + stock delivered since − this count (never below 0). Delivered stock is the previous visit's order, once its status is DELIVERED.
- With an earlier count, `suggested_quantity = units_depleted` (restock what sold). With no earlier count it falls back to the 30-day rule. The visit count is returned best seller first.
- Example: iPhone 15 → 5, RELX 15 → 10, tissue 15 → 12 now suggests iPhone 10, RELX 5, tissue 3, in that order.
- Counts are compared per store, using the earlier visit date (or earlier creation time on the same date).

## Not done
- The Postman collection and `FEATURE_IMPLEMENTATION_REPORT.md` in the backend repo were not updated.
- No automated tests exist in either repo; the new rules were checked with throwaway scripts, a type-check and manual runs in the browser.
