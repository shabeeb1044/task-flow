import { useEffect } from 'react';
import { useAppSelector } from '@/hooks/useRedux';
import { useCurrentUserQuery } from '@/hooks/useAuth';
import { AppRouter } from '@/routes/AppRouter';
import { ErrorBoundary, Toaster } from '@/components/common';

function SessionHydrator() {
  useCurrentUserQuery();
  return null;
}

export default function App() {
  const theme = useAppSelector((state) => state.ui.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  return (
    <ErrorBoundary>
      <SessionHydrator />
      <AppRouter />
      <Toaster />
    </ErrorBoundary>
  );
}
