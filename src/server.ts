import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import * as z from 'zod/v4';
import { findOrder, listOrders, orderStatusSchema, sortedAuditEvents } from './data.js';

// stdout carries the MCP protocol, so never console.log() here; use console.error().

const readOnly = { readOnlyHint: true, openWorldHint: false };

const orderIdInput = z.object({
  orderId: z.string().describe('Exact purchase order id, for example "PO-1003"'),
});

function jsonResult(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}

function orderNotFound(orderId: string) {
  return {
    content: [
      {
        type: 'text' as const,
        text: `Order not found: no purchase order has the id "${orderId}". Use list_orders to see valid ids.`,
      },
    ],
    isError: true,
  };
}

function createServer(): McpServer {
  const server = new McpServer({ name: 'purchase-orders', version: '1.0.0' });

  server.registerTool(
    'list_orders',
    {
      title: 'List purchase orders',
      description:
        'List purchase orders, optionally only those with a given status. Use this to browse orders, ' +
        'to answer questions such as "what is waiting for approval?", or to find an order id from a ' +
        'supplier or requester name. Returns id, supplier, amount, currency, status and requester for each ' +
        'order. Orders use different currencies, so do not add or compare amounts across currencies ' +
        'without converting them.',
      inputSchema: z.object({
        status: orderStatusSchema
          .optional()
          .describe('Only return orders with this status. Omit to return all orders.'),
      }),
      annotations: readOnly,
    },
    async ({ status }) =>
      jsonResult(
        listOrders(status).map(({ id, supplier, amount, currency, status, requester }) => ({
          id,
          supplier,
          amount,
          currency,
          status,
          requester,
        })),
      ),
  );

  server.registerTool(
    'get_order_status',
    {
      title: 'Get purchase order details',
      description:
        'Get the current status and full details of one purchase order by its id: supplier, amount, ' +
        'currency, status, requester and created date. Use this when the order id is known; if it is not, ' +
        'call list_orders first. For who approved, rejected or signed the order and when, use ' +
        'list_audit_events. Returns a "not found" message if the id does not exist.',
      inputSchema: orderIdInput,
      annotations: readOnly,
    },
    async ({ orderId }) => {
      const order = findOrder(orderId);
      if (!order) return orderNotFound(orderId);
      const { auditEvents, ...details } = order;
      return jsonResult(details);
    },
  );

  server.registerTool(
    'list_audit_events',
    {
      title: 'List purchase order audit events',
      description:
        'Get the audit trail of one purchase order by its id: who did what and when (created, submitted, ' +
        'approved, rejected, signed), oldest first, with UTC timestamps. Use this for questions about an ' +
        "order's history, such as who approved it or how long approval took. Returns a \"not found\" " +
        'message if the id does not exist.',
      inputSchema: orderIdInput,
      annotations: readOnly,
    },
    async ({ orderId }) => {
      const order = findOrder(orderId);
      return order ? jsonResult(sortedAuditEvents(order)) : orderNotFound(orderId);
    },
  );

  return server;
}

serveStdio(createServer);
