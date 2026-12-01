'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { motion } from 'framer-motion';
import { Inbox, BarChart2, Sparkles, LogOut } from 'lucide-react';
import { auth } from '../lib/firebase';
import { PLATFORMS, PlatformIcon } from './Chips';

export default function Sidebar({ activeChannel, onSelectChannel, channelCounts = {} }) {
  const router = useRouter();
  const path = usePathname();
  const isInbox = path.startsWith('/inbox');
  const handleSignOut = async () => {
    if (auth) await signOut(auth);
    router.replace('/login');
  };

  const items = [
    { id: 'all', href: '/inbox', label: 'Inbox', icon: <Inbox size={16} />, active: isInbox && activeChannel === 'all' },
    { id: 'analytics', href: '/analytics', label: 'Performance', icon: <BarChart2 size={16} />, active: path === '/analytics' },
    ...Object.entries(PLATFORMS).map(([id, p]) => ({
      id, href: '/inbox', label: p.label, icon: <PlatformIcon channel={id} size={9} />, active: isInbox && activeChannel === id,
    })),
  ];

  const NavItem = ({ it }) => (
    <Link href={it.href} onClick={() => it.id !== 'analytics' && onSelectChannel?.(it.id)}
      className="relative flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-semibold">
      {it.active && (
        <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-white/15 border border-white/20"
          transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
      )}
      <span className={`relative flex items-center gap-2.5 ${it.active ? 'text-white' : 'text-app-cream/70 hover:text-white'}`}>
        {it.icon}{it.label}
      </span>
      {channelCounts[it.id] > 0 && (
        <span className="relative text-[10px] font-bold min-w-5 h-5 px-1.5 grid place-items-center rounded-full bg-app-blue text-app-brown">
          {channelCounts[it.id]}
        </span>
      )}
    </Link>
  );

  return (
    <>
      <aside className="hidden md:flex flex-col w-56 my-3 ml-3 glass-dark flex-shrink-0 z-30 select-none">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-app-blue to-[#4A90E2] grid place-items-center shadow-lg shadow-app-blue/30">
            <Sparkles size={17} className="text-white" />
          </div>
          <span className="font-bold tracking-tight text-white">OmniDesk</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {items.slice(0, 2).map(it => <NavItem key={it.id} it={it} />)}
          <div className="px-3 pt-5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-app-cream/40">Platforms</div>
          {items.slice(2).map(it => <NavItem key={it.id} it={it} />)}
        </nav>

        <div className="m-3 p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#25D366] shadow-[0_0_8px_#25D366]" />
            <span className="text-[11px] text-app-cream/80 truncate">Auto-reply on</span>
          </div>
          <button type="button" onClick={handleSignOut} title="Sign out" aria-label="Sign out"
            className="p-1.5 rounded-lg text-app-cream/60 hover:text-white hover:bg-white/10 transition">
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* Mobile bottom bar */}
      <nav className="md:hidden fixed bottom-2 left-2 right-2 z-40 glass-dark flex justify-around py-2.5">
        {items.slice(0, 5).map(it => (
          <Link key={it.id} href={it.href} onClick={() => it.id !== 'analytics' && onSelectChannel?.(it.id)}
            className={`flex flex-col items-center gap-1 text-[10px] ${it.active ? 'text-white font-bold' : 'text-app-cream/60'}`}>
            {it.icon}<span>{it.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
