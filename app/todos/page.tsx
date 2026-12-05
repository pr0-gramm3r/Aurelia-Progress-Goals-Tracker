import { Suspense } from 'react';
import TodosView from '@/components/TodosView.tsx';

export default function TodosPage() {
  return (
    <Suspense
      fallback={
        <div className="glass-panel rounded-2xl p-8 text-sm text-slate-400">
          Loading tasks...
        </div>
      }
    >
      <TodosView />
    </Suspense>
  );
}
