import { DEFAULT_STAFF_DEPARTMENT } from '../constants/departments';
import { env } from './env';
import { User } from '../models/User';
import { hashPassword } from '../utils/password';

/** Migrate legacy role values before schema validation rejects them. */
export async function migrateLegacyUserRoles(): Promise<void> {
  const [superadminResult, memberResult, departmentResult] = await Promise.all([
    User.collection.updateMany(
      { role: 'superadmin' },
      { $set: { role: 'admin' } },
    ),
    User.collection.updateMany(
      { role: 'member' },
      { $set: { role: 'staff' } },
    ),
    User.collection.updateMany(
      {
        role: 'staff',
        $or: [{ department: { $exists: false } }, { department: null }, { department: '' }],
      },
      { $set: { department: DEFAULT_STAFF_DEPARTMENT } },
    ),
  ]);

  const migratedRoles =
    (superadminResult.modifiedCount ?? 0) + (memberResult.modifiedCount ?? 0);
  if (migratedRoles > 0) {
    console.log(
      `✅ Migrated ${migratedRoles} user role(s) to admin/staff (from superadmin/member)`,
    );
  }

  if ((departmentResult.modifiedCount ?? 0) > 0) {
    console.log(
      `✅ Assigned default department to ${departmentResult.modifiedCount} staff account(s)`,
    );
  }
}

export async function seedAdmin(): Promise<void> {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD) {
    return;
  }

  const email = env.ADMIN_EMAIL ?? `${env.ADMIN_USERNAME}@taskflow.local`;

  const existing = await User.findOne({
    $or: [{ username: env.ADMIN_USERNAME }, { email }],
  });

  if (existing) {
    let changed = false;

    if (!existing.username) {
      existing.username = env.ADMIN_USERNAME;
      changed = true;
    }

    if (existing.role !== 'admin') {
      existing.role = 'admin';
      changed = true;
    }

    if (changed) {
      await existing.save();
    }
    return;
  }

  const passwordHash = await hashPassword(env.ADMIN_PASSWORD);

  await User.create({
    name: env.ADMIN_NAME,
    username: env.ADMIN_USERNAME,
    email,
    password: passwordHash,
    role: 'admin',
  });

  console.log(
    `✅ Admin account initialized (username: "${env.ADMIN_USERNAME}", email: "${email}")`,
  );
}
