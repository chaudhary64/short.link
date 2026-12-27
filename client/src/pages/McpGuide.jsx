import { useState } from "react";
import { Link } from "react-router";
import { LuArrowUpRight, LuChartLine, LuChevronDown, LuCopy, LuKeyRound, LuLink2, LuList, LuPencil } from "react-icons/lu";
import { shortLinkUrl } from "../config/urls";
import { useToast } from "../features/toast/useToast.jsx";
import "../styles/pages/mcp-guide.css";

const endpoint = shortLinkUrl("mcp");
const agentPrompt = `Help me connect short.link over Streamable HTTP at ${endpoint}. Configure the Authorization header as Bearer followed by the value of SHORTLINK_KEY. Show me where to store this key privately. Never ask me to paste it in chat. Verify the connection by listing up to five active links with list_links. Ask before making changes.`;

const clients = [
  {
    name: "Claude Code",
    help: "Merge this into .mcp.json in your project root. Restart Claude Code and check /mcp.",
    config: `{
  "mcpServers": {
    "shortlink": {
      "type": "http", "url": "${endpoint}",
      "headers": { "Authorization": "Bearer \${SHORTLINK_KEY}" }
    }
  }
}`,
  },
  {
    name: "Codex",
    help: "Add this table to ~/.codex/config.toml. Restart Codex and check the server in MCP settings.",
    config: `[mcp_servers.shortlink]
url = "${endpoint}"
bearer_token_env_var = "SHORTLINK_KEY"`,
    docs: "https://developers.openai.com/codex/mcp/",
  },
  {
    name: "OpenAI API",
    help: "Add this object to the tools array in a server-side JavaScript Responses API request. Use a public HTTPS endpoint instead of localhost. ChatGPT connectors cannot use this API key directly.",
    config: `{
  type: "mcp",
  server_label: "shortlink",
  server_url: "${endpoint.startsWith("https://") ? endpoint : "https://your-domain.example/mcp"}",
  authorization: process.env.SHORTLINK_KEY,
  require_approval: "always"
}`,
    docs: "https://developers.openai.com/api/docs/guides/tools-connectors-mcp",
  },
  {
    name: "curl",
    help: "Run in a Bash shell to list the MCP tools without changing your links.",
    config: `curl -sS "${endpoint}" \\
  -H "Authorization: Bearer $SHORTLINK_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`,
  },
  {
    name: "Agent prompt",
    help: "Paste this into an assistant that can configure MCP servers.",
    config: agentPrompt,
  },
];

function ClientSetup() {
  const [client, setClient] = useState(clients[0]);
  return (
    <section className="panel mcp-setup">
      <div className="mcp-heading">
        <div>
          <h2>Connect your agent</h2>
          <p>Copy a setup prompt or choose your client below.</p>
        </div>
        <Copy value={agentPrompt} label="Copy for your agent" primary>Copy for your agent</Copy>
      </div>
      <div className="mcp-clients" role="group" aria-label="MCP client">
        {clients.map((item) => (
          <button key={item.name} type="button" aria-pressed={client === item}
            onClick={() => setClient(item)}>
            {item.name}
          </button>
        ))}
      </div>
      <div className="mcp-code">
        <div className="mcp-heading">
          <p>{client.help}</p>
          <Copy value={client.config} label={`Copy ${client.name} example`}>Copy</Copy>
        </div>
        <pre>{client.config.split(/(SHORTLINK_KEY)/).map((part, i) =>
          part === "SHORTLINK_KEY" ? <mark key={i}>{part}</mark> : part
        )}</pre>
      </div>
      <div className="mcp-heading mcp-help">
        <p>Store your <Link to="/settings#developer">API key</Link> privately as <code>SHORTLINK_KEY</code>. Choose Read for reports and Write to create or edit links.</p>
        {client.docs && <a href={client.docs} target="_blank" rel="noreferrer">{client.name} docs <LuArrowUpRight /></a>}
      </div>
      <h3>Other clients &middot; Streamable HTTP</h3>
      <dl>
        <dt>Server URL</dt>
        <dd><code>{endpoint}</code><Copy value={endpoint} label="Copy server URL" /></dd>
        <dt>Authorization</dt>
        <dd><code>Bearer YOUR_API_KEY</code><Copy value="Bearer YOUR_API_KEY" label="Copy authorization template" /></dd>
      </dl>
    </section>
  );
}

const tools = [
  {
    name: "list_links", icon: LuList, scope: "Read",
    summary: "List destinations, status and click counts.",
    prompt: "Show me five active links with their IDs and click counts.",
  },
  {
    name: "get_analytics", icon: LuChartLine, scope: "Read",
    summary: "See clicks, top links and countries by date range.",
    prompt: "Which links and countries drove the most clicks in the last 30 days?",
  },
  {
    name: "create_short_link", icon: LuLink2, scope: "Write",
    summary: "Shorten a URL with an optional custom code.",
    prompt: "Shorten https://example.com/news using the code news.",
  },
  {
    name: "update_destination", icon: LuPencil, scope: "Write",
    summary: "Change the destination while keeping the same short code.",
    prompt: "Change link ID 42 to point to https://example.com/latest.",
    note: "Replace 42 with your link ID. Finding it with list_links also requires Read.",
  },
];

function Copy({ value, label, children, primary }) {
  const toast = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.info("Copied", label);
    } catch {
      toast.warning("Copy failed", "Select the text and copy it manually.");
    }
  }
  return <button type="button" className={primary ? "ui-btn mcp-primary" : "mcp-copy"} title={label} aria-label={label} onClick={copy}><LuCopy />{children}</button>;
}

export default function McpGuide() {
  return (
    <div className="page mcp-guide">
      <header className="page-head">
        <div>
          <h1 className="page-title">MCP Guide</h1>
          <p className="page-desc">Connect an AI assistant to short.link with the Model Context Protocol (MCP).</p>
        </div>
        <Link to="/settings#developer" className="ui-btn ui-btn--secondary ui-btn--sm">
          <LuKeyRound /> Manage API keys <LuArrowUpRight />
        </Link>
      </header>
      <div className="mcp-grid">
        <ClientSetup />
        <section className="panel">
          <h2>Available tools <span>{tools.length}</span></h2>
          <div className="mcp-tools">
          {tools.map(({ name, icon: Icon, scope, summary, prompt, note }) => (
            <details key={name} className="mcp-tool">
              <summary>
                <Icon aria-hidden />
                <code>{name}</code>
                <small data-scope={scope}>{scope}</small>
                <LuChevronDown aria-hidden />
                <p>{summary}</p>
              </summary>
              <div className="mcp-snippet"><p>{prompt}</p><Copy value={prompt} label={`Copy ${name} prompt`} /></div>
              {note && <p>{note}</p>}
            </details>
          ))}
          </div>
        </section>
      </div>
    </div>
  );
}
