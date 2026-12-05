import React, { useEffect, useState } from 'react';

interface ShieldUptimeTimerProps {
  isBroadcasting: boolean;
  startedAt: number;
}

export const ShieldUptimeTimer: React.FC<ShieldUptimeTimerProps> = React.memo(({ isBroadcasting, startedAt }) => {
  const [elapsedSecs, setElapsedSecs] = useState<number>(() =>
    isBroadcasting ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)) : 0
  );

  useEffect(() => {
    if (!isBroadcasting) {
      setElapsedSecs(0);
      return;
    }

    setElapsedSecs(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    const timer = setInterval(() => {
      setElapsedSecs(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
    }, 1000);

    return () => clearInterval(timer);
  }, [isBroadcasting, startedAt]);

  const m = Math.floor(elapsedSecs / 60);
  const s = elapsedSecs % 60;

  return <span className="tabular-nums">{`${m}:${s < 10 ? '0' : ''}${s}`}</span>;
});

ShieldUptimeTimer.displayName = 'ShieldUptimeTimer';
