import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import {
  setSidebarMobileOpen,
  toggleSidebar,
  toggleTheme,
} from '@/store/slices/uiSlice';
import { Button } from '@/components/common';

export function Navbar() {
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const theme = useAppSelector((state) => state.ui.theme);
  const user = useAppSelector((state) => state.auth.user);

  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between border-b border-outline-gray-1 bg-surface-menu-bar px-4">
      <div className="flex items-center gap-2">
        {/* Mobile sidebar trigger */}
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label="Open navigation menu"
          className="md:hidden"
          onClick={() => dispatch(setSidebarMobileOpen(true))}
        >
          <Menu strokeWidth={1.5} className="size-4" />
        </Button>

        {/* Desktop sidebar collapse toggle */}
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          className="hidden md:inline-flex"
          onClick={() => dispatch(toggleSidebar())}
        >
          {sidebarOpen ? (
            <PanelLeftClose strokeWidth={1.5} className="size-4" />
          ) : (
            <PanelLeftOpen strokeWidth={1.5} className="size-4" />
          )}
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={
            theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
          }
          onClick={() => dispatch(toggleTheme())}
        >
          {theme === 'dark' ? (
            <Sun strokeWidth={1.5} className="size-4" />
          ) : (
            <Moon strokeWidth={1.5} className="size-4" />
          )}
        </Button>

        {user ? (
          <div className="hidden items-center gap-2 rounded-full border border-outline-gray-1 bg-surface-cards py-1 ps-1 pe-2.5 sm:flex">
            <span className="flex size-5 items-center justify-center rounded-full bg-surface-blue-1 text-2xs font-semibold text-ink-blue-3">
              {(user.name.trim()[0] ?? user.email.trim()[0] ?? '?').toUpperCase()}
            </span>
            <span className="max-w-36 truncate text-xs font-medium text-ink-gray-7">
              {user.name || user.email}
            </span>
          </div>
        ) : null}
      </div>
    </header>
  );
}

