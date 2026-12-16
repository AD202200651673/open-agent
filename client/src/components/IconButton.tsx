import type { ComponentProps } from 'react';

type Props = ComponentProps<'button'> & { label: string };

export function IconButton({ label, className = '', type = 'button', ...props }: Props) {
  return (
    <button type={type} aria-label={label} title={label}
      className={`inline-grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-hover hover:text-text disabled:opacity-40 ${className}`}
      {...props} />
  );
}
