import type { ReactNode } from 'react'
import { Footer } from '../components/Footer'
import { Navbar } from '../components/Navbar'
import { Sidebar, type SidebarItem } from '../components/Sidebar'
import type { User } from '../models/user'

export function AdminLayout({
  user,
  children,
  sidebarItems,
  onLogout,
}: {
  user: User
  children: ReactNode
  sidebarItems: SidebarItem[]
  onLogout?: () => void
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar title="HMS Admin" items={sidebarItems} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar user={user} onLogout={onLogout} />
        <main className="flex-1 p-5">{children}</main>
        <Footer />
      </div>
    </div>
  )
}