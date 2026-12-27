import { useState } from "react";
import { Link } from "react-router";
import { LuArrowUpRight, LuChartLine, LuChevronDown, LuCopy, LuKeyRound, LuLink2, LuList, LuPencil } from "react-icons/lu";
import { shortLinkUrl } from "../config/urls";
import { useToast } from "../features/toast/useToast.jsx";
import "../styles/pages/mcp-guide.css";

const endpoint = shortLinkUrl("mcp");
const clients = [
  {
    name: "Claude Code",
    help: "Merge this into .mcp.json in your project root. Restart Claude Code and check /mcp.",
    config: JSON.stringify({
      mcpServers: {
        shortlink: {
          type: "http",
          url: endpoint,
          headers: { Authorization: "Bearer ${SHORTLINK_KEY}" },
        },
      },
    }, null, 2),
    docs: "https://code.claude.com/docs/en/mcp",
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
];

function ClientSetup() {
  const [client, setClient] = useState(clients[0]);
  return (
    <details className="mcp-config">
      <summary>Setup by client <LuChevronDown /></summary>
      <div className="mcp-clients" role="group" aria-label="MCP client">
        {clients.map((item) => (
          <button key={item.name} type="button" aria-pressed={client === item}
            onClick={() => setClient(item)}>
            {item.name}
          </button>
        ))}
      </div>
      <p>Set <code>SHORTLINK_KEY</code> to your short.link API key in the environment running your client. {client.help}</p>
      <div className="mcp-snippet">
        <pre>{client.config}</pre>
        <Copy value={client.config} label={`Copy ${client.name} configuration`} />
      </div>
      <a href={client.docs} target="_blank" rel="noreferrer">{client.name} documentation &#8599;</a>
    </details>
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

function Copy({ value, label }) {
  const toast = useToast();
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.info("Copied", label);
    } catch {
      toast.warning("Copy failed", "Select the text and copy it manually.");
    }
  }
  return <button type="button" className="mcp-copy" title={label} aria-label={label} onClick={copy}><LuCopy /></button>;
}

export default function McpGuide() {
  return (
    <div className="page mcp-guide">
      <header className="page-head">
        <div>
          <h1 className="page-title">MCP Guide</h1>
          <p className="page-desc">Connect an AI assistant to short.link with the Model Context Protocol (MCP).</p>
        </div>
        <Link to="/settings#developer" className="ui-btn ui-btn--sm">
          <LuKeyRound /> Manage API keys <LuArrowUpRight />
        </Link>
      </header>
      <div className="mcp-grid">
        <section className="panel">
          <h2>Connect your assistant</h2>
          <ol>
            <li>
              <h3>Create an API key</h3>
              <p>In <Link to="/settings#developer">API keys</Link>, choose Read for reports. Add Write to create or edit links. Copy the key when it appears. It’s shown only once.</p>
            </li>
            <li>
              <h3>Add a remote MCP server</h3>
              <p>Choose Streamable HTTP in your client and enter this server URL.</p>
              <div className="mcp-snippet"><code>{endpoint}</code><Copy value={endpoint} label="Copy server URL" /></div>
              <p>For manual setup, set the Authorization header to <code>Bearer YOUR_API_KEY</code>. Replace the placeholder in your client’s private settings only.</p>
              <ClientSetup />
            </li>
            <li>
              <h3>Test the connection</h3>
              <p>Connect to short.link. With Read access, ask “Show my active short links.” Review the tool request before approving it.</p>
            </li>
          </ol>
        </section>
        <section className="panel">
          <h2>Available tools <span>{tools.length}</span></h2>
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
        </section>
      </div>
    </div>
  );
}
