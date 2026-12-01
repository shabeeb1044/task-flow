import { Toaster as SonnerToaster } from 'sonner';
import {
  CircleCheck,
  Info,
  Loader2,
  OctagonX,
  TriangleAlert,
} from 'lucide-react';
import { useAppSelector } from '@/hooks/useRedux';

export function Toaster() {
  const theme = useAppSelector((state) => state.ui.theme);

  return (
    <SonnerToaster
      theme={theme}
      position="bottom-right"
      richColors={false}
      toastOptions={{
        classNames: {
          toast:
            'rounded-lg border border-outline-gray-1 bg-surface-modal text-ink-gray-8 shadow-elevation-md font-sans text-base',
          description: 'text-p-sm text-ink-gray-5',
        },
      }}
      icons={{
        success: (
          <CircleCheck strokeWidth={1.5} className="size-4 text-ink-green-2" />
        ),
        info: <Info strokeWidth={1.5} className="size-4 text-ink-blue-2" />,
        warning: (
          <TriangleAlert
            strokeWidth={1.5}
            className="size-4 text-ink-amber-2"
          />
        ),
        error: <OctagonX strokeWidth={1.5} className="size-4 text-ink-red-2" />,
        loading: (
          <Loader2
            strokeWidth={1.5}
            className="size-4 animate-spin text-ink-gray-6"
          />
        ),
      }}
    />
  );
}

