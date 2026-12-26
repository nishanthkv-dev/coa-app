import React from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  FileText,
  Home,
  ShoppingBag,
  type LucideIcon,
} from 'lucide-react';
import type { AppTab } from '../types/coa';
import { PLAY_STORE_READER_MODE } from '../lib/phonepeService';

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

const TABS: {
  id: AppTab;
  label: string;
  Icon: LucideIcon;
}[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'quizzes', label: 'Quizzes', Icon: BookOpenCheck },
  { id: 'practical', label: 'Practical', Icon: FileText },
  { id: 'theory', label: 'Theory', Icon: BookMarked },
  PLAY_STORE_READER_MODE
    ? { id: 'courses', label: 'Library', Icon: BookOpen }
    : { id: 'courses', label: 'Courses', Icon: ShoppingBag },
  { id: 'performance', label: 'Stats', Icon: BarChart3 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ active, onChange }) => {
  return (
    <nav
      aria-label="Primary"
      className="safe-pb z-30 shrink-0 border-t border-slate-200/90 bg-white/98 shadow-[0_-4px_18px_rgba(5,22,110,0.06)] backdrop-blur-md"
    >
      <div className="grid grid-cols-6 px-0.5 pt-1">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(id)}
              className={`tap-press relative flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] leading-tight tracking-tight whitespace-nowrap transition-colors ${
                isActive
                  ? 'font-extrabold text-[#05166E]'
                  : 'font-semibold text-slate-600 active:text-slate-900'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-6 rounded-full bg-[#05166E]"
                />
              )}
              <span
                className={`flex h-7 w-9 items-center justify-center rounded-xl transition-all min-[360px]:w-10 ${
                  isActive
                    ? 'bg-[#05166E]/12 text-[#05166E] ring-1 ring-inset ring-[#05166E]/15'
                    : 'text-slate-500'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.75} />
              </span>
              <span className="max-w-full truncate px-0.5">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
