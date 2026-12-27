import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateLink, updateLinkStatus, deleteLink } from "../../api/links";
import { useToast } from "../../features/toast/useToast.jsx";
import EditLinkSheet from "../links/EditLinkSheet";
import LinksFilterBar from "./LinksFilterBar";
import LinksMobileList from "./LinksMobileList";
import LinksTable from "./LinksTable";
import QRCodeModal from "../ui/QRCodeModal";
import DeleteLinkModal from "../ui/DeleteLinkModal";
import { shortLinkUrl } from "../../config/urls";

const LinkManagement = ({
  links,
  searchQuery,
  onSearchChange: setSearchQuery,
  statusFilter,
  setStatusFilter,
}) => {
  const [editingLink, setEditingLink] = useState(null);
  const [qrModalLink, setQrModalLink] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const queryClient = useQueryClient();
  const toast = useToast();

  const q = searchQuery.trim().toLowerCase();
  const filteredLinks = links.filter((l) => {
    const matchesSearch =
      !q ||
      shortLinkUrl(l.short_code).toLowerCase().includes(q) ||
      l.original_url?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all";

  const statusCounts = {
    all: links.length,
    active: links.filter((l) => l.status === "active").length,
    disabled: links.filter((l) => l.status === "disabled").length,
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const refreshLinks = () => {
    for (const key of ["LINKS_INFO", "OVERVIEW", "OVERVIEW_PREV", "OVERVIEW_TOP_LINKS", "ANALYTICS"]) {
      queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const edit = useMutation({
    mutationFn: updateLink,
    onSuccess: (_data, { shortCode }) => {
      toast.success("Link updated", shortCode
        ? "Use the new short URL and QR code from now on."
        : "The short URL and QR code are unchanged.");
      setEditingLink(null);
      refreshLinks();
    },
  });

  const { mutate: changeStatus, isPending: isChangingStatus } = useMutation({
    mutationFn: updateLinkStatus,
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["LINKS_INFO"] });
      const previous = queryClient.getQueryData(["LINKS_INFO"]);
      queryClient.setQueryData(["LINKS_INFO"], (old) => ({
        ...old,
        data: {
          ...old?.data,
          links: old?.data?.links?.map((l) =>
            l.id === id ? { ...l, status } : l,
          ),
        },
      }));
      return { previous };
    },
    onError: (_err, _vars, context) => {
      queryClient.setQueryData(["LINKS_INFO"], context.previous);
      toast.error("Status update failed", "Could not change the link status.");
    },
    onSuccess: (_data, { status }) => {
      toast.success(
        status === "active" ? "Link activated" : "Link paused",
        status === "active"
          ? "The link is now active and accepting traffic."
          : "The link is now paused and will not redirect.",
      );
    },
    onSettled: refreshLinks,
  });

  const { mutate: removeLink, isPending: isDeletingLink } = useMutation({
    mutationFn: deleteLink,
    onError: () => {
      toast.error(
        "Delete failed",
        "Could not delete the link. Please try again.",
      );
    },
    onSuccess: () => {
      setDeleteTarget(null);
      toast.success("Link deleted", "The link has been permanently removed.");
    },
    onSettled: refreshLinks,
  });

  const handleDelete = (link) => {
    setDeleteTarget(link);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    removeLink({ id: deleteTarget.id });
  };

  const handleCopy = async (shortUrl) => {
    try {
      await navigator.clipboard.writeText(shortLinkUrl(shortUrl));
      toast.success("Copied!", "Short URL copied to clipboard.");
      return true;
    } catch {
      toast.error("Copy failed", "Could not copy to clipboard.");
      return false;
    }
  };

  const handleShowQR = (link) => setQrModalLink(link);

  const commonProps = {
    filteredLinks,
    isChangingStatus,
    isDeletingLink,
    handleEditClick: (link) => {
      edit.reset();
      setEditingLink(link);
    },
    handleDelete,
    handleCopy,
    handleShowQR,
    changeStatus,
  };

  return (
    <section className="links-manager flex flex-col gap-4">
      <LinksFilterBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        hasActiveFilters={hasActiveFilters}
        clearFilters={clearFilters}
        statusCounts={statusCounts}
      />
      <LinksMobileList {...commonProps} clearFilters={clearFilters} />
      <LinksTable {...commonProps} clearFilters={clearFilters} />
      {editingLink && (
        <EditLinkSheet
          link={editingLink}
          onClose={() => !edit.isPending && setEditingLink(null)}
          onSave={edit.mutate}
          saving={edit.isPending}
          error={edit.error}
        />
      )}
      <QRCodeModal
        open={!!qrModalLink}
        onClose={() => setQrModalLink(null)}
        shortCode={qrModalLink?.short_code || ""}
        shortUrl={qrModalLink ? shortLinkUrl(qrModalLink.short_code) : ""}
      />
      <DeleteLinkModal
        open={!!deleteTarget}
        onClose={() => !isDeletingLink && setDeleteTarget(null)}
        link={deleteTarget}
        isDeleting={isDeletingLink}
        onConfirm={confirmDelete}
      />
    </section>
  );
};

export default LinkManagement;
