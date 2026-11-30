import { useEffect, useState } from "react";
import Loading from "./Loading";

/* A chunk that arrives in a few frames should not replace the page with a
   spinner: show nothing for the first 300ms, then the real loader. */
const DelayedLoading = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), 300);
    return () => window.clearTimeout(id);
  }, []);

  return visible ? <Loading /> : null;
};

export default DelayedLoading;
