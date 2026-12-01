import { useEffect, useState, type FormEvent } from 'react';
import { Button, Dialog, FormField, Input } from '@/components/common';
import { DepartmentField } from '@/components/users/DepartmentField';
import type { CreateUserInput, UpdateStaffInput } from '@/api/auth.api';
import type { AuthUser, UserRole } from '@/types/domain.types';
import {
  DEFAULT_STAFF_DEPARTMENT,
  normalizeDepartmentName,
} from '@/utils/departments';
import { formatRoleLabel } from '@/utils/roles';

type CreateStep = 'credentials' | 'details';

interface CreateUserModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (values: CreateUserInput) => void;
  creatableRole: Extract<UserRole, 'staff'>;
  isLoading?: boolean;
}

interface EditStaffModalProps {
  open: boolean;
  staff: AuthUser | null;
  onClose: () => void;
  onSubmit: (values: UpdateStaffInput) => void;
  isLoading?: boolean;
}

interface CredentialErrors {
  username?: string;
  password?: string;
  confirmPassword?: string;
}

interface DetailErrors {
  name?: string;
  email?: string;
  department?: string;
}

export function CreateUserModal({
  open,
  onClose,
  onSubmit,
  creatableRole,
  isLoading = false,
}: CreateUserModalProps) {
  const [step, setStep] = useState<CreateStep>('credentials');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState(DEFAULT_STAFF_DEPARTMENT);
  const [credentialErrors, setCredentialErrors] = useState<CredentialErrors>(
    {},
  );
  const [detailErrors, setDetailErrors] = useState<DetailErrors>({});

  useEffect(() => {
    if (!open) {
      return;
    }
    setStep('credentials');
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setName('');
    setEmail('');
    setDepartment(DEFAULT_STAFF_DEPARTMENT);
    setCredentialErrors({});
    setDetailErrors({});
  }, [open]);

  const roleLabel = formatRoleLabel(creatableRole);

  const handleCredentialsContinue = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: CredentialErrors = {};
    const trimmedUsername = username.trim().toLowerCase();

    if (trimmedUsername.length < 3) {
      nextErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-z0-9._-]+$/.test(trimmedUsername)) {
      nextErrors.username =
        'Use letters, numbers, dots, underscores, or hyphens only';
    }

    if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setCredentialErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setUsername(trimmedUsername);
    setStep('details');
  };

  const handleDetailsSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: DetailErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedDepartment = normalizeDepartmentName(department);

    if (trimmedName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (trimmedDepartment.length < 2) {
      nextErrors.department = 'Select or add a department';
    }

    setDetailErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    onSubmit({
      username: username.trim().toLowerCase(),
      password,
      name: trimmedName,
      email: trimmedEmail,
      role: creatableRole,
      department: trimmedDepartment,
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      preventClose={isLoading}
      title={`Create ${roleLabel}`}
      description={
        step === 'credentials'
          ? 'Step 1 of 2 — set login username and password.'
          : 'Step 2 of 2 — add name, email, and department.'
      }
      footer={
        step === 'credentials' ? (
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-user-credentials"
              variant="solid"
              theme="blue"
            >
              Continue
            </Button>
          </div>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => setStep('credentials')}
              disabled={isLoading}
            >
              Back
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                type="submit"
                form="create-user-details"
                variant="solid"
                theme="blue"
                isLoading={isLoading}
              >
                Create {roleLabel}
              </Button>
            </div>
          </div>
        )
      }
    >
      {step === 'credentials' ? (
        <form
          id="create-user-credentials"
          onSubmit={handleCredentialsContinue}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            label="Username"
            htmlFor="create-user-username"
            error={credentialErrors.username}
            required
          >
            <Input
              id="create-user-username"
              autoComplete="off"
              placeholder="jsmith"
              value={username}
              error={credentialErrors.username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (credentialErrors.username) {
                  setCredentialErrors((prev) => ({
                    ...prev,
                    username: undefined,
                  }));
                }
              }}
            />
          </FormField>

          <FormField
            label="Password"
            htmlFor="create-user-password"
            description="At least 8 characters."
            error={credentialErrors.password}
            required
          >
            <Input
              id="create-user-password"
              type="password"
              autoComplete="new-password"
              placeholder="Create a strong password"
              value={password}
              error={credentialErrors.password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (credentialErrors.password) {
                  setCredentialErrors((prev) => ({
                    ...prev,
                    password: undefined,
                  }));
                }
              }}
            />
          </FormField>

          <FormField
            label="Confirm password"
            htmlFor="create-user-confirm"
            error={credentialErrors.confirmPassword}
            required
          >
            <Input
              id="create-user-confirm"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              error={credentialErrors.confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (credentialErrors.confirmPassword) {
                  setCredentialErrors((prev) => ({
                    ...prev,
                    confirmPassword: undefined,
                  }));
                }
              }}
            />
          </FormField>
        </form>
      ) : (
        <form
          id="create-user-details"
          onSubmit={handleDetailsSubmit}
          noValidate
          className="flex flex-col gap-4"
        >
          <FormField
            label="Full name"
            htmlFor="create-user-name"
            error={detailErrors.name}
            required
          >
            <Input
              id="create-user-name"
              autoComplete="name"
              placeholder="Alex Rivera"
              value={name}
              error={detailErrors.name}
              onChange={(e) => {
                setName(e.target.value);
                if (detailErrors.name) {
                  setDetailErrors((prev) => ({ ...prev, name: undefined }));
                }
              }}
            />
          </FormField>

          <FormField
            label="Email address"
            htmlFor="create-user-email"
            error={detailErrors.email}
            required
          >
            <Input
              id="create-user-email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              error={detailErrors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (detailErrors.email) {
                  setDetailErrors((prev) => ({ ...prev, email: undefined }));
                }
              }}
            />
          </FormField>

          <DepartmentField
            id="create-user-department"
            value={department}
            error={detailErrors.department}
            disabled={isLoading}
            onChange={(next) => {
              setDepartment(next);
              if (detailErrors.department) {
                setDetailErrors((prev) => ({
                  ...prev,
                  department: undefined,
                }));
              }
            }}
          />

          <p className="rounded-lg border border-outline-gray-2 bg-surface-gray-1 px-3 py-2 text-sm text-ink-gray-6">
            Role is fixed to{' '}
            <span className="font-medium text-ink-gray-8">{roleLabel}</span> for
            your account type.
          </p>
        </form>
      )}
    </Dialog>
  );
}

export function EditStaffModal({
  open,
  staff,
  onClose,
  onSubmit,
  isLoading = false,
}: EditStaffModalProps) {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState(DEFAULT_STAFF_DEPARTMENT);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<
    DetailErrors & {
      username?: string;
      password?: string;
      confirmPassword?: string;
    }
  >({});

  useEffect(() => {
    if (!open || !staff) {
      return;
    }
    setName(staff.name);
    setUsername(staff.username ?? '');
    setEmail(staff.email);
    setDepartment(
      normalizeDepartmentName(staff.department ?? DEFAULT_STAFF_DEPARTMENT) ||
        DEFAULT_STAFF_DEPARTMENT,
    );
    setPassword('');
    setConfirmPassword('');
    setErrors({});
  }, [open, staff]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: DetailErrors & {
      username?: string;
      password?: string;
      confirmPassword?: string;
    } = {};
    const trimmedName = name.trim();
    const trimmedUsername = username.trim().toLowerCase();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedDepartment = normalizeDepartmentName(department);
    const wantsPasswordUpdate = password.length > 0 || confirmPassword.length > 0;

    if (trimmedName.length < 2) {
      nextErrors.name = 'Name must be at least 2 characters';
    }

    if (trimmedUsername.length < 3) {
      nextErrors.username = 'Username must be at least 3 characters';
    } else if (!/^[a-z0-9._-]+$/.test(trimmedUsername)) {
      nextErrors.username =
        'Use letters, numbers, dots, underscores, or hyphens only';
    }

    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (trimmedDepartment.length < 2) {
      nextErrors.department = 'Select or add a department';
    }

    if (wantsPasswordUpdate) {
      if (password.length < 8) {
        nextErrors.password = 'Password must be at least 8 characters';
      }
      if (confirmPassword !== password) {
        nextErrors.confirmPassword = 'Passwords do not match';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    onSubmit({
      name: trimmedName,
      username: trimmedUsername,
      email: trimmedEmail,
      department: trimmedDepartment,
      ...(wantsPasswordUpdate ? { password } : {}),
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      preventClose={isLoading}
      title="Edit Staff"
      description="Update profile details. Leave password blank to keep the current one."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-staff-form"
            variant="solid"
            theme="blue"
            isLoading={isLoading}
          >
            Save changes
          </Button>
        </div>
      }
    >
      <form
        id="edit-staff-form"
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col gap-4"
      >
        <FormField
          label="Full name"
          htmlFor="edit-staff-name"
          error={errors.name}
          required
        >
          <Input
            id="edit-staff-name"
            autoComplete="name"
            value={name}
            error={errors.name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) {
                setErrors((prev) => ({ ...prev, name: undefined }));
              }
            }}
          />
        </FormField>

        <FormField
          label="Username"
          htmlFor="edit-staff-username"
          error={errors.username}
          required
        >
          <Input
            id="edit-staff-username"
            autoComplete="off"
            value={username}
            error={errors.username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username) {
                setErrors((prev) => ({ ...prev, username: undefined }));
              }
            }}
          />
        </FormField>

        <FormField
          label="Email address"
          htmlFor="edit-staff-email"
          error={errors.email}
          required
        >
          <Input
            id="edit-staff-email"
            type="email"
            autoComplete="email"
            value={email}
            error={errors.email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
          />
        </FormField>

        <DepartmentField
          id="edit-staff-department"
          value={department}
          error={errors.department}
          disabled={isLoading}
          onChange={(next) => {
            setDepartment(next);
            if (errors.department) {
              setErrors((prev) => ({ ...prev, department: undefined }));
            }
          }}
        />

        <FormField
          label="New password"
          htmlFor="edit-staff-password"
          description="Optional. Leave blank to keep the current password."
          error={errors.password}
        >
          <Input
            id="edit-staff-password"
            type="password"
            autoComplete="new-password"
            placeholder="Leave blank to keep current"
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

        <FormField
          label="Confirm new password"
          htmlFor="edit-staff-confirm-password"
          error={errors.confirmPassword}
        >
          <Input
            id="edit-staff-confirm-password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            error={errors.confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: undefined,
                }));
              }
            }}
          />
        </FormField>
      </form>
    </Dialog>
  );
}
