import type { OrganizationPermission, OrganizationRole } from './model.js';

const ROLE_PERMISSIONS: Readonly<Record<OrganizationRole, ReadonlySet<OrganizationPermission>>> = {
  owner: new Set([
    'organization.read',
    'organization.settings.manage',
    'members.invite',
    'members.remove',
    'members.roles.manage',
    'github.account.read',
    'github.account.connect',
    'github.account.disconnect',
    'assets.create',
    'assets.update',
    'assets.validate',
    'assets.publish',
    'assets.deprecate',
    'assets.visibility.manage',
    'private_assets.read',
    'audit.read',
  ]),
  admin: new Set([
    'organization.read',
    'organization.settings.manage',
    'members.invite',
    'members.remove',
    'github.account.read',
    'github.account.connect',
    'github.account.disconnect',
    'assets.create',
    'assets.update',
    'assets.validate',
    'assets.publish',
    'assets.deprecate',
    'assets.visibility.manage',
    'private_assets.read',
    'audit.read',
  ]),
  publisher: new Set([
    'organization.read',
    'github.account.read',
    'assets.create',
    'assets.update',
    'assets.validate',
    'assets.publish',
    'assets.deprecate',
    'private_assets.read',
  ]),
  maintainer: new Set([
    'organization.read',
    'github.account.read',
    'assets.update',
    'assets.validate',
    'private_assets.read',
  ]),
  member: new Set(['organization.read', 'private_assets.read']),
};

export function roleHasPermission(
  role: OrganizationRole,
  permission: OrganizationPermission,
): boolean {
  return ROLE_PERMISSIONS[role].has(permission);
}
