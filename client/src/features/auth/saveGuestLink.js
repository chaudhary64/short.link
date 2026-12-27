const key = "guest_link";

function clearIfUnchanged(raw) {
  try {
    // A different tab may have shortened another URL during the request.
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
  } catch {
    // Storage restrictions must not block sign-in or undo a confirmed save.
  }
}

export async function saveGuestLink(convert, toast) {
  let raw;
  let guest;
  try {
    raw = localStorage.getItem(key);
    if (raw === null) return;
    guest = JSON.parse(raw);
  } catch {
    if (raw !== undefined) clearIfUnchanged(raw);
    toast.info("Guest link unavailable", "We couldn't read the guest link in this browser. Check your dashboard before printing.");
    return;
  }

  if (!guest?.short_code || !guest.fingerprint) {
    clearIfUnchanged(raw);
    return;
  }

  try {
    const { data } = await convert({ shortCode: guest.short_code, fingerprint: guest.fingerprint });
    if (data?.link?.short_code !== guest.short_code) throw new Error("Unconfirmed link");
  } catch (error) {
    if (error.response?.status === 404) {
      clearIfUnchanged(raw);
      toast.info("Check your dashboard", "Your guest link may already be saved or may have expired. If it's missing, create a new link before printing.");
    } else if (error.response?.status === 409) {
      toast.warning("Short code unavailable", "Create a new link in your dashboard before printing.");
    } else {
      toast.warning("Couldn't confirm the save", "Check your dashboard. If the link is missing, sign in again in this browser before the 24 hours are up.");
    }
    return;
  }

  clearIfUnchanged(raw);
  toast.success("Guest link saved", "Your link is now permanent. Find it in your dashboard.");
}
