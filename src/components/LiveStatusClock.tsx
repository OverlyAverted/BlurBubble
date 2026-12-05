import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const LiveStatusClock: React.FC = React.memo(() => {
  const [timeStr, setTimeStr] = useState<string>(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  );
  const { isOnline } = usePWAInstall();

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex items-center gap-2">
      <div className="text-[11px] font-bold text-slate-200 tabular-nums">
        {timeStr}
      </div>
      {!isOnline && (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[9px] font-mono font-bold text-amber-300">
          <WifiOff className="w-2.5 h-2.5" />
          OFFLINE
        </span>
      )}
    </div>
  );
});

LiveStatusClock.displayName = 'LiveStatusClock';
