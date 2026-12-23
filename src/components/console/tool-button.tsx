import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'
// Adapted from DeltaRAG frontend/src/components/editor/EditorFormatting.tsx
export function ToolButton({
  active,
  disabled,
  label,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--c-fg-secondary)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)] disabled:cursor-not-allowed disabled:opacity-40",
        active && "bg-[var(--c-muted)]",
      )}
    >
      {children}
    </button>
  );
}
