import { useEffect, useState, type FormEvent } from 'react';
import { LogOut, Save, ShieldCheck, User as UserIcon } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardSkeleton,
  ErrorState,
  FormField,
  Input,
} from '@/components/common';
import {
  useCurrentUserQuery,
  useLogoutMutation,
  useUpdateProfileMutation,
} from '@/hooks/useAuth';
import { useAppSelector } from '@/hooks/useRedux';
import { formatDate } from '@/utils/format';
import { normalizeApiError } from '@/api/axiosClient';

export function ProfilePage() {
  const cachedUser = useAppSelector((state) => state.auth.user);
  const {
    data: userData,
    isLoading,
    isError,
    error,
    refetch,
  } = useCurrentUserQuery();
  const updateProfileMutation = useUpdateProfileMutation();
  const logoutMutation = useLogoutMutation();

  const user = userData ?? cachedUser;
  const [name, setName] = useState(user?.name ?? '');
  const [nameError, setNameError] = useState<string | undefined>();

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setNameError('Name must be at least 2 characters');
      return;
    }
    setNameError(undefined);
    updateProfileMutation.mutate({ name: trimmed });
  };

  if (isLoading && !user) {
    return (
      <section className="flex flex-col gap-5">
        <h1 className="text-3xl font-extrabold text-ink-gray-8">Profile</h1>
        <CardSkeleton />
      </section>
    );
  }

  if (isError && !user) {
    return (
      <section className="flex flex-col gap-5">
        <h1 className="text-3xl font-extrabold text-ink-gray-8">Profile</h1>
        <ErrorState
          title="Unable to load profile"
          message={normalizeApiError(error).message}
          onRetry={() => void refetch()}
        />
      </section>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold text-ink-gray-8">Profile</h1>
          <p className="text-p-base text-ink-gray-5">
            View your account metadata and update your display name.
          </p>
        </div>
        <Button
          variant="outline"
          theme="red"
          onClick={() => logoutMutation.mutate()}
          isLoading={logoutMutation.isPending}
          leftIcon={<LogOut strokeWidth={1.5} className="size-4" />}
        >
          Log out
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-full bg-surface-blue-1 text-xl font-semibold text-ink-blue-3">
                {(user.name.trim()[0] ?? user.email[0] ?? '?').toUpperCase()}
              </div>
              <div className="min-w-0">
                <CardTitle className="truncate">{user.name}</CardTitle>
                <p className="truncate text-sm text-ink-gray-5">{user.email}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between border-t border-outline-gray-1 pt-3">
              <span className="inline-flex items-center gap-1.5 text-ink-gray-5">
                <ShieldCheck strokeWidth={1.5} className="size-4" />
                Role
              </span>
              <Badge
                theme={user.role === 'admin' ? 'blue' : 'gray'}
                size="md"
              >
                {user.role === 'admin' ? 'Admin' : 'Staff'}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-ink-gray-5">
                <UserIcon strokeWidth={1.5} className="size-4" />
                Joined
              </span>
              <span className="font-numeric text-ink-gray-7">
                {formatDate(user.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Account Details</CardTitle>
            <CardDescription>
              Update the name displayed to teammates across projects, tasks, and comments.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-4">
              <FormField
                label="Display name"
                htmlFor="profile-name"
                error={nameError}
                required
              >
                <Input
                  id="profile-name"
                  value={name}
                  error={nameError}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) {
                      setNameError(undefined);
                    }
                  }}
                />
              </FormField>

              <FormField
                label="Email address"
                htmlFor="profile-email"
                description="Email addresses are managed at registration and cannot be changed."
              >
                <Input id="profile-email" value={user.email} readOnly />
              </FormField>

              <div>
                <Button
                  type="submit"
                  variant="solid"
                  theme="blue"
                  isLoading={updateProfileMutation.isPending}
                  leftIcon={<Save strokeWidth={1.5} className="size-4" />}
                >
                  Save changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

