import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/95 px-3 py-1.5 text-xs font-semibold text-slate-950 shadow-lg backdrop-blur"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Modo offline — simulador em cache ativo</span>
    </div>
  );
};
