import { useState } from "react";
import Sheet from "../ui/Sheet";
import {
  SELF_DOMAIN_MESSAGE,
  prepareLinkEdit,
} from "../../utils/linkDestination";
import { SHORTLINK_HOST, shortLinkUrl } from "../../config/urls";

export default function EditLinkSheet({ link, onClose, onSave, saving, error }) {
  const [destination, setDestination] = useState(link.original_url);
  const [code, setCode] = useState(link.short_code);
  const [touched, setTouched] = useState(false);
  const { changedCode, validCode, url, isSelfUrl, update } = prepareLinkEdit(
    link,
    destination,
    code,
    SHORTLINK_HOST,
  );
  const canSave = update && !saving;

  function submit(event) {
    event.preventDefault();
    if (!canSave) return;
    onSave(update);
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="Edit link"
      description={<span className="link-address">{shortLinkUrl(link.short_code)}</span>}
      footer={
        <>
          <button className="ui-btn ui-btn--secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="edit-link" className="ui-btn" disabled={!canSave}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </>
      }
    >
      <form id="edit-link" className="g-form" onSubmit={submit}>
        <div className="ui-field">
          <label className="ui-label" htmlFor="edit-destination">Destination URL</label>
          <textarea
            id="edit-destination"
            className="ui-input"
            rows={4}
            inputMode="url"
            spellCheck={false}
            value={destination}
            disabled={saving}
            onChange={event => setDestination(event.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={(touched && !url) || isSelfUrl}
            aria-describedby="destination-hint"
          />
          <p className="g-modal-sub" id="destination-hint">
            {isSelfUrl ? SELF_DOMAIN_MESSAGE :
              touched && !url ? "Enter a web address such as example.com/menu." :
              "Change only the destination to keep the same short URL and printed QR code."}
          </p>
        </div>
        <div className="ui-field">
          <label className="ui-label" htmlFor="edit-code">Short code</label>
          <input
            className="ui-input"
            id="edit-code"
            value={code}
            spellCheck={false}
            disabled={saving}
            onChange={event => setCode(event.target.value)}
            aria-invalid={!validCode}
            aria-describedby="code-hint"
          />
          <p id="code-hint" className="g-modal-sub" aria-live="polite">
            {!validCode ? "Use 1–21 letters, digits, dashes or underscores." :
              changedCode ? "Changing the code will stop the old short URL and printed QR code from opening this page." : ""}
          </p>
        </div>
        {error && <p className="link-error" role="alert">
          {error.response?.data?.message || "Could not save your changes. Try again."}
        </p>}
      </form>
    </Sheet>
  );
}
