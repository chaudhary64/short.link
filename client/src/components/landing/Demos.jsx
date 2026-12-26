function Chrome({ url, tag }) {
  return (
    <div className="l-chrome">
      <span className="l-chrome-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="l-chrome-url">{url}</span>
      {tag ? <span className="l-chrome-tag">{tag}</span> : null}
    </div>
  );
}

export function DevDemo() {
  return (
    <div className="l-panel l-dev-panel">
      <Chrome url="api.short.link/v1/links" tag="Scoped key" />
      <pre className="l-code l-code--flush">
        <span className="c"># create a link with a scoped key</span>
        {"\n"}
        <span className="k">curl</span> -X POST https://api.short.link/v1/links<span className="l-code-bs"> \</span>{"\n"}
        {"  "}-H <span className="s">&quot;Authorization: Bearer sk_write_…&quot;</span><span className="l-code-bs"> \</span>{"\n"}
        {"  "}-d <span className="s">&apos;{"{"}&quot;url&quot;:&quot;example.com/spring&quot;{"}"}&apos;</span>
        {"\n\n"}
        <span className="c"># the MCP endpoint exposes the same tools</span>
        {"\n"}
        <span className="s">create_short_link</span> · <span className="s">list_links</span> ·{" "}
        <span className="s">get_analytics</span> · <span className="s">update_destination</span>
      </pre>
      {/* What comes back, which is the half of the call a developer reads second. */}
      <div className="l-code-res">
        <span className="l-code-status">201</span>
        <code>
          <span className="q">&quot;code&quot;</span>:<span className="v">&quot;kR7mQ2&quot;</span>,{" "}
          <span className="q">&quot;short&quot;</span>:<span className="v">&quot;short.link/kR7mQ2&quot;</span>
        </code>
      </div>
    </div>
  );
}
