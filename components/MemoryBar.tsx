"use client";

import { useEffect, useState } from "react";

interface BrowserMemory {
  usedJSHeapSize: number;
  totalJSHeapSize?: number;
  jsHeapSizeLimit?: number;
}

const MEMORY_LIMIT_MB = 300;

export default function MemoryBar() {
  const [usedMb, setUsedMb] = useState<number | null>(null);

  useEffect(() => {
    const readMemory = () => {
      const perf = performance as Performance & { memory?: BrowserMemory };
      if (perf.memory && typeof perf.memory.usedJSHeapSize === "number") {
        setUsedMb(perf.memory.usedJSHeapSize / (1024 * 1024));
      } else {
        setUsedMb(null);
      }
    };

    readMemory();
    const id = window.setInterval(readMemory, 1000);
    return () => window.clearInterval(id);
  }, []);

  const pct = usedMb !== null ? Math.min(100, Math.max(2, (usedMb / MEMORY_LIMIT_MB) * 100)) : 5;
  const label = usedMb !== null ? `${usedMb.toFixed(1)} / ${MEMORY_LIMIT_MB} Mo` : `< 30 / ${MEMORY_LIMIT_MB} Mo`;

  return (
    <aside className="rb-mem-bar" aria-label="Mémoire vive utilisée (Défi Red Bull 300 Mo)">
      <img
        className="rb-mem-logo"
        src="/redbull-logo.svg"
        alt="Red Bull"
        width={40}
        height={24}
      />
      <div className="rb-mem-info">
        <span className="rb-mem-val">{label}</span>
        <div className="rb-mem-track" aria-hidden="true">
          <div className="rb-mem-fill" style={{ width: `${pct.toFixed(1)}%` }} />
        </div>
      </div>
    </aside>
  );
}
