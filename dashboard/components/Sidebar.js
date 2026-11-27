'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { 
  Inbox, 
  BarChart2, 
  Sparkles, 
  MessageSquare, 
  Mail, 
  Smartphone,
  Layers
} from 'lucide-react';
import { InstagramIcon } from './InstagramIcon';
import { motion } from 'framer-motion';

export default function Sidebar({ activeChannel, onSelectChannel, channelCounts = {} }) {
  const router = useRouter();
  const handleSignOut = async () => {
    if (auth) await signOut(auth);
    router.replace('/login');
  };
  const path = usePathname();
  const isInbox = path.startsWith('/inbox');

  const channels = [
    { id: 'all',       label: 'All Inboxes', icon: Layers,       color: 'text-app-brown' },
    { id: 'whatsapp',  label: 'WhatsApp',    icon: MessageSquare,color: 'text-[#25D366]' },
    { id: 'instagram', label: 'Instagram',   icon: InstagramIcon,color: 'text-[#E1306C]' },
    { id: 'gmail',     label: 'Gmail',       icon: Mail,         color: 'text-[#EA4335]' },
    { id: 'sms',       label: 'Messages',    icon: Smartphone,   color: 'text-app-blue' },
  ];

  return (
    <>
      {/* Desktop Luxury Deep Brown Sidebar */}
      <aside className="hidden md:flex flex-col w-60 h-screen bg-app-brown text-app-cream flex-shrink-0 z-30 select-none border-r border-app-brown-dark shadow-2xl">
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-app-brown-light/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-app-blue flex items-center justify-center shadow-md shadow-app-blue/20">
              <Sparkles size={17} className="text-app-brown fill-app-brown" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-app-cream-light block leading-none">
                OmniDesk
              </span>
              <span className="text-[10px] text-app-cream-muted uppercase tracking-widest mt-0.5 font-medium">
                AI Business Agent
              </span>
            </div>
          </div>
        </div>

        {/* Channels Section */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
          {/* Main Views */}
          <div>
            <div className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-app-cream-muted/70">
              Navigation
            </div>
            <div className="space-y-1">
              <Link href="/inbox">
                <div
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                    isInbox && activeChannel === 'all'
                      ? 'bg-app-blue text-app-brown shadow-sm shadow-app-blue/20'
                      : 'text-app-cream/80 hover:bg-app-brown-light hover:text-app-cream-light'
                  }`}
                  onClick={() => onSelectChannel && onSelectChannel('all')}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox size={16} />
                    <span>Unified Inbox</span>
                  </div>
                  {channelCounts['all'] > 0 && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                      isInbox && activeChannel === 'all'
                        ? 'bg-app-brown text-app-cream'
                        : 'bg-app-blue text-app-brown'
                    }`}>
                      {channelCounts['all']}
                    </span>
                  )}
                </div>
              </Link>

              <Link href="/analytics">
                <div
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                    path === '/analytics'
                      ? 'bg-app-blue text-app-brown shadow-sm shadow-app-blue/20'
                      : 'text-app-cream/80 hover:bg-app-brown-light hover:text-app-cream-light'
                  }`}
                >
                  <BarChart2 size={16} />
                  <span>Performance</span>
                </div>
              </Link>
            </div>
          </div>

          {/* Platform Inboxes Section */}
          <div>
            <div className="px-2.5 mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-app-cream-muted/70">
              <span>Platforms</span>
              <span className="text-[9px] text-app-blue font-semibold tracking-normal lowercase">live sync</span>
            </div>

            <div className="space-y-1">
              {channels.filter(c => c.id !== 'all').map(ch => {
                const Icon = ch.icon;
                const isSelected = isInbox && activeChannel === ch.id;
                const unread = channelCounts[ch.id] || 0;

                return (
                  <Link key={ch.id} href="/inbox">
                    <div
                      onClick={() => onSelectChannel && onSelectChannel(ch.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-app-cream-light text-app-brown font-semibold shadow-sm'
                          : 'text-app-cream/80 hover:bg-app-brown-light hover:text-app-cream-light'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon size={16} className={isSelected ? 'text-app-brown' : ch.color} />
                        <span>{ch.label}</span>
                      </div>
                      {unread > 0 && (
                        <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                          isSelected
                            ? 'bg-app-brown text-app-cream-light'
                            : 'bg-app-blue text-app-brown'
                        }`}>
                          {unread}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Business Account Tag Footer */}
        <div className="p-3.5 border-t border-app-brown-light/40 bg-app-brown-dark/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-app-cream-light flex items-center justify-center text-xs font-bold text-app-brown shadow-sm flex-shrink-0">
                S
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-app-cream-light leading-tight truncate">
                  Luxe Salon & Spa
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-app-blue animate-pulse" />
                  <span className="text-[10px] text-app-cream-muted leading-none">Auto-Reply Active</span>
                </div>
              </div>
            </div>

            <button type="button" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
              <div className="p-1.5 rounded-lg text-app-cream-muted hover:text-app-blue hover:bg-app-brown-light transition-all cursor-pointer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </div>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Floating Bottom Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-app-brown border-t border-app-brown-dark flex justify-around py-2.5 text-app-cream">
        <Link href="/inbox" onClick={() => onSelectChannel && onSelectChannel('all')}>
          <div className={`flex flex-col items-center gap-1 ${activeChannel === 'all' ? 'text-app-blue font-bold' : 'text-app-cream/70'}`}>
            <Inbox size={18} />
            <span className="text-[10px]">All</span>
          </div>
        </Link>
        <Link href="/inbox" onClick={() => onSelectChannel && onSelectChannel('whatsapp')}>
          <div className={`flex flex-col items-center gap-1 ${activeChannel === 'whatsapp' ? 'text-app-blue font-bold' : 'text-app-cream/70'}`}>
            <MessageSquare size={18} />
            <span className="text-[10px]">WhatsApp</span>
          </div>
        </Link>
        <Link href="/inbox" onClick={() => onSelectChannel && onSelectChannel('instagram')}>
          <div className={`flex flex-col items-center gap-1 ${activeChannel === 'instagram' ? 'text-app-blue font-bold' : 'text-app-cream/70'}`}>
            <InstagramIcon size={18} />
            <span className="text-[10px]">Insta</span>
          </div>
        </Link>
        <Link href="/inbox" onClick={() => onSelectChannel && onSelectChannel('gmail')}>
          <div className={`flex flex-col items-center gap-1 ${activeChannel === 'gmail' ? 'text-app-blue font-bold' : 'text-app-cream/70'}`}>
            <Mail size={18} />
            <span className="text-[10px]">Gmail</span>
          </div>
        </Link>
        <Link href="/analytics">
          <div className={`flex flex-col items-center gap-1 ${path === '/analytics' ? 'text-app-blue font-bold' : 'text-app-cream/70'}`}>
            <BarChart2 size={18} />
            <span className="text-[10px]">Analytics</span>
          </div>
        </Link>
      </nav>
    </>
  );
}
