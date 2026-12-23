import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  Cpu,
  Database,
  FileSpreadsheet,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Mail,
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

const PillRow: React.FC<{ title: string; items: { label: string; sub: string; cls: string }[] }> = ({
  title,
  items,
}) => (
  <div className="card-bento border-indigo-200/80 p-3.5">
    <div className="mb-2.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
      {title}
    </div>
    <div className="grid grid-cols-2 gap-2">
      {items.map((it) => (
        <div key={it.label} className={`rounded-xl p-2.5 ring-1 ${it.cls}`}>
          <div className="text-[11.5px] font-black leading-snug">{it.label}</div>
          <div className="mt-0.5 text-[11px] font-medium leading-snug opacity-85">{it.sub}</div>
        </div>
      ))}
    </div>
  </div>
);

const FlowStrip: React.FC<{ title: string; steps: { label: string; cls: string }[] }> = ({
  title,
  steps,
}) => (
  <div className="card-bento border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/50 p-3.5">
    <div className="mb-2.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
      {title}
    </div>
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {steps.map((s, idx) => (
        <React.Fragment key={s.label}>
          <span className={`rounded-xl px-2.5 py-2 text-center text-[11px] font-black leading-tight ${s.cls}`}>
            {s.label}
          </span>
          {idx < steps.length - 1 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#05166E]/60" />}
        </React.Fragment>
      ))}
    </div>
  </div>
);

export const TheoryVisualDiagrams: React.FC<TheoryVisualDiagramsProps> = ({ subtopicId }) => {
  switch (subtopicId) {
    /* ==================== UNIT 1 (4/4) ==================== */
    case 'U1-ST1':
      return (
        <div className="space-y-3">
          <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/60 p-3.5">
            <div className="mb-2.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
              IPO Cycle (How Every Computer Works)
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex-1 rounded-2xl bg-sky-100/90 p-2.5 text-center ring-1 ring-sky-200">
                <div className="text-[11px] font-black text-sky-900">INPUT</div>
                <div className="mt-0.5 text-[11px] font-semibold text-sky-700">Raw Data</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-2xl bg-[#05166E] p-2.5 text-center text-white shadow-xs">
                <div className="text-[11px] font-black text-amber-300">PROCESS</div>
                <div className="mt-0.5 text-[11px] font-semibold text-blue-100">CPU Work</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-2xl bg-emerald-100/90 p-2.5 text-center ring-1 ring-emerald-200">
                <div className="text-[11px] font-black text-emerald-900">OUTPUT</div>
                <div className="mt-0.5 text-[11px] font-semibold text-emerald-700">Result</div>
              </div>
            </div>
          </div>

          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                5 Generations (Visual Memory Map)
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-900">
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
                <div key={g.gen} className={`flex items-center gap-3 rounded-2xl border p-2.5 ${g.tone}`}>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-black text-white shadow-xs ${g.badge}`}>
                    {g.gen}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black leading-snug">{g.tech}</div>
                    <div className="text-[11px] font-semibold opacity-80">{g.ex}</div>
                  </div>
                  <Cpu className="h-4 w-4 shrink-0 opacity-60" />
                </div>
              ))}
            </div>
          </div>

          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-slate-700">
              Signals at a Glance
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12 max-w-full">
                  <path d="M2 12 Q 10 2, 18 12 T 34 12 T 50 12" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                <div className="mt-1 text-[11px] font-black text-slate-900">Analog</div>
                <div className="text-[11px] font-semibold text-slate-500">Wave</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12 max-w-full">
                  <path d="M2 18 H12 V6 H24 V18 H36 V6 H48 V18 H58" fill="none" stroke="#05166E" strokeWidth="2.5" strokeLinecap="square" />
                </svg>
                <div className="mt-1 text-[11px] font-black text-slate-900">Digital</div>
                <div className="text-[11px] font-semibold text-slate-500">0s &amp; 1s</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12 max-w-full">
                  <path d="M2 12 Q 9 3, 16 12 T 30 12" fill="none" stroke="#0284c7" strokeWidth="2.2" />
                  <path d="M32 18 V6 H42 V18 H52 V6" fill="none" stroke="#059669" strokeWidth="2.2" />
                </svg>
                <div className="mt-1 text-[11px] font-black text-slate-900">Hybrid</div>
                <div className="text-[11px] font-semibold text-slate-500">Both</div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'U1-ST2':
      return (
        <div className="space-y-3">
          <div className="card-bento border-indigo-200 p-3.5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#05166E]">
                Memory Speed Pyramid (Fastest ↑)
              </span>
              <Zap className="h-3.5 w-3.5 text-amber-500" />
            </div>
            <div className="flex flex-col items-center space-y-1.5">
              {[
                { label: 'Registers', sub: 'Inside CPU • Fastest', w: 'w-[60%]', cls: 'bg-[#05166E] text-white' },
                { label: 'Cache (SRAM)', sub: 'CPU ↔ RAM buffer', w: 'w-[72%]', cls: 'bg-indigo-700 text-white' },
                { label: 'RAM (DRAM)', sub: 'Volatile • Main', w: 'w-[82%]', cls: 'bg-blue-600 text-white' },
                { label: 'SSD / HDD', sub: 'Non-volatile Disk', w: 'w-[92%]', cls: 'bg-sky-100 text-sky-950 ring-1 ring-sky-200' },
                { label: 'CD / DVD / Blu-ray', sub: 'Optical • Slowest', w: 'w-full', cls: 'bg-slate-100 text-slate-800 ring-1 ring-slate-200' },
              ].map((tier) => (
                <div key={tier.label} className={`${tier.w} rounded-xl px-2 py-1.5 text-center shadow-2xs ${tier.cls}`}>
                  <div className="text-[11px] font-black">{tier.label}</div>
                  <div className="text-[11px] font-medium opacity-85">{tier.sub}</div>
                </div>
              ))}
            </div>
          </div>
          <FlowStrip
            title="Storage Units Ladder (×1024 each)"
            steps={[
              { label: 'Bit', cls: 'bg-slate-100 text-slate-800' },
              { label: 'Byte (8b)', cls: 'bg-indigo-100 text-[#05166E]' },
              { label: 'KB', cls: 'bg-sky-100 text-sky-900' },
              { label: 'MB', cls: 'bg-blue-100 text-blue-900' },
              { label: 'GB', cls: 'bg-emerald-100 text-emerald-900' },
              { label: 'TB', cls: 'bg-amber-100 text-amber-900' },
            ]}
          />
        </div>
      );

    case 'U1-ST3':
      return (
        <div className="card-bento border-indigo-200 bg-indigo-50/40 p-3.5">
          <div className="mb-2.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
            CPU Block Diagram
          </div>
          <div className="rounded-2xl border-2 border-[#05166E] bg-white p-3">
            <div className="text-center text-[11px] font-black uppercase tracking-wider text-[#05166E]">
              CPU (Central Processing Unit)
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-amber-100 p-2 ring-1 ring-amber-200">
                <div className="text-[11.5px] font-black text-amber-950">ALU</div>
                <div className="text-[11px] font-semibold text-amber-800">Math</div>
              </div>
              <div className="rounded-xl bg-indigo-100 p-2 ring-1 ring-indigo-200">
                <div className="text-[11.5px] font-black text-[#05166E]">CU</div>
                <div className="text-[11px] font-semibold text-indigo-800">Control</div>
              </div>
              <div className="rounded-xl bg-emerald-100 p-2 ring-1 ring-emerald-200">
                <div className="text-[11.5px] font-black text-emerald-950">Reg</div>
                <div className="text-[11px] font-semibold text-emerald-800">Temp</div>
              </div>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
            <div className="rounded-lg bg-white px-1 py-1.5 text-slate-700 ring-1 ring-slate-200">Data ↔</div>
            <div className="rounded-lg bg-white px-1 py-1.5 text-slate-700 ring-1 ring-slate-200">Addr →</div>
            <div className="rounded-lg bg-white px-1 py-1.5 text-slate-700 ring-1 ring-slate-200">Ctrl ↔</div>
          </div>
        </div>
      );

    case 'U1-ST4':
      return (
        <PillRow
          title="Key Computer Ports & I/O Devices"
          items={[
            { label: 'USB (A / C)', sub: 'Plug & Play data/power', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'HDMI', sub: 'Digital Audio + Video', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'VGA (15-pin)', sub: 'Analog Video only', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'RJ-45', sub: 'Wired Ethernet LAN', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
          ]}
        />
      );

    /* ==================== UNIT 2 (5/5) ==================== */
    case 'U2-ST1':
      return (
        <PillRow
          title="OS Types at a Glance"
          items={[
            { label: 'Windows', sub: 'Proprietary Desktop OS', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Linux / Ubuntu', sub: 'Open-Source & Free', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Android / iOS', sub: 'Mobile Touch OS', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'ChromeOS', sub: 'Cloud-based Web OS', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
          ]}
        />
      );

    case 'U2-ST2':
      return (
        <div className="card-bento border-sky-200 p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-sky-900">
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

    case 'U2-ST3':
      return (
        <PillRow
          title="Built-in Windows Accessories"
          items={[
            { label: 'Notepad (.txt)', sub: 'Plain unformatted text', cls: 'bg-slate-50 text-slate-900 ring-slate-200' },
            { label: 'WordPad (.rtf)', sub: 'Formatted rich text', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Win + V', sub: 'Clipboard History', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'Win + Shift + S', sub: 'Snipping Screenshot', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
          ]}
        />
      );

    case 'U2-ST4':
      return (
        <div className="space-y-3">
          <div className="card-bento border-slate-300 bg-slate-900 p-3.5 text-white">
            <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-300">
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
          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-700">
              <Folder className="h-3.5 w-3.5 text-[#05166E]" /> Key Linux Directories
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] font-bold">
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">/home — User files</div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">/etc — Configs</div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">/bin — Commands</div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">/var — Logs</div>
            </div>
          </div>
        </div>
      );

    case 'U2-ST5':
      return (
        <FlowStrip
          title="Core Linux Workflow Trio"
          steps={[
            { label: 'pwd (Where?)', cls: 'bg-indigo-100 text-[#05166E]' },
            { label: 'ls -la (List)', cls: 'bg-sky-100 text-sky-900' },
            { label: 'cd (Move)', cls: 'bg-emerald-100 text-emerald-900' },
            { label: 'chmod (Rights)', cls: 'bg-amber-100 text-amber-900' },
          ]}
        />
      );

    /* ==================== UNIT 3 (5/5) ==================== */
    case 'U3-ST1':
      return (
        <PillRow
          title="Document Essentials (Word & Writer)"
          items={[
            { label: '.docx / .odt', sub: 'Default Word / Writer', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'F12', sub: 'Save As directly', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'Ctrl + F / H', sub: 'Find / Replace', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Ctrl + Z / Y', sub: 'Undo / Redo', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
          ]}
        />
      );

    case 'U3-ST2':
      return (
        <PillRow
          title="Paragraph Alignment Shortcuts"
          items={[
            { label: 'Ctrl + L', sub: 'Left Align', cls: 'bg-slate-50 text-slate-900 ring-slate-200' },
            { label: 'Ctrl + E', sub: 'Center Align (NOT C!)', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'Ctrl + R', sub: 'Right Align', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Ctrl + J', sub: 'Justify Both Edges', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
          ]}
        />
      );

    case 'U3-ST3':
      return (
        <PillRow
          title="Page Layout & References"
          items={[
            { label: 'A4 Paper', sub: '210 × 297 mm default', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Portrait / Land.', sub: 'Vertical / Horizontal', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Footnote', sub: 'Bottom of current page', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Endnote', sub: 'End of whole document', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
          ]}
        />
      );

    case 'U3-ST4':
      return (
        <div className="card-bento border-blue-200 p-3.5">
          <div className="mb-2 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
            Mail Merge 3-Step Workflow
          </div>
          <div className="flex items-center justify-between gap-1.5 text-center">
            <div className="flex-1 rounded-xl bg-blue-50 p-2 ring-1 ring-blue-200">
              <FileText className="mx-auto h-4 w-4 text-blue-700" />
              <div className="mt-1 text-[11px] font-black text-blue-950">Letter</div>
            </div>
            <span className="text-sm font-black text-slate-400">+</span>
            <div className="flex-1 rounded-xl bg-emerald-50 p-2 ring-1 ring-emerald-200">
              <Database className="mx-auto h-4 w-4 text-emerald-700" />
              <div className="mt-1 text-[11px] font-black text-emerald-950">Data List</div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
            <div className="flex-1 rounded-xl bg-amber-100 p-2 ring-1 ring-amber-300">
              <Sparkles className="mx-auto h-4 w-4 text-amber-700" />
              <div className="mt-1 text-[11px] font-black text-amber-950">Merged</div>
            </div>
          </div>
        </div>
      );

    case 'U3-ST5':
      return (
        <FlowStrip
          title="Document Review & Proofing Cycle"
          steps={[
            { label: 'Track Changes', cls: 'bg-sky-100 text-sky-900' },
            { label: 'Comments', cls: 'bg-amber-100 text-amber-900' },
            { label: 'Accept / Reject', cls: 'bg-emerald-100 text-emerald-900' },
            { label: 'Digital Sign', cls: 'bg-indigo-100 text-[#05166E]' },
          ]}
        />
      );

    /* ==================== UNIT 4 (5/5) ==================== */
    case 'U4-ST1':
      return (
        <div className="card-bento border-emerald-200 bg-emerald-50/50 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-900">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Worksheet Grid &amp; Formula Anatomy
          </div>
          <div className="rounded-xl bg-white p-3 text-center font-mono text-base font-black tracking-wide text-[#05166E] shadow-2xs ring-1 ring-emerald-200">
            <span className="text-rose-600">=</span>
            <span className="text-emerald-700">SUM</span>
            <span>(</span>
            <span className="text-indigo-700">A1:A10</span>
            <span>)</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
            <div className="rounded-lg bg-rose-50 py-1 text-rose-800">= Start</div>
            <div className="rounded-lg bg-emerald-100 py-1 text-emerald-900">Function</div>
            <div className="rounded-lg bg-indigo-50 py-1 text-indigo-900">Range</div>
          </div>
        </div>
      );

    case 'U4-ST2':
      return (
        <PillRow
          title="Excel Cell References"
          items={[
            { label: 'A1 (Relative)', sub: 'Changes when copied', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: '$A$1 (Absolute)', sub: 'Locked both row & col', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: '$A1 / A$1', sub: 'Mixed reference lock', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'F4 Key', sub: 'Cycles $ lock modes', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
          ]}
        />
      );

    case 'U4-ST3':
      return (
        <PillRow
          title="Most Asked Excel Functions"
          items={[
            { label: '=SUM()', sub: 'Adds numeric cells', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: '=AVERAGE()', sub: 'Calculates mean value', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: '=COUNT()', sub: 'Counts numbers only', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: '=IF(cond,T,F)', sub: 'Logical test decision', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
          ]}
        />
      );

    case 'U4-ST4':
      return (
        <PillRow
          title="Chart Types Visual Guide"
          items={[
            { label: 'Bar / Column', sub: 'Compare categories', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Line Chart', sub: 'Trends over time', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Pie Chart', sub: 'Parts of a whole (%)', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'XY Scatter', sub: 'Correlation pairs', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
          ]}
        />
      );

    case 'U4-ST5':
      return (
        <FlowStrip
          title="Data Analysis Pipeline (Excel & Calc)"
          steps={[
            { label: 'Sort / Filter', cls: 'bg-sky-100 text-sky-900' },
            { label: 'Validation', cls: 'bg-amber-100 text-amber-900' },
            { label: 'Pivot Table', cls: 'bg-emerald-100 text-emerald-900' },
            { label: 'Protect Sheet', cls: 'bg-indigo-100 text-[#05166E]' },
          ]}
        />
      );

    /* ==================== UNIT 5 (4/4) ==================== */
    case 'U5-ST1':
      return (
        <div className="card-bento border-amber-200 bg-amber-50/40 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-900">
            <Presentation className="h-3.5 w-3.5" /> Slide Master Inheritance
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-xl bg-[#05166E] px-4 py-2 text-[11px] font-black text-amber-300 shadow-xs">
              Slide Master (Logo • Font • Theme)
            </div>
            <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
            <div className="grid w-full grid-cols-3 gap-1.5 text-center text-[11px] font-bold text-slate-700">
              <div className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200">Slide 1</div>
              <div className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200">Slide 2</div>
              <div className="rounded-lg bg-white py-1.5 ring-1 ring-slate-200">Slide N</div>
            </div>
          </div>
        </div>
      );

    case 'U5-ST2':
      return (
        <PillRow
          title="Modern PowerPoint Tools (June 2025)"
          items={[
            { label: 'Ink to Shape', sub: 'Hand-draw → neat shape', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Lasso Select', sub: 'Select ink strokes', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'SmartArt', sub: 'Process & org diagrams', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Trim Video', sub: 'Cut media start/end', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
          ]}
        />
      );

    case 'U5-ST3':
      return (
        <PillRow
          title="Transitions vs Animations"
          items={[
            { label: 'Transition', sub: 'Effect BETWEEN slides', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Animation', sub: 'Effect ON slide objects', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'F5 Key', sub: 'Start from Slide 1', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Shift + F5', sub: 'Start from Current Slide', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
          ]}
        />
      );

    case 'U5-ST4':
      return (
        <PillRow
          title="Presentation Delivery & Impress"
          items={[
            { label: '.pptx / .odp', sub: 'PowerPoint / Impress', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Slide Sorter', sub: 'Reorder slides easily', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Handouts', sub: 'Print multiple per page', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Package CD', sub: 'Bundle fonts & media', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
          ]}
        />
      );

    /* ==================== UNIT 6 (4/4) ==================== */
    case 'U6-ST1':
      return (
        <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
            <Layers className="h-3.5 w-3.5" /> NIC e-Office v7 Governance Overview
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-white p-2.5 ring-1 ring-indigo-200">
              <div className="text-[11.5px] font-black text-[#05166E]">Inbox &amp; Dashboard</div>
              <div className="text-[11px] font-medium text-slate-600">Live counters &amp; alerts</div>
            </div>
            <div className="rounded-xl bg-white p-2.5 ring-1 ring-emerald-200">
              <div className="text-[11.5px] font-black text-emerald-900">RBAC Access</div>
              <div className="text-[11px] font-medium text-slate-600">Role-based permissions</div>
            </div>
          </div>
        </div>
      );

    case 'U6-ST2':
      return (
        <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
            <Layers className="h-3.5 w-3.5" /> eFile Lifecycle (Paperless)
          </div>
          <div className="flex items-center justify-between gap-1 text-center">
            {[
              { label: 'Dak', cls: 'bg-sky-100 text-sky-900' },
              { label: 'eFile', cls: 'bg-indigo-100 text-[#05166E]' },
              { label: 'Noting', cls: 'bg-emerald-100 text-emerald-900' },
              { label: 'Dispatch', cls: 'bg-amber-100 text-amber-900' },
            ].map((s, idx, arr) => (
              <React.Fragment key={s.label}>
                <div className={`flex-1 rounded-xl px-1 py-2 text-[11px] font-black leading-tight ${s.cls}`}>
                  {idx === 3 && <Send className="mx-auto mb-0.5 h-3 w-3" />}
                  {s.label}
                </div>
                {idx < arr.length - 1 && <ArrowRight className="h-3 w-3 shrink-0 text-slate-400" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      );

    case 'U6-ST3':
      return (
        <FlowStrip
          title="Draft, e-Sign & Dispatch Flow"
          steps={[
            { label: 'Draft (DFA)', cls: 'bg-sky-100 text-sky-900' },
            { label: 'Approver', cls: 'bg-indigo-100 text-[#05166E]' },
            { label: 'DSC / eSign', cls: 'bg-emerald-100 text-emerald-900' },
            { label: 'Dispatch', cls: 'bg-amber-100 text-amber-900' },
          ]}
        />
      );

    case 'U6-ST4':
      return (
        <PillRow
          title="e-Office File Lifecycle Actions"
          items={[
            { label: 'Link File', sub: 'Attach related eFiles', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Park File', sub: 'Hold temporarily', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'Close / Reopen', sub: 'Archive or resume', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Volume', sub: 'Continue bulky file', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
          ]}
        />
      );

    /* ==================== UNIT 7 (4/4) ==================== */
    case 'U7-ST1':
      return (
        <div className="space-y-3">
          <FlowStrip
            title="Network Scale Ladder"
            steps={[
              { label: 'PAN', cls: 'bg-slate-100 text-slate-900' },
              { label: 'LAN', cls: 'bg-sky-100 text-sky-900' },
              { label: 'MAN', cls: 'bg-amber-100 text-amber-900' },
              { label: 'WAN', cls: 'bg-emerald-100 text-emerald-900' },
            ]}
          />
          <div className="card-bento border-emerald-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-900">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> HTTP vs HTTPS Security
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-rose-50 p-2.5 ring-1 ring-rose-200">
                <HardDrive className="mx-auto h-4 w-4 text-rose-600" />
                <div className="mt-1 text-[11.5px] font-black text-rose-900">HTTP (80)</div>
                <div className="text-[11px] font-semibold text-rose-700">Not encrypted</div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5 ring-1 ring-emerald-200">
                <Lock className="mx-auto h-4 w-4 text-emerald-700" />
                <div className="mt-1 text-[11.5px] font-black text-emerald-900">HTTPS (443)</div>
                <div className="text-[11px] font-semibold text-emerald-700">SSL/TLS Lock</div>
              </div>
            </div>
          </div>
        </div>
      );

    case 'U7-ST2':
      return (
        <div className="card-bento border-indigo-200 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#05166E]">
            <Mail className="h-3.5 w-3.5" /> Email Anatomy &amp; Protocols
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-900 ring-1 ring-sky-200">CC — Visible copy</div>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-900 ring-1 ring-amber-200">BCC — Hidden copy</div>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-900 ring-1 ring-emerald-200">SMTP — Send mail</div>
            <div className="rounded-xl bg-indigo-50 p-2.5 text-[#05166E] ring-indigo-200">IMAP/POP3 — Receive</div>
          </div>
        </div>
      );

    case 'U7-ST3':
      return (
        <PillRow
          title="Google Docs & Office Gadgets"
          items={[
            { label: 'Google Docs', sub: 'Cloud auto-save & share', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Flatbed Scanner', sub: 'Paper → PDF / Image', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'OCR Tool', sub: 'Scan → editable text', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'QR / Webcam', sub: 'Meetings & quick scan', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
          ]}
        />
      );

    case 'U7-ST4':
      return (
        <div className="card-bento border-emerald-200 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-900">
            <Globe className="h-3.5 w-3.5 text-emerald-600" /> Web Crawlers &amp; Basic HTML
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-[#05166E] ring-1 ring-indigo-200">Crawler — Indexes web</div>
            <div className="rounded-xl bg-amber-50 p-2.5 text-amber-900 ring-1 ring-amber-200">&lt;a href&gt; — Hyperlink</div>
            <div className="rounded-xl bg-sky-50 p-2.5 text-sky-900 ring-1 ring-sky-200">&lt;h1&gt; — Main heading</div>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-900 ring-1 ring-emerald-200">Strong Pass + 2FA</div>
          </div>
        </div>
      );

    default:
      return null;
  }
};
