/** Order fulfilment statuses, in the only order they can move through. */
export const ORDER_STATUSES = [
  { value: "OPEN", label: "Open", hint: "In progress" },
  { value: "IN_TRANSIT", label: "In transit", hint: "On its way" },
  { value: "DELIVERED", label: "Delivered", hint: "Completed" },
];

/** The status an order can move to next, or null once delivered. */
export function nextOrderStatus(status) {
  const i = ORDER_STATUSES.findIndex((s) => s.value === status);
  return i >= 0 && i < ORDER_STATUSES.length - 1 ? ORDER_STATUSES[i + 1] : null;
}
