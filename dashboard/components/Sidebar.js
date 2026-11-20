'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Inbox, BarChart2, MessageSquare, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { href: '/inbox',     label: 'Inbox',     Icon: Inbox },
  { href: '/analytics', label: 'Analytics', Icon: BarChart2 },
];

export default function Sidebar() {
  const path = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 min-h-screen bg-bg-secondary border-r border-border-col fixed left-0 top-0 z-20">
        {/* Logo */}
        <div className="flex items-center gap-2 px-5 py-5 border-b border-border-col">
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
            <Zap size={16} className="text-bg-primary" />
          </div>
          <span className="text-text-primary font-semibold text-sm tracking-wide">OmniDesk</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map(({ href, label, Icon }) => {
            const active = path.startsWith(href);
            return (
              <Link key={href} href={href}>
                <motion.div
                  whileHover={{ x: 2 }}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-bg-primary'
                      : 'text-text-secondary hover:bg-bg-surface hover:text-text-primary'
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </motion.div>
              </Link>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-border-col">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-bg-elevated flex items-center justify-center text-xs font-bold text-accent">O</div>
            <span className="text-text-secondary text-xs">Owner</span>
          </div>
        </div>
      </aside>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-20 bg-bg-secondary border-t border-border-col flex justify-around py-2">
        {navItems.map(({ href, label, Icon }) => {
          const active = path.startsWith(href);
          return (
            <Link key={href} href={href} className="flex flex-col items-center gap-1">
              <Icon size={20} className={active ? 'text-accent' : 'text-text-secondary'} />
              <span className={`text-xs ${active ? 'text-accent font-semibold' : 'text-text-secondary'}`}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
