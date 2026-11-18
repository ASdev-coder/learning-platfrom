import type * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

import { useUiStore } from '@/stores/ui-store';

/** shadcn/ui Toast (Sonner). Call `toast.success(...)` / `toast.error(...)` from `sonner`. */
function Toaster({ ...props }: ToasterProps) {
  const theme = useUiStore((s) => s.theme);

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
