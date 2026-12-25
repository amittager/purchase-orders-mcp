# purchase-orders-mcp

A small, read-only MCP server over a demo purchase-orders dataset. All data is fictional and lives in [data/orders.json](data/orders.json).

## What is MCP?

The Model Context Protocol (MCP) is an open standard for connecting AI applications to external tools and data. A server describes the tools it offers, and the model in a client such as Claude Code decides when to call them.

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `list_orders` | `status` (optional): `draft`, `pending_approval`, `approved`, `rejected` or `signed` | id, supplier, amount, currency, status and requester of each order |
| `get_order_status` | `orderId` | Full details of one order, or "Order not found" |
| `list_audit_events` | `orderId` | Who did what and when, oldest first, or "Order not found" |

## Run it

Requires Node.js 20 or later.

```sh
npm install
npm run build
npm run demo    # calls every tool and prints the results
npm start       # runs the server itself
```

`npm start` prints nothing and waits: the server talks to an MCP client over stdin/stdout. Normally the client starts it for you.

## Connect it to Claude Code

Build first, then use the absolute path to `dist/server.js` on your machine.

**Terminal:**

```sh
claude mcp add --transport stdio purchase-orders -- node "/absolute/path/to/purchase-orders-mcp/dist/server.js"
```

This registers the server for the current project only. Add `--scope user` before the name to use it in all your projects.

**VS Code extension:** type `/mcp` in the prompt box, click **Add server**, choose stdio, and enter the same name, command (`node`) and path.

Run `/mcp` to check that `purchase-orders` is connected.

## Example question

> Which purchase orders are waiting for approval, and when was each one submitted?
