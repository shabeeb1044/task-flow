import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, FormField, Input, Select } from '@/components/common';
import {
  useCreateDepartmentMutation,
  useDepartmentsQuery,
} from '@/hooks/useDepartments';
import {
  ADD_DEPARTMENT_VALUE,
  normalizeDepartmentName,
} from '@/utils/departments';

interface DepartmentFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  description?: string;
}

export function DepartmentField({
  id,
  value,
  onChange,
  error,
  disabled = false,
  description = 'IT company team / role for this staff member.',
}: DepartmentFieldProps) {
  const departmentsQuery = useDepartmentsQuery(true);
  const createDepartmentMutation = useCreateDepartmentMutation();

  const [isAdding, setIsAdding] = useState(false);
  const [newDepartment, setNewDepartment] = useState('');
  const [addError, setAddError] = useState<string | undefined>();

  const options = useMemo(() => {
    const names = (departmentsQuery.data ?? []).map((item) => item.name);
    const unique = Array.from(new Set(names));
    if (value && !unique.includes(value)) {
      unique.unshift(value);
    }
    return [
      ...unique.map((name) => ({ label: name, value: name })),
      { label: '+ Add new department…', value: ADD_DEPARTMENT_VALUE },
    ];
  }, [departmentsQuery.data, value]);

  const handleSelectChange = (nextValue: string) => {
    if (nextValue === ADD_DEPARTMENT_VALUE) {
      setIsAdding(true);
      setNewDepartment('');
      setAddError(undefined);
      return;
    }
    setIsAdding(false);
    onChange(nextValue);
  };

  const handleAddDepartment = () => {
    const trimmed = normalizeDepartmentName(newDepartment);
    if (trimmed.length < 2) {
      setAddError('Department name must be at least 2 characters');
      return;
    }
    if (trimmed.length > 80) {
      setAddError('Department name must be at most 80 characters');
      return;
    }

    createDepartmentMutation.mutate(
      { name: trimmed },
      {
        onSuccess: (created) => {
          onChange(created.name);
          setIsAdding(false);
          setNewDepartment('');
          setAddError(undefined);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <FormField
        label="Department"
        htmlFor={id}
        description={description}
        error={error}
        required
      >
        <Select
          id={id}
          options={options}
          value={isAdding ? ADD_DEPARTMENT_VALUE : value}
          error={error}
          disabled={disabled || departmentsQuery.isLoading}
          onChange={(e) => handleSelectChange(e.target.value)}
        />
      </FormField>

      {isAdding ? (
        <div className="rounded-lg border border-outline-gray-2 bg-surface-gray-1 p-3">
          <FormField
            label="New department name"
            htmlFor={`${id}-new`}
            error={addError}
            required
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id={`${id}-new`}
                autoFocus
                placeholder="e.g. SEO Specialist"
                value={newDepartment}
                error={addError}
                disabled={createDepartmentMutation.isPending}
                onChange={(e) => {
                  setNewDepartment(e.target.value);
                  if (addError) {
                    setAddError(undefined);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDepartment();
                  }
                }}
              />
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={createDepartmentMutation.isPending}
                  onClick={() => {
                    setIsAdding(false);
                    setNewDepartment('');
                    setAddError(undefined);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="solid"
                  theme="blue"
                  leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
                  isLoading={createDepartmentMutation.isPending}
                  onClick={handleAddDepartment}
                >
                  Add
                </Button>
              </div>
            </div>
          </FormField>
        </div>
      ) : null}
    </div>
  );
}
