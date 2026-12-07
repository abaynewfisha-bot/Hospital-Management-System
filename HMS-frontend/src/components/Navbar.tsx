import { Bell, LogOut, Search } from 'lucide-react'
import type { User } from '../models/user'

export function Navbar({
  user,
  onLogout,
}: {
  user: User
  onLogout?: () => void
}) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5">
      <label className="flex h-9 w-full max-w-sm items-center gap-2 rounded-lg border border-slate-200 px-3">
        <Search size={15} className="text-slate-400" />
        <input
          aria-label="Search"
          className="min-w-0 flex-1 border-0 bg-transparent text-sm outline-none"
          placeholder="Search..."
        />
      </label>
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Notifications" className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-slate-100">
          <Bell size={17} />
        </button>
        <div className="text-right">
          <p className="m-0 text-xs font-semibold text-slate-800">{user.firstName} {user.lastName}</p>
          <p className="m-0 text-[10px] capitalize text-slate-500">{user.role.replace('_', ' ')}</p>
        </div>
        {onLogout && (
          <button type="button" onClick={onLogout} aria-label="Log out" className="grid size-9 place-items-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600">
            <LogOut size={17} />
          </button>
        )}
      </div>
    </header>
  )
}