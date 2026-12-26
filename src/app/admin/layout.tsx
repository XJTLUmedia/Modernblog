import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { sessionCookie, sessionUser } from '@/lib/cookies'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await sessionUser((await cookies()).get(sessionCookie)?.value)
  if (!user) redirect('/auth/login')
  if (!user.isAdmin) redirect('/')
  return children
}
