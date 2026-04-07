import { useState, useEffect } from "react";
import { getScanStatus } from "../api";

export default function StatusBar() {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    getScanStatus().then(setStatus).catch(() => {});
    const id = setInterval(() => {
      getScanStatus().then(setStatus).catch(() => {});
    }, 10000);
    return () => clearInterval(id);
  }, []);

  if (!status) return null;

  return (
    <div className="text-xs text-text-secondary font-mono">
      {status.last_run
        ? `Last scan: ${new Date(status.last_run + "Z").toLocaleTimeString()} · ${status.symbols_scanned} signals`
        : "No scans yet"}
    </div>
  );
}
