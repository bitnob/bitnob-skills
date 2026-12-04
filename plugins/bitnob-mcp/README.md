# Bitnob MCP server plugin

Gives Claude Code tools for the Bitnob API: check balances, look up transactions, quote payouts and more. The server runs on your machine and signs requests there, so your client secret never leaves it. It's read-only by default.

`server/bitnob-mcp.js` is the whole server in one file, copied from a [bitnob/bitnob-mcp release](https://github.com/bitnob/bitnob-mcp/releases) after its checksum and build attestation were checked. `server/VERSION` says which release.

## Set it up

Set your sandbox credentials in the environment Claude Code starts from, then install the plugin:

```bash
export BITNOB_CLIENT_ID="your sandbox client ID"
export BITNOB_CLIENT_SECRET="your sandbox client secret"
```

```
/plugin install bitnob-mcp@bitnob
```

Your machine's IP address must be on the credentials' allowlist in the Bitnob dashboard.

The plugin starts the server with its default settings: read-only, with the `balances`, `exchange-rates` and `transactions` toolsets. With live credentials, reads of account data need the `--production` flag, which the plugin doesn't pass, so use sandbox credentials. To change the settings, for example to turn on writes, add the server yourself with `claude mcp add` instead, and pass the flags described in the [bitnob-mcp README](https://github.com/bitnob/bitnob-mcp#what-it-can-do).
