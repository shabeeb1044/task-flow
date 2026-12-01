export type UserRole = 'admin' | 'staff';

export interface AuthUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  department?: string;
  createdAt?: string;
}

export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'archived';

export interface ProjectSummary {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  owner: AuthUser;
  members: AuthUser[];
  dueDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline?: string | null;
  projectId: string;
  projectTitle?: string;
  parentId?: string | null;
  nestingDepth?: number;
  subtaskCount?: number;
  completedSubtaskCount?: number;
  subtasks?: TaskItem[];
  assignee?: AuthUser | null;
  createdBy?: AuthUser;
  createdAt: string;
  updatedAt: string;
}

export interface CommentItem {
  id: string;
  taskId: string;
  projectId: string;
  author: AuthUser;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  projectId: string;
  taskId?: string;
  actor: AuthUser;
  type: string;
  fromStatus?: TaskStatus;
  toStatus?: TaskStatus;
  message: string;
  createdAt: string;
}

export interface DashboardSummary {
  totalProjects: number;
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  assignedToMe: TaskItem[];
  recentActivities: ActivityItem[];
}

export interface ProjectFilters {
  search?: string;
  status?: ProjectStatus | 'all';
  page?: number;
  limit?: number;
}

export interface TaskDraftInput {
  id?: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  deadline?: string | null;
  assignee?: string | null;
  subtasks?: TaskDraftInput[];
}

export interface TaskFilters {
  projectId?: string;
  search?: string;
  status?: TaskStatus | 'all';
  priority?: TaskPriority | 'all';
  assignee?: string;
  assignedToMe?: boolean;
  parentId?: string | 'all' | 'none';
  includeSubtasks?: boolean;
  page?: number;
  limit?: number;
}

