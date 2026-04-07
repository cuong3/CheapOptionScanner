import { useState, useEffect, useRef } from "react";
import { triggerScan, getScanStatus } from "../api";

export default function ScanButton({ onComplete }) {
  const [scanning, setScanning] = useState(false);
  const intervalRef = useRef(null);

  const handleScan = async () => {
    try {
      await triggerScan();
      setScanning(true);
    } catch (err) {
      alert("Failed to start scan: " + err.message);
    }
  };

  useEffect(() => {
    if (!scanning) return;
    intervalRef.current = setInterval(async () => {
      try {
        const status = await getScanStatus();
        if (!status.running) {
          setScanning(false);
          clearInterval(intervalRef.current);
          onComplete?.();
        }
      } catch {
        // ignore polling errors
      }
    }, 2000);
    return () => clearInterval(intervalRef.current);
  }, [scanning, onComplete]);

  return (
    <button
      onClick={handleScan}
      disabled={scanning}
      className={`px-4 py-2 rounded font-medium text-sm transition-all ${
        scanning
          ? "bg-accent/20 text-accent cursor-wait"
          : "bg-accent text-white hover:bg-accent/80"
      }`}
    >
      {scanning ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
              fill="none"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          Scanning...
        </span>
      ) : (
        "Scan Now"
      )}
    </button>
  );
}
