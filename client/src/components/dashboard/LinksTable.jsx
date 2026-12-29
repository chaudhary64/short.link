import Hint from "../ui/Hint";
import NoMatchingLinks from "./NoMatchingLinks";
import { useState } from "react";
import StatusSwitch from "../ui/StatusSwitch";
import { getFavicon, formatRelativeTime } from "../../utils/dashboardUtils";
import { Link } from "react-router";
import { LuCheck, LuChartLine, LuCopy, LuPencil, LuQrCode, LuTrash2 } from "react-icons/lu";

function CopyButton({ shortCode, onCopy }) {
  const [copied, setCopied] = useState(false);

  const handleClick = async () => {
    const ok = await onCopy(shortCode);
    setCopied(ok);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Hint text={copied ? "Copied!" : "Copy link"}>
      <button
        className="g-op"
        aria-label={copied ? "Copied!" : "Copy link"}
        onClick={handleClick}
      >
        {copied ? <LuCheck size={16} aria-hidden /> : <LuCopy size={16} aria-hidden />}
      </button>
    </Hint>
  );
}

const sortableColumns = [
  ["views", "Clicks", "g-right"],
  ["lastClick", "Last click", ""],
  ["status", "Status", "g-center"],
  ["date", "Created", ""],
];

const LinksTable = ({
  filteredLinks,
  isChangingStatus,
  isDeletingLink,
  handleEditClick,
  handleDelete,
  handleCopy,
  handleShowQR,
  changeStatus,
  clearFilters,
}) => {
  const [sortField, setSortField] = useState("lastClick");
  const [sortDir, setSortDir] = useState("desc");

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const sortedLinks = [...filteredLinks].sort((a, b) => {
    if (!sortField) return 0;
    let cmp = 0;
    if (sortField === "views") {
      cmp = (a.views ?? 0) - (b.views ?? 0);
    } else if (sortField === "date") {
      cmp = new Date(a.created_at || 0) - new Date(b.created_at || 0);
    } else if (sortField === "lastClick") {
      cmp = new Date(a.last_click_at || 0) - new Date(b.last_click_at || 0);
    } else if (sortField === "status") {
      cmp = (a.status || "").localeCompare(b.status || "");
    }
    return sortDir === "asc" ? cmp : -cmp;
  });

  const handleToggleStatus = (link) => {
    changeStatus({
      id: link.id,
      status: link.status === "active" ? "disabled" : "active",
    });
  };

  return (
    <div className="hidden lg:block">
      {sortedLinks.length === 0 ? (
        <NoMatchingLinks onClear={clearFilters} />
      ) : (
        <div className="g-table-wrap" role="region" aria-label="Links" tabIndex={0}>
          <table className="g-table g-table--links">
            <thead>
              <tr>
                <th className="g-idx g-center">#</th>
                <th>Short Link</th>
                <th>Destination</th>
                {sortableColumns.map(([field, label, align]) => {
                  const selected = sortField === field;
                  const direction = sortDir === "desc" ? "descending" : "ascending";
                  return (
                    <th
                      key={field}
                      className={`g-sort ${align}`}
                      aria-sort={selected ? direction : undefined}
                    >
                      <button type="button" onClick={() => toggleSort(field)}>
                        {label}
                        <span className="g-tri" aria-hidden>
                          {selected && (sortDir === "desc" ? "▼" : "▲")}
                        </span>
                      </button>
                    </th>
                  );
                })}
                <th className="g-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sortedLinks.map((link, index) => (
                <tr key={link.id}>
                  <td className="g-idx g-tnum g-center">{index + 1}</td>
                  <td>
                    <div className="link-code-cell">
                      <span className="g-code" title={link.short_code}>{link.short_code}</span>
                      <CopyButton shortCode={link.short_code} onCopy={handleCopy} />
                    </div>
                  </td>
                  <td>
                    <span className="g-dest">
                      {getFavicon(link.original_url) && (
                        <img
                          src={getFavicon(link.original_url)}
                          alt=""
                          loading="lazy"
                          onError={(e) =>
                            (e.currentTarget.style.display = "none")
                          }
                        />
                      )}
                      <a
                        href={link.original_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={link.original_url}
                      >
                        {link.original_url.replace(/^https?:\/\//i, "")}
                      </a>
                    </span>
                  </td>
                  <td className="g-right g-tnum">
                    {(link.views ?? 0).toLocaleString()}
                  </td>
                  <td className="g-tnum">
                    {formatRelativeTime(link.last_click_at) ?? "—"}
                  </td>
                  <td className="g-center">
                    <StatusSwitch
                      status={link.status}
                      onChange={() => handleToggleStatus(link)}
                      disabled={isChangingStatus}
                    />
                  </td>
                  <td className="g-tnum">
                    {formatRelativeTime(link.created_at) ?? "—"}
                  </td>
                  <td>
                    <div className="g-ops">
                      <Hint text="View analytics">
                        <Link
                          className="g-op"
                          to={`/analytics?linkId=${link.id}`}
                          aria-label={`View analytics for ${link.short_code}`}
                        >
                          <LuChartLine size={16} aria-hidden />
                        </Link>
                      </Hint>
                      <Hint text="Edit link">
                        <button
                          className="g-op"
                          aria-haspopup="dialog"
                          aria-label={`Edit ${link.short_code}`}
                          onClick={() => handleEditClick(link)}
                        >
                          <LuPencil size={16} aria-hidden />
                        </button>
                      </Hint>
                      <Hint text="Show QR code">
                        <button
                          className="g-op"
                          aria-haspopup="dialog"
                          aria-label={`Show QR code for ${link.short_code}`}
                          onClick={() => handleShowQR(link)}
                        >
                          <LuQrCode size={16} aria-hidden />
                        </button>
                      </Hint>
                      <Hint text="Delete link">
                        <button
                          className="g-op g-op-danger"
                          aria-haspopup="dialog"
                          aria-label={`Delete ${link.short_code}`}
                          onClick={() => handleDelete(link)}
                          disabled={isDeletingLink}
                        >
                          <LuTrash2 size={16} aria-hidden />
                        </button>
                      </Hint>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default LinksTable;
