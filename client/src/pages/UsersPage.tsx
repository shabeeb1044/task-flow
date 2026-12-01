import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableSkeleton,
} from '@/components/common';
import {
  CreateUserModal,
  EditStaffModal,
} from '@/components/users/CreateUserModal';
import {
  useCreateUserMutation,
  useDeleteUserMutation,
  useUpdateStaffMutation,
  useUsersQuery,
} from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { useAppSelector } from '@/hooks/useRedux';
import type { AuthUser } from '@/types/domain.types';
import { normalizeApiError } from '@/api/axiosClient';
import { formatDepartmentLabel } from '@/utils/departments';
import { formatDate } from '@/utils/format';
import {
  canManageUsers,
  formatRoleLabel,
  getCreatableRole,
  roleBadgeTheme,
} from '@/utils/roles';

export function UsersPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const creatableRole = getCreatableRole(currentUser?.role);

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [staffToEdit, setStaffToEdit] = useState<AuthUser | null>(null);
  const [userToDelete, setUserToDelete] = useState<AuthUser | null>(null);

  const debouncedSearch = useDebounce(search, 300);

  const usersQuery = useUsersQuery(debouncedSearch, page, {
    managed: true,
    enabled: canManageUsers(currentUser?.role),
  });
  const createMutation = useCreateUserMutation();
  const updateMutation = useUpdateStaffMutation();
  const deleteMutation = useDeleteUserMutation();

  const pageTitle = 'Staff';

  const pageDescription =
    'Create and manage Staff accounts. Only Admins can add staff users.';

  if (!canManageUsers(currentUser?.role) || !creatableRole) {
    return <Navigate to="/dashboard" replace />;
  }

  const items = usersQuery.data?.items ?? [];
  const meta = usersQuery.data?.meta;

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold text-ink-gray-8">{pageTitle}</h1>
          <p className="text-p-base text-ink-gray-5">{pageDescription}</p>
        </div>
        <Button
          variant="solid"
          theme="blue"
          leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
          onClick={() => setCreateOpen(true)}
        >
          Create {formatRoleLabel(creatableRole)}
        </Button>
      </div>

      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">{pageTitle} directory</CardTitle>
            <CardDescription>
              Search by name, username, or email.
            </CardDescription>
          </div>
          <Input
            className="sm:max-w-xs"
            placeholder="Search users…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {usersQuery.isLoading ? (
            <TableSkeleton rows={6} />
          ) : usersQuery.isError ? (
            <ErrorState
              title="Unable to load users"
              message={normalizeApiError(usersQuery.error).message}
              onRetry={() => void usersQuery.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Users strokeWidth={1.5} className="size-6" />}
              title={`No ${pageTitle.toLowerCase()} yet`}
              description={`Create the first ${formatRoleLabel(creatableRole).toLowerCase()} account to get started.`}
              action={
                <Button
                  variant="solid"
                  theme="blue"
                  leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
                  onClick={() => setCreateOpen(true)}
                >
                  Create {formatRoleLabel(creatableRole)}
                </Button>
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="w-24 text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-ink-gray-8">
                        {user.name}
                      </TableCell>
                      <TableCell className="font-numeric text-ink-gray-6">
                        {user.username ?? '—'}
                      </TableCell>
                      <TableCell className="text-ink-gray-6">
                        {user.email}
                      </TableCell>
                      <TableCell className="text-ink-gray-6">
                        {formatDepartmentLabel(user.department)}
                      </TableCell>
                      <TableCell>
                        <Badge theme={roleBadgeTheme(user.role)} size="md">
                          {formatRoleLabel(user.role)}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-numeric text-ink-gray-6">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            theme="gray"
                            size="sm"
                            iconOnly
                            aria-label={`Edit ${user.name}`}
                            onClick={() => setStaffToEdit(user)}
                          >
                            <Pencil strokeWidth={1.5} className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            theme="red"
                            size="sm"
                            iconOnly
                            aria-label={`Delete ${user.name}`}
                            onClick={() => setUserToDelete(user)}
                          >
                            <Trash2 strokeWidth={1.5} className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {meta ? (
                <Pagination meta={meta} onPageChange={setPage} />
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <CreateUserModal
        open={createOpen}
        creatableRole={creatableRole}
        isLoading={createMutation.isPending}
        onClose={() => {
          if (!createMutation.isPending) {
            setCreateOpen(false);
          }
        }}
        onSubmit={(values) => {
          createMutation.mutate(values, {
            onSuccess: () => setCreateOpen(false),
          });
        }}
      />

      <EditStaffModal
        open={Boolean(staffToEdit)}
        staff={staffToEdit}
        isLoading={updateMutation.isPending}
        onClose={() => {
          if (!updateMutation.isPending) {
            setStaffToEdit(null);
          }
        }}
        onSubmit={(values) => {
          if (!staffToEdit) {
            return;
          }
          updateMutation.mutate(
            { userId: staffToEdit.id, input: values },
            {
              onSuccess: () => setStaffToEdit(null),
            },
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(userToDelete)}
        title={`Delete ${userToDelete ? formatRoleLabel(userToDelete.role) : 'user'}?`}
        description={
          userToDelete
            ? `This permanently removes ${userToDelete.name} (${userToDelete.email}).`
            : ''
        }
        confirmLabel="Delete"
        destructive
        isLoading={deleteMutation.isPending}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setUserToDelete(null);
          }
        }}
        onConfirm={() => {
          if (!userToDelete) {
            return;
          }
          deleteMutation.mutate(userToDelete.id, {
            onSuccess: () => setUserToDelete(null),
          });
        }}
      />
    </section>
  );
}
