import type { LucideIcon } from 'lucide-react'

export interface SidebarItem {
  label: string
  icon?: LucideIcon
  active?: boolean
  onClick: () => void
}

export function Sidebar({
  title = 'HMS',
  items,
}: {
  title?: string
  items: SidebarItem[]
}) {
  return (
    <aside className="flex h-full w-56 flex-col border-r border-slate-200 bg-white px-3 py-4">
      <div className="mb-5 px-3 text-lg font-bold text-slate-900">{title}</div>
      <nav className="grid gap-1">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`flex h-10 items-center gap-3 rounded-lg px-3 text-left text-sm ${item.active ? 'bg-blue-50 font-semibold text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              {Icon && <Icon size={17} />}
              {item.label}
            </button>
          )
        })}
      </nav>
    </aside>
  )
}