import { readFileSync } from 'node:fs';
import * as z from 'zod/v4';

export const orderStatusSchema = z.enum(['draft', 'pending_approval', 'approved', 'rejected', 'signed']);

const auditEventSchema = z.object({
  action: z.enum(['created', 'submitted', 'approved', 'rejected', 'signed']),
  actor: z.string(),
  timestamp: z.iso.datetime(),
});

const orderSchema = z.object({
  id: z.string(),
  supplier: z.string(),
  amount: z.number().positive(),
  currency: z.string().length(3),
  status: orderStatusSchema,
  requester: z.string(),
  createdDate: z.iso.date(),
  auditEvents: z.array(auditEventSchema),
});

export type OrderStatus = z.infer<typeof orderStatusSchema>;
export type AuditEvent = z.infer<typeof auditEventSchema>;
export type Order = z.infer<typeof orderSchema>;

// Read once at startup; a malformed file stops the server instead of serving bad data.
// The relative path works from both src/ and dist/.
const orders: readonly Order[] = z
  .array(orderSchema)
  .parse(JSON.parse(readFileSync(new URL('../data/orders.json', import.meta.url), 'utf8')));

export function listOrders(status?: OrderStatus): Order[] {
  return orders.filter((order) => status === undefined || order.status === status);
}

export function findOrder(id: string): Order | undefined {
  return orders.find((order) => order.id === id);
}

export function sortedAuditEvents(order: Order): AuditEvent[] {
  return order.auditEvents.toSorted((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}
