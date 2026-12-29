import Hint from "../ui/Hint";
import NoMatchingLinks from "./NoMatchingLinks";
import { useState } from "react";
import StatusSwitch from "../ui/StatusSwitch";
import { getFavicon, formatRelativeTime } from "../../utils/dashboardUtils";
import { Link } from "react-router";
import { LuChartLine, LuCopy, LuPencil, LuQrCode, LuTrash2 } from "react-icons/lu";

const LinksMobileList = ({
  filteredLinks,
  isChangingStatus,
  handleEditClick,
  handleDelete,
  handleCopy,
  handleShowQR,
  changeStatus,
  clearFilters,
}) => {
  const [copiedCode, setCopiedCode] = useState(null);

  const handleRowCopy = async (link) => {
    const ok = await handleCopy(link.short_code);
    if (ok) {
      setCopiedCode(link.id);
      setTimeout(() => setCopiedCode(null), 1500);
    }
  };

  const handleToggleStatus = (link) => {
    changeStatus({
      id: link.id,
      status: link.status === "active" ? "disabled" : "active",
    });
  };

  return (
    <div className="g-mobile lg:hidden">
      {filteredLinks.length === 0 ? (
        <NoMatchingLinks onClear={clearFilters} />
      ) : (
        filteredLinks.map((link) => (
          <article key={link.id} className="g-mcard">
            <div className="g-mcard-top">
              <span className="g-code flex items-center gap-1.5 min-w-0">
                {getFavicon(link.original_url) && (
                  <img
                    src={getFavicon(link.original_url)}
                    alt=""
                    loading="lazy"
                    className="w-4 h-4 shrink-0"
                    onError={(e) =>
                      (e.currentTarget.style.display = "none")
                    }
                  />
                )}
                <Hint text={copiedCode === link.id ? "Copied!" : "Copy short link"}>
                  <button
                    onClick={() => handleRowCopy(link)}
                    className="g-code bg-none border-none cursor-pointer p-0 text-left truncate"
                    aria-label="Copy short link"
                  >
                    {link.short_code}
                  </button>
                </Hint>
              </span>
              <StatusSwitch
                status={link.status}
                onChange={() => handleToggleStatus(link)}
                disabled={isChangingStatus}
              />
            </div>
            <a
              className="g-mcard-url"
              href={link.original_url}
              target="_blank"
              rel="noopener noreferrer"
              title={link.original_url}
            >
              {link.original_url}
            </a>
            <div className="g-mcard-meta">
              <span>{(link.views ?? 0).toLocaleString()} clicks</span>
              <span>
                Created {formatRelativeTime(link.created_at) ?? "—"}
              </span>
            </div>
            <div className="g-mcard-ops">
              <button className="g-op" onClick={() => handleRowCopy(link)}>
                {copiedCode === link.id ? (
                  "Copied"
                ) : (
                  <>
                    <LuCopy size={14} aria-hidden /> Copy
                  </>
                )}
              </button>
              <Link
                className="g-op"
                to={`/analytics?linkId=${link.id}`}
                aria-label={`View analytics for ${link.short_code}`}
              >
                <LuChartLine size={14} aria-hidden /> Analytics
              </Link>
              <button
                className="g-op"
                onClick={() => handleEditClick(link)}
              >
                <LuPencil size={14} aria-hidden /> Edit
              </button>
              <button className="g-op" onClick={() => handleShowQR(link)}>
                <LuQrCode size={14} aria-hidden /> QR
              </button>
              <button
                className="g-op g-op-danger"
                onClick={() => handleDelete(link)}
              >
                <LuTrash2 size={14} aria-hidden /> Delete
              </button>
            </div>
          </article>
        ))
      )}
    </div>
  );
};

export default LinksMobileList;
