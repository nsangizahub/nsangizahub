import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  action: () => void;
}

export function CommandPalette({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: CommandItem[];
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q) ||
          (item.hint ?? '').toLowerCase().includes(q)
      )
    : items;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation search"
      onClick={onClose}
      className="animate-modal-backdrop fixed inset-0 z-[70] flex items-start justify-center bg-[#0d210b]/45 px-4 pt-[12vh] backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-panel w-full max-w-[560px] overflow-hidden rounded-[14px] border border-[#dcebdd] bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[#e8f1e7] px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to section, action, or directory..."
            className="w-full bg-transparent text-[14px] text-[#0d210b] placeholder:text-[#7c907a] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#5b7059] hover:bg-[#e8f8e8]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-[#5b7059]">
              No matching sections or actions.
            </p>
          ) : (
            filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.action();
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-[8px] px-3.5 py-2.5 text-left transition-colors hover:bg-[#eef9ed]"
              >
                <div className="min-w-0">
                  <p className="truncate text-[13.5px] font-medium text-[#0d210b]">
                    {item.label}
                  </p>
                  <p className="truncate text-[11.5px] text-[#5a7058]">
                    {item.group}
                    {item.hint ? ` · ${item.hint}` : ''}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#5db14d]" aria-hidden="true" />
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#e8f1e7] bg-[#f7fcf6] px-4 py-2 text-[11px] text-[#5a7058]">
          <span>Quick navigation across Nsangiza Hub</span>
          <span>Press Esc to close</span>
        </div>
      </div>
    </div>
  );
}
