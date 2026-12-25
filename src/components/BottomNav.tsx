import React from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  FileText,
  Home,
  ShoppingBag,
} from 'lucide-react';
import type { AppTab } from '../types/coa';
import { PLAY_STORE_READER_MODE } from '../lib/phonepeService';

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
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
      className="safe-pb z-30 shrink-0 border-t border-slate-200 bg-white"
    >
      <div className="grid grid-cols-6">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onChange(id)}
              className={`tap-press flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 py-2 text-[11px] leading-tight tracking-tight whitespace-nowrap transition-colors ${
                isActive ? 'font-extrabold text-[#05166E]' : 'font-semibold text-slate-600 active:text-slate-900'
              }`}
            >
              <span
                className={`flex h-7 w-9 items-center justify-center rounded-full transition-all min-[360px]:w-10 ${
                  isActive ? 'bg-[#05166E]/10 text-[#05166E]' : 'text-slate-500'
                }`}
              >
                <Icon className={`h-[17px] w-[17px] ${isActive ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
              </span>
              <span className="max-w-full truncate px-0.5">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
