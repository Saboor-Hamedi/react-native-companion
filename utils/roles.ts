export type UserRole = 'admin' | 'manager' | 'reader';

export function normalizeRole(role?: string | null): UserRole {
  const r = String(role || '').toLowerCase().trim();
  if (r === 'admin') return 'admin';
  if (r === 'manager') return 'manager';
  return 'reader';
}

export function isAdmin(user?: { role?: string | null } | null): boolean {
  return normalizeRole(user?.role) === 'admin';
}

export function isManager(user?: { role?: string | null } | null): boolean {
  return normalizeRole(user?.role) === 'manager';
}

/** Admins and Managers can create, edit, delete, and manage posts. */
export function canManagePosts(user?: { role?: string | null } | null): boolean {
  const r = normalizeRole(user?.role);
  return r === 'admin' || r === 'manager';
}

export const ROLE_META: Record<
  UserRole,
  { label: string; description: string; color: string }
> = {
  admin: {
    label: 'Admin',
    description: 'Full access · Manage users, roles, analytics & all posts',
    color: '#DC2626',
  },
  manager: {
    label: 'Manager',
    description: 'Content access · Create, edit, publish & delete posts',
    color: '#2563EB',
  },
  reader: {
    label: 'Reader',
    description: 'Standard access · Read, bookmark, like & purchase posts',
    color: '#64748B',
  },
};
