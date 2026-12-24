import React from 'react';
import {Link, useLocation} from 'react-router-dom';
import {CalendarCheck2, Compass, Lock, MessageSquareText} from 'lucide-react';
import {useAserStore} from '../store/useAserStore';

export const TopBar: React.FC = () => {
  const location = useLocation();
  const isSealedExam = useAserStore((s) => s.screenContext.isSealedExam);
  const setAskTutorOpen = useAserStore((s) => s.setAskTutorOpen);
  const setMyPlanOpen = useAserStore((s) => s.setMyPlanOpen);

  const navItems = [
    {to: '/', label: 'Cockpit'},
    {to: '/library', label: 'Library'},
    {to: '/mock', label: 'Mock'},
    {to: '/mirror', label: 'Mirrors'},
  ];

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  return (
    <header className="sticky top-0 z-40 h-14 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
      <div className="max-w-5xl mx-auto h-full px-3 sm:px-4 flex items-center justify-between gap-2">
        {/* Brand + Desktop Nav */}
        <div className="flex items-center gap-4 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-2 text-slate-100 font-extrabold text-sm tracking-tight shrink-0"
          >
            <Compass className="w-5 h-5 text-sky-400 shrink-0" />
            <span className="truncate">Aser · Social</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {navItems.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isActive(n.to)
                    ? 'bg-slate-800 text-sky-300'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                }`}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* TWO PERMANENTLY PINNED COMPACT ENGLISH-LABELED AI ASSISTANT BUTTONS */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setAskTutorOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/40 text-xs font-bold min-h-[38px] transition-colors"
            aria-label="Open Ask Tutor assistant"
          >
            {isSealedExam ? (
              <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            ) : (
              <MessageSquareText className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>Ask Tutor</span>
          </button>

          <button
            type="button"
            onClick={() => setMyPlanOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-bold min-h-[38px] transition-colors"
            aria-label="Open My Plan study planner"
          >
            <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
            <span>My Plan</span>
          </button>
        </div>
      </div>
    </header>
  );
};
