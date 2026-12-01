import mongoose from 'mongoose';
import './../config/env';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { migrateLegacyUserRoles, seedAdmin } from '../config/seedAdmin';
import { env } from '../config/env';
import { IUserDocument, User, UserRole } from '../models/User';
import { seedDefaultDepartments } from '../services/department.service';
import { Project, ProjectStatus } from '../models/Project';
import { Task, TaskPriority, TaskStatus } from '../models/Task';
import { Comment } from '../models/Comment';
import { Activity } from '../models/Activity';
import { hashPassword } from './password';

function daysFromNow(offsetDays: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date;
}

interface SeedUserSpec {
  name: string;
  username: string;
  email: string;
  role: UserRole;
  department?: string;
}

interface SeedProjectSpec {
  key: string;
  title: string;
  description: string;
  status: ProjectStatus;
  ownerEmail: string;
  memberEmails: string[];
  dueDate: Date | null;
}

interface SeedTaskSpec {
  projectKey: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  deadline: Date | null;
  assigneeEmail: string | null;
  createdByEmail: string;
  parentTitle?: string;
  previousStatus?: TaskStatus;
  comments?: Array<{ authorEmail: string; content: string }>;
}

const DEMO_USERS: readonly SeedUserSpec[] = [
  {
    name: 'Maya Lin',
    username: 'maya',
    email: 'maya@taskflow.local',
    role: 'staff',
    department: 'Website Developer',
  },
  {
    name: 'Daniel Ortiz',
    username: 'daniel',
    email: 'daniel@taskflow.local',
    role: 'staff',
    department: 'Graphic Design',
  },
  {
    name: 'Priya Nair',
    username: 'priya',
    email: 'priya@taskflow.local',
    role: 'staff',
    department: 'UI/UX Design',
  },
];

async function upsertDemoUser(
  spec: SeedUserSpec,
  hashedPassword: string,
): Promise<IUserDocument> {
  const existing = await User.findOne({ email: spec.email });
  if (existing) {
    if (spec.department && existing.department !== spec.department) {
      existing.department = spec.department;
      await existing.save();
    }
    return existing;
  }
  return User.create({
    name: spec.name,
    username: spec.username,
    email: spec.email,
    password: hashedPassword,
    role: spec.role,
    ...(spec.department ? { department: spec.department } : {}),
  });
}

async function runSeed(): Promise<void> {
  await connectDatabase();
  await migrateLegacyUserRoles();
  await seedDefaultDepartments();
  await seedAdmin();

  const adminUsername = env.ADMIN_USERNAME ?? 'admin';
  const admin = await User.findOne({
    $or: [{ username: adminUsername }, { role: 'admin' }],
  });

  if (!admin) {
    throw new Error(
      'Admin account not found. Ensure ADMIN_USERNAME and ADMIN_PASSWORD are set in server/.env.',
    );
  }

  const demoPasswordHash = await hashPassword('Staff@123');
  const userByEmail = new Map<string, IUserDocument>();
  userByEmail.set(admin.email, admin);

  for (const spec of DEMO_USERS) {
    const userDoc = await upsertDemoUser(spec, demoPasswordHash);
    userByEmail.set(userDoc.email, userDoc);
  }

  const getUser = (email: string): IUserDocument => {
    const found = userByEmail.get(email);
    if (!found) {
      throw new Error(`Missing seeded user for email: ${email}`);
    }
    return found;
  };

  const projectSpecs: readonly SeedProjectSpec[] = [
    {
      key: 'platform',
      title: 'TaskFlow Platform v2',
      description:
        'Core web application overhaul with Espresso design system, real-time analytics dashboard, and role-based project workflows.',
      status: 'active',
      ownerEmail: admin.email,
      memberEmails: [
        admin.email,
        'maya@taskflow.local',
        'daniel@taskflow.local',
        'priya@taskflow.local',
      ],
      dueDate: daysFromNow(21),
    },
    {
      key: 'mobile',
      title: 'Mobile Companion App',
      description:
        'Cross-platform mobile client for push notifications, quick task status updates, and offline comment drafts.',
      status: 'active',
      ownerEmail: admin.email,
      memberEmails: [
        admin.email,
        'maya@taskflow.local',
        'priya@taskflow.local',
      ],
      dueDate: daysFromNow(35),
    },
    {
      key: 'analytics',
      title: 'Customer Analytics Migration',
      description:
        'Migrate legacy reporting pipelines to MongoDB aggregation views with paginated exports and SLA tracking.',
      status: 'on_hold',
      ownerEmail: 'maya@taskflow.local',
      memberEmails: [
        'maya@taskflow.local',
        admin.email,
        'daniel@taskflow.local',
      ],
      dueDate: daysFromNow(14),
    },
    {
      key: 'security',
      title: 'Q3 Security Hardening',
      description:
        'Enforce strict Zod input validation, rate limiting, NoSQL operator sanitization, and JWT HS256 token verification.',
      status: 'completed',
      ownerEmail: admin.email,
      memberEmails: [admin.email, 'daniel@taskflow.local'],
      dueDate: daysFromNow(-10),
    },
  ];

  const projectIdsByKey = new Map<string, mongoose.Types.ObjectId>();
  let createdProjects = 0;

  for (const spec of projectSpecs) {
    const existingProject = await Project.findOne({ title: spec.title });
    if (existingProject) {
      projectIdsByKey.set(spec.key, existingProject._id);
      continue;
    }

    const owner = getUser(spec.ownerEmail);
    const members = spec.memberEmails.map((email) => getUser(email)._id);

    const created = await Project.create({
      title: spec.title,
      description: spec.description,
      status: spec.status,
      owner: owner._id,
      members,
      dueDate: spec.dueDate,
    });

    projectIdsByKey.set(spec.key, created._id);
    createdProjects += 1;

    await Activity.create({
      projectId: created._id,
      actor: owner._id,
      type: 'project_created',
      message: `Created project "${created.title}"`,
    });
  }

  const taskSpecs: readonly SeedTaskSpec[] = [
    {
      projectKey: 'platform',
      title: 'Finalize Espresso dark mode contrast tokens',
      description:
        'Audit surface-cards, surface-modal, and ink-gray contrast ratios across Dashboard and Task Details in dark mode.',
      status: 'in_progress',
      priority: 'high',
      deadline: daysFromNow(3),
      assigneeEmail: admin.email,
      createdByEmail: admin.email,
      previousStatus: 'pending',
      comments: [
        {
          authorEmail: 'maya@taskflow.local',
          content:
            'Checked modal backdrop opacity and focus shadows — both pass WCAG AA in light and dark themes.',
        },
        {
          authorEmail: admin.email,
          content:
            'Awesome, wrapping up the badge contrast tweaks today and moving to completed.',
        },
      ],
    },
    {
      projectKey: 'platform',
      title: 'Optimize MongoDB aggregation indexes for Dashboard',
      description:
        'Verify compound index on (projectId, status, priority) and deadline index for fast overdue task counts.',
      status: 'pending',
      priority: 'urgent',
      deadline: daysFromNow(-2),
      assigneeEmail: admin.email,
      createdByEmail: 'daniel@taskflow.local',
      comments: [
        {
          authorEmail: 'daniel@taskflow.local',
          content:
            'Flagging as urgent since this is 2 days past deadline before the staging release.',
        },
      ],
    },
    {
      projectKey: 'platform',
      title: 'Implement paginated team member directory picker',
      description:
        'Allow project owners to search workspace users by name or email with escaped regex queries.',
      status: 'completed',
      priority: 'medium',
      deadline: daysFromNow(-4),
      assigneeEmail: 'maya@taskflow.local',
      createdByEmail: admin.email,
      previousStatus: 'in_progress',
      comments: [
        {
          authorEmail: 'maya@taskflow.local',
          content:
            'Merged and verified with special characters in search queries.',
        },
      ],
    },
    {
      projectKey: 'platform',
      title: 'Add keyboard Escape support to dialogs and mobile drawer',
      description:
        'Ensure all modals and the mobile sidebar dismiss cleanly on Escape unless a mutation is in flight.',
      status: 'completed',
      priority: 'low',
      deadline: daysFromNow(-1),
      assigneeEmail: 'priya@taskflow.local',
      createdByEmail: admin.email,
      previousStatus: 'in_progress',
    },
    {
      projectKey: 'platform',
      title: 'Prepare end-to-end API smoke test checklist',
      description:
        'Document manual verification steps for auth, IDOR checks, task assignment validation, and pagination.',
      status: 'pending',
      priority: 'medium',
      deadline: daysFromNow(6),
      assigneeEmail: 'daniel@taskflow.local',
      createdByEmail: admin.email,
    },
    {
      projectKey: 'mobile',
      title: 'Design compact task card layout for mobile viewport',
      description:
        'Ensure priority badges, assignee initials, and deadline indicators remain scannable below 640px.',
      status: 'in_progress',
      priority: 'high',
      deadline: daysFromNow(5),
      assigneeEmail: 'priya@taskflow.local',
      createdByEmail: admin.email,
      previousStatus: 'pending',
      comments: [
        {
          authorEmail: 'priya@taskflow.local',
          content:
            'Drafted two card density variants using the 4px spacing grid; sharing screenshots shortly.',
        },
      ],
    },
    {
      projectKey: 'mobile',
      title: 'Sketch 640px card density variants',
      description: 'Produce two density options with badge, assignee, and deadline visible.',
      status: 'completed',
      priority: 'medium',
      deadline: daysFromNow(2),
      assigneeEmail: 'priya@taskflow.local',
      createdByEmail: admin.email,
      parentTitle: 'Design compact task card layout for mobile viewport',
    },
    {
      projectKey: 'mobile',
      title: 'Review spacing against 4px grid',
      description: 'Check paddings and gaps against the Espresso 4px spacing scale.',
      status: 'in_progress',
      priority: 'medium',
      deadline: daysFromNow(4),
      assigneeEmail: 'priya@taskflow.local',
      createdByEmail: admin.email,
      parentTitle: 'Design compact task card layout for mobile viewport',
    },
    {
      projectKey: 'mobile',
      title: 'Wire push notification preferences to user profile',
      description:
        'Allow team members to opt into deadline reminders and comment mention alerts.',
      status: 'pending',
      priority: 'low',
      deadline: daysFromNow(18),
      assigneeEmail: 'maya@taskflow.local',
      createdByEmail: 'maya@taskflow.local',
    },
    {
      projectKey: 'mobile',
      title: 'Resolve token refresh race condition on flaky networks',
      description:
        'Ensure concurrent 401 responses only trigger a single logout/session reset.',
      status: 'in_progress',
      priority: 'urgent',
      deadline: daysFromNow(-1),
      assigneeEmail: admin.email,
      createdByEmail: admin.email,
      previousStatus: 'pending',
    },
    {
      projectKey: 'analytics',
      title: 'Audit overdue task timezone handling in aggregation',
      description:
        'Confirm UTC deadline comparisons exclude completed tasks and match client date formatting.',
      status: 'pending',
      priority: 'high',
      deadline: daysFromNow(7),
      assigneeEmail: 'daniel@taskflow.local',
      createdByEmail: 'maya@taskflow.local',
    },
    {
      projectKey: 'analytics',
      title: 'Benchmark paginated task list queries under 50k rows',
      description:
        'Validate skip/limit query latency and confirm pagination metadata remains accurate.',
      status: 'in_progress',
      priority: 'medium',
      deadline: daysFromNow(10),
      assigneeEmail: 'maya@taskflow.local',
      createdByEmail: 'maya@taskflow.local',
      previousStatus: 'pending',
    },
    {
      projectKey: 'security',
      title: 'Enforce Zod strict input schemas across all routes',
      description:
        'Validate req.body, req.query, and req.params on every endpoint and strip unknown keys.',
      status: 'completed',
      priority: 'urgent',
      deadline: daysFromNow(-12),
      assigneeEmail: admin.email,
      createdByEmail: admin.email,
      previousStatus: 'in_progress',
    },
    {
      projectKey: 'security',
      title: 'Configure Helmet, specific-origin CORS, and auth rate limiter',
      description:
        'Lock CORS to CLIENT_URL, set 10kb JSON body limit, and rate-limit login and register endpoints.',
      status: 'completed',
      priority: 'high',
      deadline: daysFromNow(-14),
      assigneeEmail: 'daniel@taskflow.local',
      createdByEmail: admin.email,
      previousStatus: 'in_progress',
    },
  ];

  let createdTasks = 0;
  let createdComments = 0;

  for (const spec of taskSpecs) {
    const projectId = projectIdsByKey.get(spec.projectKey);
    if (!projectId) {
      continue;
    }

    const existingTask = await Task.findOne({ projectId, title: spec.title });
    if (existingTask) {
      continue;
    }

    const creator = getUser(spec.createdByEmail);
    const assignee = spec.assigneeEmail ? getUser(spec.assigneeEmail) : null;
    const parentTask = spec.parentTitle
      ? await Task.findOne({ projectId, title: spec.parentTitle })
      : null;

    const createdTask = await Task.create({
      title: spec.title,
      description: spec.description,
      status: spec.status,
      priority: spec.priority,
      deadline: spec.deadline,
      projectId,
      parentId: parentTask ? parentTask._id : null,
      assignee: assignee ? assignee._id : null,
      createdBy: creator._id,
    });
    createdTasks += 1;

    await Activity.create({
      projectId,
      taskId: createdTask._id,
      actor: creator._id,
      type: 'task_created',
      toStatus: spec.previousStatus ?? spec.status,
      message: `Created task "${createdTask.title}"`,
    });

    if (spec.previousStatus && spec.previousStatus !== spec.status) {
      const actor = assignee ?? creator;
      await Activity.create({
        projectId,
        taskId: createdTask._id,
        actor: actor._id,
        type: 'status_changed',
        fromStatus: spec.previousStatus,
        toStatus: spec.status,
        message: `Changed status of "${createdTask.title}" from ${spec.previousStatus} to ${spec.status}`,
      });
    }

    if (spec.comments) {
      for (const commentSpec of spec.comments) {
        const author = getUser(commentSpec.authorEmail);
        await Comment.create({
          taskId: createdTask._id,
          projectId,
          author: author._id,
          content: commentSpec.content,
        });
        createdComments += 1;

        await Activity.create({
          projectId,
          taskId: createdTask._id,
          actor: author._id,
          type: 'comment_added',
          message: `Commented on "${createdTask.title}"`,
        });
      }
    }
  }

  console.log(
    `✅ Dummy data seeded: ${DEMO_USERS.length} demo teammates ensured, ${createdProjects} projects added, ${createdTasks} tasks added, ${createdComments} comments added.`,
  );
}

runSeed()
  .then(async () => {
    await disconnectDatabase();
    process.exit(0);
  })
  .catch(async (err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ Seed failed:', message);
    await disconnectDatabase();
    process.exit(1);
  });

