import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { LuArrowRight, LuCheck, LuCopy, LuKeyRound, LuTerminal } from "react-icons/lu";
import { SiModelcontextprotocol, SiNodedotjs } from "react-icons/si";
import { shortLinkUrl } from "../../config/urls";
import { useToast } from "../../features/toast/useToast.jsx";
import Logo from "../ui/Logo";
import Reveal from "./Reveal";

// The three keycaps share a footprint. Project each glyph onto its top face.
function Keycaps() {
  return (
    <svg className="l-keycaps" viewBox="0 0 330 112" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="key-edge">
          <stop stopColor="#e7eff1" /><stop offset=".5" stopColor="#b8cdd1" />
          <stop offset=".5" stopColor="#9db6bc" /><stop offset="1" stopColor="#d2e0e2" />
        </linearGradient>
        <linearGradient id="key-face" x2=".4" y2="1">
          <stop stopColor="#fff" /><stop offset="1" stopColor="#eaf3f4" />
        </linearGradient>
        <linearGradient id="key-teal" x2=".8" y2="1">
          <stop stopColor="#20b1ae" /><stop offset="1" stopColor="#006272" />
        </linearGradient>
        <path id="key-base" d="M-46 -4 L-8 -26 Q0 -30 8 -26 L46 -4 Q53 0 46 4 L8 26 Q0 30 -8 26 L-46 4 Q-53 0 -46 -4Z" />
        <g id="key-shell" stroke="#97b1b8" strokeWidth=".85">
          <use href="#key-base" y="19" fill="#bdd0d4" stroke="none" />
          <path d="M-49.5 0v13q0 2 3.5 4L-8 39q8 4 16 0l38-22q3.5-2 3.5-4V0" fill="url(#key-edge)" />
          <use href="#key-base" fill="url(#key-face)" />
          <use href="#key-base" transform="scale(.92)" stroke="white" />
        </g>
      </defs>
      <g stroke="#89b5ba" strokeLinejoin="round">
        <path d="M67 65l40 23 51-30 54 31 46-27M63 39l49-28 52 30 50-29 53 30" strokeDasharray="3 4" />
        <path d="M53 52h223" strokeWidth="5" stroke="#d2e6e8" />
        <path d="M53 52h223" stroke="#168790" />
        <circle cx="111" cy="52" r="3" fill="#008991" stroke="#fff" />
        <circle cx="219" cy="52" r="3" fill="#008991" stroke="#fff" />
      </g>
      <g transform="translate(54 46)">
        <use href="#key-shell" />
        <LuTerminal transform="matrix(1.4 -.81 1.4 .81 -34 0)" size={24} color="#153846" />
      </g>
      <g transform="translate(276 46)">
        <use href="#key-shell" />
        <SiModelcontextprotocol transform="matrix(1.32 -.76 1.32 .76 -32 0)" size={24} color="#153846" />
      </g>
      <g transform="translate(165 36) scale(1.12)">
        <use href="#key-base" y="29" fill="#a2dcd9" />
        <use href="#key-base" y="24" fill="#43c2ba" />
        <use href="#key-base" y="20" fill="#073b49" />
        <use href="#key-shell" y="3" />
        <path d="M-49.5 0v11q0 2 3.5 4L-8 37q8 4 16 0l38-22q3.5-2 3.5-4V0" fill="#064854" />
        <use href="#key-base" fill="url(#key-teal)" stroke="#076777" />
        <use href="#key-base" transform="scale(.95)" stroke="#89ece5" strokeWidth=".7" />
        <Logo
          width="32" height="32" className="l-key-logo"
          transform="matrix(.95 -.55 .95 .55 -30.4 0)"
          style={{ "--logo-ink": "#fff", "--logo-teal": "#a4fff0" }}
        />
      </g>
    </svg>
  );
}

const destination = "https://example.com/trail";
const endpoint = shortLinkUrl("api/links");
const examples = [
  {
    name: "cURL", icon: LuTerminal,
    code: `url="${endpoint}"

curl --request POST "$url" \\
  --silent --show-error \\
  --fail-with-body \\
  -H "Authorization: Bearer $SHORTLINK_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "originalUrl": "${destination}"
  }'`,
  },
  {
    name: "Node.js", icon: SiNodedotjs,
    code: `const url = "${endpoint}";
const key = process.env.SHORTLINK_KEY;
const res = await fetch(url, {
  method: "POST",
  headers: {
    Authorization: "Bearer " + key,
    "Content-Type": "application/json"
  },
  body: JSON.stringify({ originalUrl: "${destination}" })
});
console.log(await res.json());`,
  },
  {
    name: "MCP", icon: SiModelcontextprotocol,
    code: `{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "create_short_link",
    "arguments": { "originalUrl": "${destination}" }
  }
}`,
  },
];

function Snippet({ code }) {
  const lines = code.split("\n");
  return (
    <pre className="l-dev-source"><code>{lines.map((line, i) => (
      <span key={i} className="l-dev-line">
        {line.split(/("[^"]*"|--[\w-]+|-[Hd]|\b(?:curl|const|await|fetch|POST)\b)/g).map((part, j) =>
          j % 2 ? <span key={j} className={part.startsWith('"') ? "string" : "keyword"}>{part}</span> : part
        )}
        {i < lines.length - 1 && "\n"}
      </span>
    ))}</code></pre>
  );
}

function CopyButton({ code }) {
  const toast = useToast();
  const [status, setStatus] = useState("Copy");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
      timer.current = setTimeout(() => setStatus("Copy"), 2000);
    } catch {
      setStatus("Copy");
      toast.error("Clipboard unavailable", "Select the code and copy it manually.");
    }
  }
  return (
    <button type="button" className="l-dev-copy" onClick={copy} aria-live="polite">
      {status === "Copied" ? <LuCheck aria-hidden /> : <LuCopy aria-hidden />}
      {status}
    </button>
  );
}

function Console() {
  const [example, setExample] = useState(examples[0]);
  const mcp = example.name === "MCP";
  return (
    <div className="l-dev-console">
      <div className="l-dev-toolbar">
        <fieldset aria-label="Code example">
          {examples.map(item => (
            <label key={item.name}>
              <input type="radio" name="code-example" checked={item === example} onChange={() => setExample(item)} />
              <item.icon size={17} aria-hidden />
              {item.name}
            </label>
          ))}
        </fieldset>
        <CopyButton key={example.name} code={example.code} />
      </div>
      <div className="l-dev-editor">
        <div className="l-dev-snippets">
          {examples.map(item => (
            <div key={item.name} style={{ visibility: item === example ? "visible" : "hidden" }}>
              <Snippet code={item.code} />
            </div>
          ))}
        </div>
        <p className="l-dev-hint">
          <LuKeyRound size={16} aria-hidden />
          {mcp ? <span>Use a write key as the bearer token at <code>{shortLinkUrl("mcp")}</code>.</span>
            : <span>Set <code>SHORTLINK_KEY</code> to an API key with write access.</span>}
        </p>
      </div>
      <div className="l-dev-output">
        <img src="/examples/trail.webp" alt="" width="46" height="46" loading="lazy" />
        <div>
          <span>Example result</span>
          <strong>short.link/x7k2</strong>
        </div>
        <span className="l-dev-status"><LuCheck aria-hidden />{mcp ? "Tool result" : "201 Created"}</span>
      </div>
    </div>
  );
}

export default function DeveloperSection({ isAuthenticated }) {
  return (
    <section className="l-section l-section--hair l-section--mist" id="developers" aria-labelledby="dev-title">
      <div className="l-wrap l-dev-cols">
        <div>
          <Keycaps />
          <Reveal emphasis="chat." as="h2" id="dev-title" className="l-h2" text={"Create links from\ncode or chat."} />
          <p className="l-lead">
            Create links and update destinations with the REST API or MCP. Give your assistant read-only access to list links and check clicks.
          </p>
          <Link to={isAuthenticated ? "/settings#developer" : "/signup"} className="l-text-link">
            {isAuthenticated ? "Manage API keys" : "Sign up for an API key"} <LuArrowRight size={17} aria-hidden />
          </Link>
        </div>
        <Console />
      </div>
    </section>
  );
}
