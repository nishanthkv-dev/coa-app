import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Database,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Layers,
  Lock,
  Monitor,
  Presentation,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

interface TheoryVisualDiagramsProps {
  subtopicId: string;
}

export const TheoryVisualDiagrams: React.FC<TheoryVisualDiagramsProps> = ({ subtopicId }) => {
  switch (subtopicId) {
    case 'U1-ST1':
      return (
        <div className="space-y-3">
          {/* IPO Cycle Visual Flow */}
          <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/60 p-3.5">
            <div className="mb-2.5 text-[10.5px] font-black uppercase tracking-wider text-[#05166E]">
              IPO Cycle (How Every Computer Works)
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex-1 rounded-2xl bg-sky-100/90 p-2.5 text-center ring-1 ring-sky-200">
                <div className="text-[11px] font-black text-sky-900">INPUT</div>
                <div className="mt-0.5 text-[9.5px] font-semibold text-sky-700">Raw Data</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-2xl bg-[#05166E] p-2.5 text-center text-white shadow-xs">
                <div className="text-[11px] font-black text-amber-300">PROCESS</div>
                <div className="mt-0.5 text-[9.5px] font-semibold text-blue-100">CPU Work</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-2xl bg-emerald-100/90 p-2.5 text-center ring-1 ring-emerald-200">
                <div className="text-[11px] font-black text-emerald-900">OUTPUT</div>
                <div className="mt-0.5 text-[9.5px] font-semibold text-emerald-700">Result</div>
              </div>
            </div>
          </div>

          {/* 5 Generations of Computers — One by One Illustrated Cards */}
          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-700">
                5 Generations (Visual Memory Map)
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9.5px] font-extrabold text-amber-900">
                Exam Favorite
              </span>
            </div>
            <div className="space-y-2">
              {[
                { gen: '1st', tech: 'Vacuum Tubes', ex: 'ENIAC, UNIVAC', tone: 'bg-rose-50 border-rose-200 text-rose-900', badge: 'bg-rose-600' },
                { gen: '2nd', tech: 'Transistors', ex: 'IBM 1401, smaller & faster', tone: 'bg-amber-50 border-amber-200 text-amber-900', badge: 'bg-amber-600' },
                { gen: '3rd', tech: 'Integrated Circuits (IC)', ex: 'IBM 360, silicon chips', tone: 'bg-sky-50 border-sky-200 text-sky-900', badge: 'bg-sky-600' },
                { gen: '4th', tech: 'Microprocessors (VLSI)', ex: 'PCs, Laptops, modern CPUs', tone: 'bg-indigo-50 border-indigo-200 text-indigo-900', badge: 'bg-[#05166E]' },
                { gen: '5th', tech: 'AI & ULSI', ex: 'Robotics, ML & LLMs', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900', badge: 'bg-emerald-600' },
              ].map((g) => (
                <div
                  key={g.gen}
                  className={`flex items-center gap-3 rounded-2xl border p-2.5 ${g.tone}`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-black text-white shadow-xs ${g.badge}`}
                  >
                    {g.gen}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black leading-snug">{g.tech}</div>
                    <div className="text-[10.5px] font-semibold opacity-80">{g.ex}</div>
                  </div>
                  <Cpu className="h-4 w-4 shrink-0 opacity-60" />
                </div>
              ))}
            </div>
          </div>

          {/* Analog / Digital / Hybrid Signal Cards */}
          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2 text-[10.5px] font-black uppercase tracking-wider text-slate-700">
              Signals at a Glance
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12">
                  <path d="M2 12 Q 10 2, 18 12 T 34 12 T 50 12" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                <div className="mt-1 text-[10.5px] font-black text-slate-900">Analog</div>
                <div className="text-[9px] font-semibold text-slate-500">Continuous</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12">
                  <path d="M2 18 H12 V6 H24 V18 H36 V6 H48 V18 H58" fill="none" stroke="#05166E" strokeWidth="2.5" strokeLinecap="square" />
                </svg>
                <div className="mt-1 text-[10.5px] font-black text-slate-900">Digital</div>
                <div className="text-[9px] font-semibold text-slate-500">0s &amp; 1s</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12">
                  <path d="M2 12 Q 9 3, 16 12 T 30 12" fill="none" stroke="#0284c7" strokeWidth="2.2" />
                  <path d="M32 18 V6 H42 V18 H52 V6" fill="none" stroke="#059669" strokeWidth="2.2" />
                </svg>
                <div className="mt-1 text-[10.5px] font-black text-slate-900">Hybrid</div>
                <div className="text-[9px] font-semibold text-slate-500">ICU / Fuel</div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'U1-ST2':
      return (
        <div className="card-bento border-indigo-200 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-[#05166E]">
              Memory Speed Pyramid (Fastest ↑)
            </span>
            <Zap className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <div className="flex flex-col items-center space-y-1.5">
            {[
              { label: 'Registers', sub: 'Inside CPU • Fastest', w: 'w-[56%]', cls: 'bg-[#05166E] text-white' },
              { label: 'Cache (SRAM)', sub: 'Between CPU & RAM', w: 'w-[68%]', cls: 'bg-indigo-700 text-white' },
              { label: 'RAM (DRAM)', sub: 'Volatile • Main Memory', w: 'w-[79%]', cls: 'bg-blue-600 text-white' },
              { label: 'SSD / HDD', sub: 'Non-volatile Storage', w: 'w-[90%]', cls: 'bg-sky-100 text-sky-950 ring-1 ring-sky-200' },
              { label: 'CD / DVD / Blu-ray', sub: 'Optical • Slowest', w: 'w-full', cls: 'bg-slate-100 text-slate-800 ring-1 ring-slate-200' },
            ].map((tier) => (
              <div
                key={tier.label}
                className={`${tier.w} rounded-xl px-3 py-1.5 text-center shadow-2xs ${tier.cls}`}
              >
                <div className="text-[11px] font-black">{tier.label}</div>
                <div className="text-[9.5px] font-semibold opacity-85">{tier.sub}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'U1-ST3':
      return (
        <div className="card-bento border-indigo-200 bg-indigo-50/40 p-3.5">
          <div className="mb-2.5 text-[10.5px] font-black uppercase tracking-wider text-[#05166E]">
            CPU Block Diagram
          </div>
          <div className="rounded-2xl border-2 border-[#05166E] bg-white p-3">
            <div className="text-center text-[10px] font-black uppercase tracking-wider text-[#05166E]">
              CPU (Central Processing Unit)
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-amber-100 p-2 ring-1 ring-amber-200">
                <div className="text-[11px] font-black text-amber-950">ALU</div>
                <div className="text-[9px] font-semibold text-amber-800">Math/Logic</div>
              </div>
              <div className="rounded-xl bg-indigo-100 p-2 ring-1 ring-indigo-200">
                <div className="text-[11px] font-black text-[#05166E]">CU</div>
                <div className="text-[9px] font-semibold text-indigo-800">Control</div>
              </div>
              <div className="rounded-xl bg-emerald-100 p-2 ring-1 ring-emerald-200">
                <div className="text-[11px] font-black text-emerald-950">Registers</div>
                <div className="text-[9px] font-semibold text-emerald-800">Fast Temp</div>
              </div>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[9.5px] font-bold">
            <div className="rounded-lg bg-white px-1.5 py-1 text-slate-700 ring-1 ring-slate-200">Data Bus ↔</div>
            <div className="rounded-lg bg-white px-1.5 py-1 text-slate-700 ring-1 ring-slate-200">Address Bus →</div>
            <div className="rounded-lg bg-white px-1.5 py-1 text-slate-700 ring-1 ring-slate-200">Control Bus ↔</div>
          </div>
        </div>
      );

    case 'U2-ST2':
      return (
        <div className="card-bento border-sky-200 p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-sky-900">
            <Monitor className="h-3.5 w-3.5" /> Windows Boot Sequence
          </div>
          <div className="flex flex-col items-center gap-1">
            {['Power On', 'POST (Hardware Check)', 'BIOS / UEFI Firmware', 'Bootloader → OS Kernel', 'Login & Desktop'].map((step, i, arr) => (
              <React.Fragment key={step}>
                <div className="w-full rounded-xl bg-sky-50 px-3 py-1.5 text-center text-[11.5px] font-extrabold text-sky-950 ring-1 ring-sky-200">
                  {i + 1}. {step}
                </div>
                {i < arr.length - 1 && <ArrowDown className="h-3.5 w-3.5 text-sky-600" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      );

    case 'U2-ST4':
      return (
        <div className="card-bento border-slate-300 bg-slate-900 p-3.5 text-white">
          <div className="mb-2.5 flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-emerald-300">
            <Terminal className="h-3.5 w-3.5" /> Linux Architecture Layers
          </div>
          <div className="space-y-1.5 text-center">
            {[
              { name: 'User & Apps', cls: 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/30' },
              { name: 'Shell (bash / sh interpreter)', cls: 'bg-sky-500/20 text-sky-200 ring-sky-400/30' },
              { name: 'Kernel (core resource manager)', cls: 'bg-amber-500/25 text-amber-200 ring-amber-400/40' },
              { name: 'Hardware (CPU / RAM / Disk)', cls: 'bg-white/10 text-slate-200 ring-white/20' },
            ].map((l) => (
              <div key={l.name} className={`rounded-xl px-3 py-2 text-[11.5px] font-extrabold ring-1 ${l.cls}`}>
                {l.name}
              </div>
            ))}
          </div>
        </div>
      );

    case 'U3-ST4':
      return (
        <div className="card-bento border-blue-200 p-3.5">
          <div className="mb-2 text-[10.5px] font-black uppercase tracking-wider text-[#05166E]">
            Mail Merge Workflow
          </div>
          <div className="flex items-center justify-between gap-1.5 text-center">
            <div className="flex-1 rounded-xl bg-blue-50 p-2 ring-1 ring-blue-200">
              <FileText className="mx-auto h-4 w-4 text-blue-700" />
              <div className="mt-1 text-[10px] font-black text-blue-950">Letter</div>
            </div>
            <span className="text-sm font-black text-slate-400">+</span>
            <div className="flex-1 rounded-xl bg-emerald-50 p-2 ring-1 ring-emerald-200">
              <Database className="mx-auto h-4 w-4 text-emerald-700" />
              <div className="mt-1 text-[10px] font-black text-emerald-950">Data List</div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
            <div className="flex-1 rounded-xl bg-amber-100 p-2 ring-1 ring-amber-300">
              <Sparkles className="mx-auto h-4 w-4 text-amber-700" />
              <div className="mt-1 text-[10px] font-black text-amber-950">Merged!</div>
            </div>
          </div>
        </div>
      );

    case 'U4-ST1':
      return (
        <div className="card-bento border-emerald-200 bg-emerald-50/50 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-emerald-900">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Anatomy of an Excel Formula
          </div>
          <div className="rounded-xl bg-white p-3 text-center font-mono text-base font-black tracking-wide text-[#05166E] shadow-2xs ring-1 ring-emerald-200">
            <span className="text-rose-600">=</span>
            <span className="text-emerald-700">SUM</span>
            <span>(</span>
            <span className="text-indigo-700">A1:A10</span>
            <span>)</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[9.5px] font-bold">
            <div className="rounded-lg bg-rose-50 py-1 text-rose-800">= Starts Formula</div>
            <div className="rounded-lg bg-emerald-100 py-1 text-emerald-900">SUM Function</div>
            <div className="rounded-lg bg-indigo-50 py-1 text-indigo-900">A1:A10 Range</div>
          </div>
        </div>
      );

    case 'U5-ST1':
      return (
        <div className="card-bento border-amber-200 bg-amber-50/40 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-amber-900">
            <Presentation className="h-3.5 w-3.5" /> Slide Master Inheritance
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-xl bg-[#05166E] px-4 py-2 text-[11px] font-black text-amber-300 shadow-xs">
              Slide Master (Logo • Font • Theme)
            </div>
            <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
            <div className="grid w-full grid-cols-3 gap-1.5 text-center text-[10px] font-bold text-slate-700">
              <div className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200">Slide 1</div>
              <div className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200">Slide 2</div>
              <div className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200">Slide N</div>
            </div>
          </div>
        </div>
      );

    case 'U6-ST1':
    case 'U6-ST2':
      return (
        <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-[#05166E]">
            <Layers className="h-3.5 w-3.5" /> NIC e-Office v7 Workflow
          </div>
          <div className="flex items-center justify-between gap-1 text-center">
            {[
              { label: 'Receipt / Dak', cls: 'bg-sky-100 text-sky-900' },
              { label: 'eFile', cls: 'bg-indigo-100 text-[#05166E]' },
              { label: 'Noting', cls: 'bg-emerald-100 text-emerald-900' },
              { label: 'Dispatch', cls: 'bg-amber-100 text-amber-900' },
            ].map((s, idx, arr) => (
              <React.Fragment key={s.label}>
                <div className={`flex-1 rounded-xl px-1 py-2 text-[9.5px] font-black leading-tight ${s.cls}`}>
                  {idx === 3 && <Send className="mx-auto mb-0.5 h-3 w-3" />}
                  {s.label}
                </div>
                {idx < arr.length - 1 && <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      );

    case 'U7-ST1':
      return (
        <div className="card-bento border-emerald-200 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> HTTP vs HTTPS Security
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-rose-50 p-2.5 ring-1 ring-rose-200">
              <HardDrive className="mx-auto h-4 w-4 text-rose-600" />
              <div className="mt-1 text-xs font-black text-rose-900">HTTP (Port 80)</div>
              <div className="text-[9.5px] font-semibold text-rose-700">Open • Not encrypted</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5 ring-1 ring-emerald-200">
              <Lock className="mx-auto h-4 w-4 text-emerald-700" />
              <div className="mt-1 text-xs font-black text-emerald-900">HTTPS (Port 443)</div>
              <div className="text-[9.5px] font-semibold text-emerald-700">SSL/TLS Encrypted</div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
};
