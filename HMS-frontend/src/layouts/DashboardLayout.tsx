import type { ReactNode } from 'react'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import type { User } from '../models/user'

export function DashboardLayout({
  user,
  children,
  onLogout,
}: {
  user: User
  children: ReactNode
  onLogout?: () => void
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <Navbar user={user} onLogout={onLogout} />
      <main className="flex-1 p-5">{children}</main>
      <Footer />
    </div>
  )
}