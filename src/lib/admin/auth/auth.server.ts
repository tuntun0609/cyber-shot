import { auth, clerkClient } from '@clerk/tanstack-react-start/server'
import { redirect } from '@tanstack/react-router'
import { ADMIN_FORBIDDEN_HREF, getSignInHref } from './access'

async function getAdminIdentity() {
  const { userId } = await auth()
  if (!userId) {
    return { access: 'signed-out' } as const
  }

  // 不缓存角色，也不信任客户端传入的 metadata 或尚未刷新的 session claims。
  const user = await clerkClient().users.getUser(userId)
  return !(user.banned || user.locked) && user.publicMetadata.role === 'admin'
    ? ({ access: 'admin', userId } as const)
    : ({ access: 'forbidden' } as const)
}

export async function getAdminAccess() {
  return (await getAdminIdentity()).access
}

export async function requireAdmin() {
  const identity = await getAdminIdentity()
  if (identity.access === 'signed-out') {
    throw redirect({ href: getSignInHref() })
  }
  if (identity.access === 'forbidden') {
    throw redirect({ href: ADMIN_FORBIDDEN_HREF })
  }
  return identity.userId
}
