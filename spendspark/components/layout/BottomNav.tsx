'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, List, CreditCard, Target, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard', icon: Home, label: 'Home' },
  { href: '/expenses', icon: List, label: 'Expenses' },
  { href: '/subscriptions', icon: CreditCard, label: 'Subs' },
  { href: '/goals', icon: Target, label: 'Goals' },
  { href: '/profile', icon: User, label: 'Profile' },
]

interface BottomNavProps {
  onAddExpense?: () => void
}

export function BottomNav({ onAddExpense }: BottomNavProps) {
  const pathname = usePathname()

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-40 safe-area-inset-bottom">
      <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto relative">
        {navItems.slice(0, 2).map((item) => (
          <NavItem key={item.href} item={item} active={pathname === item.href} />
        ))}

        {/* FAB */}
        <div className="relative -mt-6">
          <button
            onClick={onAddExpense}
            className="w-14 h-14 bg-purple-700 rounded-full flex items-center justify-center shadow-lg hover:bg-purple-800 active:scale-95 transition-all duration-150"
          >
            <span className="text-white text-2xl font-light leading-none">+</span>
          </button>
        </div>

        {navItems.slice(2).map((item) => (
          <NavItem key={item.href} item={item} active={pathname === item.href} />
        ))}
      </div>
    </nav>
  )
}

function NavItem({ item, active }: { item: typeof navItems[0]; active: boolean }) {
  return (
    <Link
      href={item.href}
      className={cn(
        'flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors',
        active ? 'text-purple-700' : 'text-gray-400'
      )}
    >
      <item.icon size={20} strokeWidth={active ? 2.5 : 2} />
      <span className="text-[10px] font-medium">{item.label}</span>
    </Link>
  )
}
