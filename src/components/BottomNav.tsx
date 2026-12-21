import React from 'react';
import { Home, BookOpenCheck, FileText, BookMarked, UserCircle2 } from 'lucide-react';
import type { AppTab } from '../types/coa';

interface BottomNavProps {
  active: AppTab;
  onChange: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'quizzes', label: 'Quizzes', Icon: BookOpenCheck },
  { id: 'practical', label: 'Practical', Icon: FileText },
  { id: 'theory', label: 'Theory', Icon: BookMarked },
  { id: 'profile', label: 'Profile', Icon: UserCircle2 },
];

export const BottomNav: React.FC<BottomNavProps> = ({ active, onChange }) => {
  return (
    <nav
      aria-label="Primary"
      className="safe-pb sticky bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md"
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
                className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-blue-100 text-blue-800' : ''
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
