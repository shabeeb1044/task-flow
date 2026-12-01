import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { setSidebarMobileOpen } from '@/store/slices/uiSlice';
import { useLogoutMutation } from '@/hooks/useAuth';
import { APP_CONFIG } from '@/utils/constants';
import { cn } from '@/utils/cn';
import { canManageUsers } from '@/utils/roles';
import type { UserRole } from '@/types/domain.types';

interface NavItemConfig {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: readonly UserRole[];
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
  {
    to: '/users',
    label: 'Users',
    icon: Users,
    roles: ['admin'],
  },
  { to: '/profile', label: 'Profile', icon: User },
];

export function Sidebar() {
  const dispatch = useAppDispatch();
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const sidebarMobileOpen = useAppSelector(
    (state) => state.ui.sidebarMobileOpen,
  );
  const user = useAppSelector((state) => state.auth.user);
  const logoutMutation = useLogoutMutation();

  const handleLogout = () => {
    dispatch(setSidebarMobileOpen(false));
    logoutMutation.mutate();
  };

  const closeMobile = () => {
    dispatch(setSidebarMobileOpen(false));
  };

  useEffect(() => {
    if (!sidebarMobileOpen) {
      return undefined;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch(setSidebarMobileOpen(false));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarMobileOpen, dispatch]);

  const userInitial = user
    ? (user.name.trim()[0] ?? user.email.trim()[0] ?? '?').toUpperCase()
    : '';

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-surface-menu-bar">
      <div className="flex flex-col gap-4 p-3">
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded bg-surface-gray-7 text-xs font-bold text-ink-white">
              TF
            </div>
            <span className="text-lg font-semibold tracking-tight text-ink-gray-8">
              {APP_CONFIG.APP_NAME}
            </span>
          </div>
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close navigation menu"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded text-ink-gray-5 hover:bg-surface-gray-2 hover:text-ink-gray-8 md:hidden"
          >
            <X strokeWidth={1.5} className="size-4" />
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex flex-col gap-1">
          {NAV_ITEMS.filter((item) => {
            if (!item.roles) {
              return true;
            }
            if (!user?.role) {
              return false;
            }
            if (item.to === '/users') {
              return canManageUsers(user.role);
            }
            return item.roles.includes(user.role);
          }).map((item) => {
            const Icon = item.icon;
            const label =
              item.to === '/users' && user?.role === 'admin'
                ? 'Staff'
                : item.to === '/tasks' && user?.role === 'staff'
                  ? 'My work'
                  : item.label;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={closeMobile}
                className={({ isActive }) =>
                  cn(
                    'flex h-8 items-center gap-2 rounded px-2 text-sm font-medium transition-colors duration-300 ease-in-out outline-none focus-visible:shadow-focus-gray',
                    isActive
                      ? 'bg-surface-selected text-ink-gray-8 shadow-elevation-sm'
                      : 'text-ink-gray-6 hover:bg-surface-gray-2 hover:text-ink-gray-8',
                  )
                }
              >
                <Icon strokeWidth={1.5} className="size-4 shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-outline-gray-1 p-3">
        {user ? (
          <div className="mb-2 flex items-center gap-2 px-2 py-1">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-blue-1 text-xs font-semibold text-ink-blue-3">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-gray-8">
                {user.name}
              </p>
              <p className="truncate text-xs text-ink-gray-5">{user.email}</p>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleLogout}
          className="flex h-8 w-full cursor-pointer items-center gap-2 rounded px-2 text-sm font-medium text-ink-gray-6 transition-colors duration-150 hover:bg-surface-red-1 hover:text-ink-red-2 focus-visible:shadow-focus-gray outline-none"
        >
          <LogOut strokeWidth={1.5} className="size-4 shrink-0" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (w-56 = 224px per UIUX.md) */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-outline-gray-1 transition-all duration-300 ease-in-out md:block',
          sidebarOpen ? 'w-56' : 'w-0 overflow-hidden border-r-0',
        )}
      >
        <div className="h-dvh w-56">{navContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarMobileOpen ? (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black-200 dark:bg-black-700"
            onClick={closeMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-dvh w-56 border-r border-outline-gray-1 shadow-elevation-xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}

