import React from 'react';
import { Home, BookOpenCheck, ShoppingBag, BarChart3, UserCircle2 } from 'lucide-react';
import type { AppTab } from '../types/coa';

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'quizzes', label: 'Quizzes', Icon: BookOpenCheck },
  { id: 'courses', label: 'Courses', Icon: ShoppingBag },
  { id: 'performance', label: 'Stats', Icon: BarChart3 },
  { id: 'profile', label: 'Profile', Icon: UserCircle2 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ active, onChange }) => {
  return (
    <nav
      aria-label="Primary"
      className="safe-pb z-30 shrink-0 border-t border-slate-200 bg-white"
    >
      <div className="grid grid-cols-5">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${
                isActive ? 'text-blue-800' : 'text-slate-500 active:text-slate-800'
              }`}
            >
              <span
                className={`flex h-8 w-11 items-center justify-center rounded-2xl transition-all ${
                  isActive ? 'bg-indigo-100 text-[#05166E] shadow-xs' : 'text-slate-500'
                }`}
              >
                <Icon className={`h-[19px] w-[19px] ${isActive ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
