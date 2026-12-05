import { Suspense } from 'react';
import TargetsView from '@/components/TargetsView.tsx';

export default function TargetsPage() {
  return (
    <Suspense
      fallback={
        <div className="glass-panel rounded-2xl p-8 text-sm text-slate-400">
          Loading targets...
        </div>
      }
    >
      <TargetsView />
    </Suspense>
  );
}
