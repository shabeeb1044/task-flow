import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogIn, Moon, Sun } from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
} from '@/components/common';
import { useLoginMutation } from '@/hooks/useAuth';
import { useAppDispatch, useAppSelector } from '@/hooks/useRedux';
import { toggleTheme } from '@/store/slices/uiSlice';
import { APP_CONFIG } from '@/utils/constants';

interface LocationState {
  from?: { pathname?: string };
}

export function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useAppSelector((state) => state.ui.theme);
  const loginMutation = useLoginMutation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{
    identifier?: string;
    password?: string;
  }>({});

  const fromPath =
    (location.state as LocationState | null)?.from?.pathname || '/dashboard';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: { identifier?: string; password?: string } = {};
    const trimmedIdentifier = identifier.trim();

    if (!trimmedIdentifier) {
      nextErrors.identifier = 'Email or username is required';
    } else if (trimmedIdentifier.length < 2) {
      nextErrors.identifier = 'Enter a valid email or username';
    }

    if (!password) {
      nextErrors.password = 'Password is required';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    loginMutation.mutate(
      { identifier: trimmedIdentifier, password },
      {
        onSuccess: () => {
          navigate(fromPath, { replace: true });
        },
      },
    );
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface-white p-4">
      <div className="mb-4 flex w-full max-w-md items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded bg-surface-gray-7 text-xs font-bold text-ink-white">
            TF
          </div>
          <span className="text-lg font-semibold text-ink-gray-8">
            {APP_CONFIG.APP_NAME}
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => dispatch(toggleTheme())}
          leftIcon={
            theme === 'dark' ? (
              <Sun strokeWidth={1.5} className="size-4" />
            ) : (
              <Moon strokeWidth={1.5} className="size-4" />
            )
          }
        >
          {theme === 'dark' ? 'Light' : 'Dark'}
        </Button>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Sign in to TaskFlow</CardTitle>
          <CardDescription>
            Enter your email or username and password to access your workspace.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <FormField
              label="Email or Username"
              htmlFor="login-identifier"
              error={errors.identifier}
              required
            >
              <Input
                id="login-identifier"
                type="text"
                autoComplete="username"
                placeholder="admin or you@company.com"
                value={identifier}
                error={errors.identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (errors.identifier) {
                    setErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                }}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="login-password"
              error={errors.password}
              required
            >
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                error={errors.password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
              />
            </FormField>

            <Button
              type="submit"
              variant="solid"
              theme="blue"
              size="lg"
              isLoading={loginMutation.isPending}
              leftIcon={<LogIn strokeWidth={1.5} className="size-4" />}
              className="mt-1 w-full"
            >
              Sign in
            </Button>

            <p className="text-center text-sm text-ink-gray-5">
              Accounts are created by Admins (staff users).
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

