import { useEffect, useState } from "react";
import { API } from "../lib/api";

// Watch is offered only while the engine says signups are open, so nobody
// fills in a form that is going to be refused. Hidden while that is unknown.
export function WatchOffer({ children }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch(`${API}/api/health`);
        const data = res.ok ? await res.json() : null;
        if (live) setOpen(data?.watch === true);
      } catch { /* stays hidden */ }
    })();
    return () => { live = false; };
  }, []);
  return open ? children : null;
}
