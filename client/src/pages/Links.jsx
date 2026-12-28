import { StatePanel, LoadError } from "../components/ui/StatePanel";
import Skeleton from "../components/ui/Skeleton.jsx";
import LoadingLabel from "../components/ui/LoadingLabel.jsx";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LuCheck, LuCopy, LuDownload, LuPlus } from "react-icons/lu";
import { createLink, getAllLinks } from "../api/links";
import { useAuthToken } from "../features/auth/useAuthActions";
import { useToast } from "../features/toast/useToast.jsx";
import { isTypingTarget } from "../utils/keyboard";
import LinkManagement from "../components/dashboard/LinkManagement";
import CreateLinkSheet from "../components/links/CreateLinkSheet";
import { POLL_INTERVAL_MS, REFETCH_ON_WINDOW_FOCUS } from "../config/polling";
import { shortLinkUrl } from "../config/urls";

const csvEscape = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const exportLinksCsv = (links) => {
  const header = [
    "short_code",
    "short_url",
    "destination",
    "status",
    "clicks",
    "created_at",
    "last_click_at",
  ];
  const rows = links.map((link) => [
    link.short_code,
    shortLinkUrl(link.short_code),
    link.original_url,
    link.status,
    link.views ?? 0,
    link.created_at,
    link.last_click_at ?? "",
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map(csvEscape).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `short-link-links-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
};

const LinksPage = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const accessToken = useAuthToken();
  const [params, setParams] = useSearchParams();
  const [createOpen, setCreateOpen] = useState(params.get("create") === "1");
  const [statusFilter, setStatusFilter] = useState("all");
  const searchQuery = params.get("q") ?? "";

  const {
    data: linkInfo,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["LINKS_INFO"],
    queryFn: getAllLinks,
    enabled: !!accessToken,
    retry: 1,
    refetchInterval: POLL_INTERVAL_MS,
    refetchOnWindowFocus: REFETCH_ON_WINDOW_FOCUS,
  });

  const links = linkInfo?.data?.links ?? [];

  useEffect(() => {
    if (params.get("create") === "1") {
      /* eslint-disable-next-line react-hooks/set-state-in-effect */
      setCreateOpen(true);
      const next = new URLSearchParams(params);
      next.delete("create");
      setParams(next, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    const handler = (event) => {
      if (event.key.toLowerCase() !== "n" || event.metaKey || event.ctrlKey) {
        return;
      }
      if (document.querySelector('[aria-modal="true"]') || isTypingTarget(event.target)) return;
      event.preventDefault();
      setCreateOpen(true);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const { mutate: createNewLink, isPending: isCreatingLink } = useMutation({
    mutationFn: createLink,
    onSuccess: (res) => {
      const shortCode = res?.data?.link?.short_code;
      const shortUrl = shortCode ? shortLinkUrl(shortCode) : null;
      toast.success(
        "Link created",
        shortUrl || "It is active and tracking clicks.",
        shortUrl
          ? {
              duration: 7000,
              action: {
                label: "Copy link",
                doneLabel: "Copied",
                icon: <LuCopy size={12} aria-hidden />,
                doneIcon: <LuCheck size={12} aria-hidden />,
                onClick: async () => {
                  try {
                    await navigator.clipboard.writeText(shortUrl);
                    return true;
                  } catch {
                    toast.error("Copy failed", "Could not copy to clipboard.");
                    return false;
                  }
                },
              },
            }
          : undefined,
      );
      queryClient.invalidateQueries({ queryKey: ["LINKS_INFO"] });
      queryClient.invalidateQueries({ queryKey: ["OVERVIEW"] });
      queryClient.invalidateQueries({ queryKey: ["OVERVIEW_TOP_LINKS"] });
      setSearch("");
      setStatusFilter("all");
      setCreateOpen(false);
    },
    onError: (err) => {
      toast.error(
        "Creation failed",
        err.response?.data?.message || "Check the destination URL and try again.",
      );
    },
  });

  const isEmpty = !isLoading && !isError && links.length === 0;
  const activeCount = links.filter((link) => link.status === "active").length;
  const pausedCount = links.length - activeCount;

  const setSearch = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set("q", value);
    else next.delete("q");
    setParams(next, { replace: true });
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1 className="page-title">Links</h1>
          <p className="page-desc">
            {isEmpty ? "Manage destinations and download QR codes." : isError ? "Link counts unavailable" : isLoading ? (
              <LoadingLabel size={12}>Loading your links…</LoadingLabel>
            ) : (
              `${links.length} ${
                links.length === 1 ? "link" : "links"
              } · ${activeCount} active · ${pausedCount} paused`
            )}
          </p>
        </div>
        {!isEmpty && (
          <div className="page-actions">
            <button
              type="button"
              className="ui-btn ui-btn--secondary ui-btn--sm"
              onClick={() => exportLinksCsv(links)}
              disabled={!links.length}
            >
              <LuDownload className="w-3.5 h-3.5" aria-hidden />
              Export CSV
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--sm"
              onClick={() => setCreateOpen(true)}
            >
              <LuPlus className="w-3.5 h-3.5" aria-hidden />
              New link
            </button>
          </div>
        )}
      </header>

      {isError && (
        <LoadError title="Could not load your links" onRetry={refetch} busy={isFetching} />
      )}

      {!isError && isLoading && (
        <div className="g-table-wrap" aria-busy="true">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              style={{
                display: "grid",
                gridTemplateColumns: "150px 1fr 90px 90px",
                gap: 16,
                padding: "14px 16px",
                borderTop: row ? "1px solid var(--line)" : 0,
              }}
            >
              {[0, 1, 2, 3].map((cell) => (
                <Skeleton
                  key={cell}
                  height={12}
                  width={cell === 1 ? "70%" : "55%"}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {isEmpty && (
        <StatePanel
          title="No links yet"
          body="Create a short link, then download its QR code. You can change the destination later without reprinting it."
          action={
            <button type="button" className="ui-btn" onClick={() => setCreateOpen(true)}>
              <LuPlus size={16} aria-hidden /> Create a link
            </button>
          }
        />
      )}

      {!isError && !isLoading && links.length > 0 && (
        <LinkManagement
          links={links}
          searchQuery={searchQuery}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
        />
      )}

      <CreateLinkSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={createNewLink}
        isCreating={isCreatingLink}
      />
    </div>
  );
};

export default LinksPage;
