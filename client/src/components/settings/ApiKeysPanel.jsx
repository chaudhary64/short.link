import { LoadError, StatePanel } from "../ui/StatePanel";
import Skeleton from "../ui/Skeleton.jsx";
import Spinner from "../ui/Spinner.jsx";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LuCopy, LuKeyRound, LuTriangleAlert } from "react-icons/lu";
import Sheet from "../ui/Sheet";
import ModalSheet from "../ui/ModalSheet";
import Button from "../ui/Button";
import { formatDateTime } from "../../utils/format";
import { useToast } from "../../features/toast/useToast.jsx";
import { createApiKey, getApiKeys, revokeApiKey } from "../../api/keys";

const SCOPES = [
  { value: "read", label: "Read", hint: "List links and read analytics" },
  {
    value: "write",
    label: "Write",
    hint: "Create, edit, pause and delete links",
  },
];

const scopeLabel = (scope) =>
  SCOPES.find((option) => option.value === scope)?.label ?? scope;

function RevokeModal({ apiKey, onClose, onConfirm, isPending }) {
  if (!apiKey) return null;

  return (
    <ModalSheet
      open
      onClose={onClose}
      ariaLabel="Revoke API key confirmation"
      header={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--surface)] flex items-center justify-center border border-[var(--danger)] shrink-0">
            <LuTriangleAlert className="w-5 h-5 text-[var(--danger)]" />
          </div>
          <div>
            <h3 className="g-modal-title">Revoke this key?</h3>
            <p className="g-modal-sub settings-key-name">{apiKey.name}</p>
          </div>
        </div>
      }
      footer={
        <>
          <Button
            variant="destructive"
            size="medium"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? "Revoking…" : "Revoke key"}
          </Button>
          <Button
            variant="secondary"
            size="medium"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
        </>
      }
    >
      <div className="g-modal-sub leading-relaxed">
        Anything using <code className="settings-code">{apiKey.prefix}…</code>{" "}
        stops working immediately. This cannot be undone.
      </div>
    </ModalSheet>
  );
}

export default function ApiKeysPanel() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createStep, setCreateStep] = useState("form");
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState(["read"]);
  const [createdToken, setCreatedToken] = useState("");
  const [revokingKey, setRevokingKey] = useState(null);

  const {
    data: keysData,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["API_KEYS"],
    queryFn: getApiKeys,
  });

  const apiKeys = keysData?.data?.apiKeys ?? [];

  const openCreate = () => {
    setName("");
    setScopes(["read"]);
    setCreatedToken("");
    setCreateStep("form");
    setIsCreateOpen(true);
  };

  // Dropping the token on close keeps the plaintext key in state only while the
  // sheet is actually showing it.
  const closeCreate = () => {
    if (createMutation.isPending) return;
    createMutation.reset();
    setIsCreateOpen(false);
    setCreatedToken("");
    setCreateStep("form");
  };

  const createMutation = useMutation({
    mutationFn: createApiKey,
    gcTime: 0,
    onSuccess: (res) => {
      setCreatedToken(res?.data?.token ?? "");
      setCreateStep("token");
      queryClient.invalidateQueries({ queryKey: ["API_KEYS"] });
      toast.success(
        "API key created",
        "Copy it now — the full key is only shown once.",
      );
    },
    onError: (err) => {
      toast.error(
        "Could not create key",
        err.response?.data?.message || "Please try again.",
      );
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id) => revokeApiKey(id),
    onSuccess: () => {
      setRevokingKey(null);
      queryClient.invalidateQueries({ queryKey: ["API_KEYS"] });
      toast.success("Key revoked", "That key can no longer authenticate.");
    },
    onError: (err) => {
      toast.error(
        "Could not revoke key",
        err.response?.data?.message || "Please try again.",
      );
    },
  });

  const toggleScope = (value) => {
    setScopes((current) =>
      current.includes(value)
        ? current.filter((scope) => scope !== value)
        : [...current, value],
    );
  };

  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(createdToken);
      toast.success("Copied", "API key copied to your clipboard.");
    } catch {
      toast.error("Copy failed", "Select the key and copy it manually.");
    }
  };

  const createButton = (
    <button
      type="button"
      className="ui-btn"
      style={{ marginLeft: "auto" }}
      onClick={openCreate}
    >
      <LuKeyRound className="w-3.5 h-3.5" />
      Create key
    </button>
  );

  const canCreate = name.trim().length > 0 && scopes.length > 0;

  const submit = (event) => {
    event.preventDefault();
    if (!canCreate || createMutation.isPending) return;
    createMutation.mutate({ name: name.trim(), scopes });
  };

  return (
    <>
      <RevokeModal
        apiKey={revokingKey}
        onClose={() => !revokeMutation.isPending && setRevokingKey(null)}
        onConfirm={() => revokeMutation.mutate(revokingKey.id)}
        isPending={revokeMutation.isPending}
      />

      <Sheet
        open={isCreateOpen}
        onClose={closeCreate}
        title={createStep === "token" ? "Copy your key" : "Create an API key"}
        description={
          createStep === "token"
            ? "This is the only time the full key is shown."
            : "Name the key and choose what it may do."
        }
        footer={
          createStep === "token" ? (
            <button type="button" className="ui-btn" onClick={closeCreate}>
              Done
            </button>
          ) : (
            <>
              <button
                type="button"
                className="ui-btn ui-btn--secondary"
                onClick={closeCreate}
                disabled={createMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="create-api-key-form"
                className="ui-btn"
                disabled={!canCreate || createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <>
                    <Spinner size={14} />
                    Creating…
                  </>
                ) : (
                  "Create key"
                )}
              </button>
            </>
          )
        }
      >
        {createStep === "form" ? (
          <form
            id="create-api-key-form"
            className="g-form settings-form"
            onSubmit={submit}
          >
            <div className="ui-field">
              <label className="ui-label" htmlFor="api-key-name">
                Name
              </label>
              <input
                id="api-key-name"
                className="ui-input"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Claude Desktop"
                maxLength={80}
                required
                disabled={createMutation.isPending}
              />
              <p className="settings-hint">
                Choose a name you’ll recognize later.
              </p>
            </div>

            <fieldset
              disabled={createMutation.isPending}
              className="settings-scopes"
            >
              <legend className="ui-label">Permissions</legend>
              {SCOPES.map((scope) => (
                <label key={scope.value} className="settings-scope">
                  <input
                    type="checkbox"
                    checked={scopes.includes(scope.value)}
                    onChange={() => toggleScope(scope.value)}
                  />
                  <span>
                    <span className="settings-row-title">{scope.label}</span>
                    <span className="settings-row-desc">{scope.hint}</span>
                  </span>
                </label>
              ))}{" "}
              {scopes.length === 0 && (
                <p className="settings-error" role="alert">
                  Choose at least one permission.
                </p>
              )}
            </fieldset>
          </form>
        ) : (
          <div className="ui-field">
            <span className="ui-label">Your new API key</span>
            <code className="settings-token settings-code">{createdToken}</code>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="ui-btn"
                autoFocus
                onClick={copyToken}
              >
                <LuCopy className="w-3.5 h-3.5" />
                Copy key
              </button>
            </div>
            <p className="settings-hint">
              Store it somewhere safe. If you lose it, revoke it and create a
              new one.
            </p>
          </div>
        )}
      </Sheet>

      <div className="panel-head">
        <h2 className="panel-title">API keys</h2>
        <span className="panel-sub">Credentials for scripts and agents</span>
        {(isLoading || isError || apiKeys.length > 0) && createButton}
      </div>

      {isLoading &&
        [0, 1].map((i) => (
          <div key={i} className="settings-row">
            <Skeleton width={34} height={34} />
            <div style={{ flex: 1, display: "grid", gap: 6 }}>
              <Skeleton width={"35%"} height={11} />
              <Skeleton width={"55%"} height={10} />
            </div>
          </div>
        ))}

      {!isLoading && isError && (
        <LoadError
          compact
          title="Could not load API keys"
          busy={isFetching}
          onRetry={refetch}
        />
      )}

      {!isLoading && !isError && apiKeys.length === 0 && (
        <StatePanel
          compact
          title="No API keys yet"
          body="Give a script or agent permission to read analytics or manage links."
          action={createButton}
        />
      )}

      {!isLoading &&
        !isError &&
        apiKeys.map((apiKey) => {
          const revoked = Boolean(apiKey.revoked_at);

          return (
            <div key={apiKey.id} className="settings-row">
              <span className="settings-row-icon">
                <LuKeyRound className="w-4 h-4" />
              </span>
              <div className="settings-detail">
                <p className="settings-row-title">
                  {apiKey.name}
                  <code className="settings-code settings-prefix">
                    {apiKey.prefix}…
                  </code>
                  <span
                    className="badge"
                    data-tone={revoked ? "paused" : "active"}
                  >
                    {revoked ? "Revoked" : "Active"}
                  </span>
                </p>
                <div className="settings-row-desc settings-key-meta">
                  <code className="settings-code">
                    {apiKey.scopes.map(scopeLabel).join(" · ")}
                  </code>
                  <span>Created {formatDateTime(apiKey.created_at)}</span>
                  <span>
                    {revoked
                      ? "Revoked " + formatDateTime(apiKey.revoked_at)
                      : apiKey.last_used_at
                        ? "Last used " + formatDateTime(apiKey.last_used_at)
                        : "Never used"}
                  </span>
                </div>
              </div>
              {!revoked && (
                <button
                  type="button"
                  className="ui-btn ui-btn--secondary settings-revoke"
                  aria-label={`Revoke ${apiKey.name}`}
                  onClick={() => setRevokingKey(apiKey)}
                >
                  Revoke
                </button>
              )}
            </div>
          );
        })}
    </>
  );
}
