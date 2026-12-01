import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  FolderKanban,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardSkeleton,
  CardTitle,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  type SelectOption,
} from '@/components/common';
import {
  ProjectFormModal,
  type ProjectFormValues,
} from '@/components/projects/ProjectFormModal';
import {
  useCreateProjectMutation,
  useDeleteProjectMutation,
  useProjectsQuery,
  useUpdateProjectMutation,
} from '@/hooks/useProjects';
import { useAppSelector } from '@/hooks/useRedux';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeApiError } from '@/api/axiosClient';
import { canManageTasks, seesOnlyAssignedWork } from '@/utils/roles';
import type { ProjectStatus, ProjectSummary } from '@/types/domain.types';
import { formatDate, PROJECT_STATUS_META } from '@/utils/format';

const STATUS_FILTER_OPTIONS: readonly SelectOption[] = [
  { label: 'All statuses', value: 'all' },
  { label: 'Active', value: 'active' },
  { label: 'On Hold', value: 'on_hold' },
  { label: 'Completed', value: 'completed' },
  { label: 'Archived', value: 'archived' },
];

function EditProjectModalHost({
  project,
  onClose,
}: {
  project: ProjectSummary;
  onClose: () => void;
}) {
  const updateMutation = useUpdateProjectMutation(project.id);

  const handleSubmit = (values: ProjectFormValues) => {
    updateMutation.mutate(values, {
      onSuccess: () => onClose(),
    });
  };

  return (
    <ProjectFormModal
      open
      onClose={onClose}
      initialData={project}
      onSubmit={handleSubmit}
      isLoading={updateMutation.isPending}
    />
  );
}

export function ProjectsPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const canManage = canManageTasks(currentUser?.role);
  const ownWorkOnly = seesOnlyAssignedWork(currentUser?.role);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectSummary | null>(
    null,
  );
  const [deletingProject, setDeletingProject] = useState<ProjectSummary | null>(
    null,
  );

  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading, isError, error, refetch } = useProjectsQuery({
    search: debouncedSearch.trim() || undefined,
    status: statusFilter,
    page,
    limit: 9,
  });

  const createMutation = useCreateProjectMutation();
  const deleteMutation = useDeleteProjectMutation();

  const handleCreate = (values: ProjectFormValues) => {
    createMutation.mutate(values, {
      onSuccess: () => setIsCreateOpen(false),
    });
  };

  const handleDelete = () => {
    if (!deletingProject) {
      return;
    }
    deleteMutation.mutate(deletingProject.id, {
      onSuccess: () => setDeletingProject(null),
    });
  };

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold text-ink-gray-8">Projects</h1>
          <p className="text-p-base text-ink-gray-5">
            {ownWorkOnly
              ? 'Projects that include work assigned to you.'
              : 'Manage team workspaces, track milestones, and drill into project tasks.'}
          </p>
        </div>
        {canManage ? (
          <Button
            variant="solid"
            theme="blue"
            size="md"
            onClick={() => setIsCreateOpen(true)}
            leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
          >
            New Project
          </Button>
        ) : null}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-gray-4"
          />
          <Input
            placeholder="Search projects..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="ps-8"
          />
        </div>
        <div className="w-44">
          <Select
            aria-label="Filter by project status"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={(e) => {
              setStatusFilter(e.target.value as ProjectStatus | 'all');
              setPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <CardSkeleton key={idx} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Unable to load projects"
          message={normalizeApiError(error).message}
          onRetry={() => void refetch()}
        />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title={
            debouncedSearch || statusFilter !== 'all'
              ? 'No matching projects'
              : ownWorkOnly
                ? 'No assigned projects'
                : 'No projects yet'
          }
          description={
            debouncedSearch || statusFilter !== 'all'
              ? 'Try clearing your search or status filter.'
              : ownWorkOnly
                ? 'Projects appear here when you have work assigned in them.'
                : 'Create your first project to begin tracking tasks with your team.'
          }
          icon={<FolderKanban strokeWidth={1.5} className="size-7.5" />}
          action={
            canManage ? (
              <Button
                variant="solid"
                theme="blue"
                onClick={() => setIsCreateOpen(true)}
                leftIcon={<Plus strokeWidth={1.5} className="size-4" />}
              >
                Create Project
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((project) => {
              const statusMeta = PROJECT_STATUS_META[project.status];
              const isOwner = currentUser?.id === project.owner.id;

              return (
                <Card
                  key={project.id}
                  className="justify-between transition-shadow duration-150 hover:shadow-elevation-base"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/projects/${project.id}`}
                        className="min-w-0 flex-1"
                      >
                        <CardTitle className="truncate hover:text-ink-blue-2">
                          {project.title}
                        </CardTitle>
                      </Link>
                      <Badge theme={statusMeta.theme} size="md">
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <CardDescription className="line-clamp-2 min-h-10">
                      {project.description || 'No description provided.'}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex flex-wrap items-center gap-4 text-xs text-ink-gray-5">
                    <span className="inline-flex items-center gap-1.5 font-numeric">
                      <Users strokeWidth={1.5} className="size-3.5" />
                      {project.members.length}{' '}
                      {project.members.length === 1 ? 'member' : 'members'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-numeric">
                      <Calendar strokeWidth={1.5} className="size-3.5" />
                      Due {formatDate(project.dueDate)}
                    </span>
                  </CardContent>

                  <CardFooter bordered className="justify-between">
                    <Link to={`/projects/${project.id}`}>
                      <Button variant="subtle" size="sm">
                        Open Details
                      </Button>
                    </Link>

                    {isOwner && canManage ? (
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          iconOnly
                          aria-label={`Edit ${project.title}`}
                          onClick={() => setEditingProject(project)}
                        >
                          <Pencil strokeWidth={1.5} className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          theme="red"
                          size="sm"
                          iconOnly
                          aria-label={`Delete ${project.title}`}
                          onClick={() => setDeletingProject(project)}
                        >
                          <Trash2 strokeWidth={1.5} className="size-4" />
                        </Button>
                      </div>
                    ) : null}
                  </CardFooter>
                </Card>
              );
            })}
          </div>

          <Pagination meta={data.meta} onPageChange={setPage} />
        </>
      )}

      <ProjectFormModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
        isLoading={createMutation.isPending}
      />

      {editingProject ? (
        <EditProjectModalHost
          project={editingProject}
          onClose={() => setEditingProject(null)}
        />
      ) : null}

      <ConfirmDialog
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        onConfirm={handleDelete}
        title="Delete project?"
        description={`This will permanently delete "${deletingProject?.title ?? ''}" along with all its tasks, comments, and activity history.`}
        confirmLabel="Delete Project"
        isLoading={deleteMutation.isPending}
      />
    </section>
  );
}

