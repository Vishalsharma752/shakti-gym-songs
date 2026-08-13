export interface Toast {
  id: number;
  message: string;
}

export function Toasts({ items }: { items: Toast[] }) {
  return (
    <div className="pointer-events-none fixed bottom-5 left-5 z-[60] flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className="toast-in border border-white/10 border-l-2 border-l-white bg-coal-900/95 px-4 py-3 font-mono text-[11px] leading-relaxed tracking-[0.08em] text-bone shadow-xl"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
