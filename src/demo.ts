// Starts the server as a child process and calls each tool through a real MCP client.
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';

const calls: { name: string; arguments: Record<string, string> }[] = [
  { name: 'list_orders', arguments: {} },
  { name: 'list_orders', arguments: { status: 'pending_approval' } },
  { name: 'get_order_status', arguments: { orderId: 'PO-1003' } },
  { name: 'get_order_status', arguments: { orderId: 'PO-9999' } },
  { name: 'list_audit_events', arguments: { orderId: 'PO-1005' } },
  { name: 'list_audit_events', arguments: { orderId: 'PO-9999' } },
  { name: 'list_orders', arguments: { status: 'cancelled' } },
];

const client = new Client({ name: 'purchase-orders-demo', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL('./server.js', import.meta.url))],
});

try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  console.log(`Tools: ${tools.map((tool) => tool.name).join(', ')}`);

  for (const call of calls) {
    const result = await client.callTool(call);
    console.log(`\n> ${call.name} ${JSON.stringify(call.arguments)}${result.isError ? '  [isError]' : ''}`);
    for (const block of result.content) {
      if (block.type === 'text') console.log(block.text);
    }
  }
} finally {
  await client.close();
}
