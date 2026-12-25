import React from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Cpu,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Folder,
  Globe,
  HardDrive,
  Layers,
  Lock,
  Mail,
  Maximize2,
  Monitor,
  PenTool,
  Presentation,
  ScanLine,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';

interface TheoryVisualDiagramsProps {
  subtopicId: string;
  caption?: string;
  onZoom?: () => void;
  zoomed?: boolean;
}

const PillRow: React.FC<{
  title: string;
  items: { label: string; sub: string; cls: string }[];
}> = ({ title, items }) => (
  <div className="card-bento border-indigo-200/80 p-3.5">
    <div className="mb-2.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
      {title}
    </div>
    <div className="grid grid-cols-2 gap-2">
      {items.map((it) => (
        <div key={it.label} className={`rounded-xl p-2.5 ring-1 ${it.cls}`}>
          <div className="text-xs font-black leading-snug">{it.label}</div>
          <div className="mt-0.5 text-[11.5px] font-medium leading-snug opacity-90">{it.sub}</div>
        </div>
      ))}
    </div>
  </div>
);

const FlowStrip: React.FC<{
  title: string;
  steps: { label: string; cls: string }[];
}> = ({ title, steps }) => (
  <div className="card-bento border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/50 p-3.5">
    <div className="mb-2.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
      {title}
    </div>
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {steps.map((s, idx) => (
        <React.Fragment key={s.label}>
          <span
            className={`rounded-xl px-2.5 py-2 text-center text-xs font-black leading-tight ${s.cls}`}
          >
            {s.label}
          </span>
          {idx < steps.length - 1 && (
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#05166E]/60" />
          )}
        </React.Fragment>
      ))}
    </div>
  </div>
);

const DIAGRAM_ARIA_LABELS: Record<string, string> = {
  'U1-ST1': 'IPO cycle, 5 computer generations, and analog, digital, hybrid signal waveforms',
  'U1-ST2': 'Memory speed pyramid from Registers to Optical discs and 1024-step storage ladder',
  'U1-ST3': 'CPU block diagram with ALU, CU, Registers, and Data, Address, Control buses',
  'U1-ST4': 'Key computer ports: USB, HDMI, VGA, and RJ-45 Ethernet',
  'U2-ST1': 'Operating system categories: Windows, Linux, Android/iOS, and ChromeOS',
  'U2-ST2': '5-step Windows boot sequence from Power On to Desktop',
  'U2-ST3': 'Built-in Windows accessories and shortcuts',
  'U2-ST4': 'Linux architecture layers and key system directories',
  'U2-ST5': 'Core Linux navigation and permission command workflow',
  'U3-ST1': 'Word processing document essentials and shortcuts',
  'U3-ST2': 'Paragraph alignment shortcuts: Left, Center, Right, Justify',
  'U3-ST3': 'Page layout defaults and Footnote vs Endnote placement',
  'U3-ST4': 'Mail Merge 3-step workflow combining letter, data list, and merged output',
  'U3-ST5': 'MS Word versus OpenOffice and LibreOffice Writer equivalents',
  'U4-ST1': 'Spreadsheet formula anatomy and cell reference types',
  'U4-ST2': 'Common Excel functions and formula error codes guide',
  'U4-ST3': 'Spreadsheet formatting, Freeze Panes, Conditional Formatting, and sheet protection',
  'U4-ST4': 'Chart types visual guide and data analysis pipeline',
  'U4-ST5': 'MS Excel versus OpenOffice and LibreOffice Calc equivalents',
  'U5-ST1': 'Slide Master inheritance to slides',
  'U5-ST2': 'Modern PowerPoint June 2025 tools: Ink to Shape, Lasso Select, SmartArt, Trim Video',
  'U5-ST3': 'Transitions versus Animations and slideshow shortcuts',
  'U5-ST4': 'Presentation delivery options and OpenOffice Impress equivalents',
  'U6-ST1': 'NIC e-Office v7.0 Dashboard, Inbox, and RBAC overview',
  'U6-ST2': 'Incoming Tapal, scan and diarise Receipt, and Put in a File eFile creation flow',
  'U6-ST3': 'NIC e-Office Green Note, Yellow Note, Quick Noting, and Draft for Approval (DFA)',
  'U6-ST4': 'Approval, Digital Signature/e-Sign, Dispatch, and 5 file lifecycle actions',
  'U7-ST1': 'Network scale ladder PAN, LAN, MAN, WAN and key network devices',
  'U7-ST2': 'URL anatomy, HTTP vs HTTPS encryption, DNS, and basic HTML tags',
  'U7-ST3': 'Search engine crawlers, Email CC/BCC, and SMTP/IMAP/POP3 protocols',
  'U7-ST4': 'Google Workspace cloud suite, office gadgets, and scanning DPI/OCR settings',
};

const DiagramBody: React.FC<{ subtopicId: string }> = ({ subtopicId }) => {
  switch (subtopicId) {
    /* ==================== UNIT 1 (4/4) ==================== */
    case 'U1-ST1':
      return (
        <div className="space-y-3">
          <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-blue-50/60 p-3.5">
            <div className="mb-2.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
              IPO Cycle (How Every Computer Works)
            </div>
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex-1 rounded-2xl bg-sky-100/90 p-2.5 text-center ring-1 ring-sky-200">
                <div className="text-xs font-black text-sky-900">INPUT</div>
                <div className="mt-0.5 text-[11.5px] font-semibold text-sky-800">Raw Data</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-2xl bg-[#05166E] p-2.5 text-center text-white shadow-xs">
                <div className="text-xs font-black text-amber-300">PROCESS</div>
                <div className="mt-0.5 text-[11.5px] font-semibold text-blue-100">CPU Work</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-2xl bg-emerald-100/90 p-2.5 text-center ring-1 ring-emerald-200">
                <div className="text-xs font-black text-emerald-900">OUTPUT</div>
                <div className="mt-0.5 text-[11.5px] font-semibold text-emerald-800">Result</div>
              </div>
            </div>
          </div>

          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700">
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
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white shadow-xs ${g.badge}`}>
                    {g.gen}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-black leading-snug">{g.tech}</div>
                    <div className="text-xs font-semibold opacity-85">{g.ex}</div>
                  </div>
                  <Cpu className="h-4 w-4 shrink-0 opacity-60" />
                </div>
              ))}
            </div>
          </div>

          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2 text-xs font-black uppercase tracking-wider text-slate-700">
              Signals at a Glance
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12 max-w-full" aria-hidden="true">
                  <path d="M2 12 Q 10 2, 18 12 T 34 12 T 50 12" fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
                <div className="mt-1 text-xs font-black text-slate-900">Analog</div>
                <div className="text-[11px] font-semibold text-slate-600">Wave</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12 max-w-full" aria-hidden="true">
                  <path d="M2 18 H12 V6 H24 V18 H36 V6 H48 V18 H58" fill="none" stroke="#05166E" strokeWidth="2.5" strokeLinecap="square" />
                </svg>
                <div className="mt-1 text-xs font-black text-slate-900">Digital</div>
                <div className="text-[11px] font-semibold text-slate-600">0s &amp; 1s</div>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <svg viewBox="0 0 60 24" className="mx-auto h-6 w-12 max-w-full" aria-hidden="true">
                  <path d="M2 12 Q 9 3, 16 12 T 30 12" fill="none" stroke="#0284c7" strokeWidth="2.2" />
                  <path d="M32 18 V6 H42 V18 H52 V6" fill="none" stroke="#059669" strokeWidth="2.2" />
                </svg>
                <div className="mt-1 text-xs font-black text-slate-900">Hybrid</div>
                <div className="text-[11px] font-semibold text-slate-600">Both</div>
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
              <span className="text-xs font-black uppercase tracking-wider text-[#05166E]">
                Memory Speed Pyramid (Fastest ↑)
              </span>
              <Zap className="h-4 w-4 text-amber-500" />
            </div>
            <div className="flex flex-col items-center space-y-1.5">
              {[
                { label: 'Registers', sub: 'Inside CPU • Fastest', w: 'w-[62%]', cls: 'bg-[#05166E] text-white' },
                { label: 'Cache (SRAM)', sub: 'CPU ↔ RAM buffer', w: 'w-[74%]', cls: 'bg-indigo-700 text-white' },
                { label: 'RAM (DRAM)', sub: 'Volatile • Main', w: 'w-[84%]', cls: 'bg-blue-600 text-white' },
                { label: 'SSD / HDD', sub: 'Non-volatile Disk', w: 'w-[92%]', cls: 'bg-sky-100 text-sky-950 ring-1 ring-sky-200' },
                { label: 'CD / DVD / Blu-ray', sub: 'Optical • Slowest', w: 'w-full', cls: 'bg-slate-100 text-slate-800 ring-1 ring-slate-200' },
              ].map((tier) => (
                <div key={tier.label} className={`${tier.w} rounded-xl px-2 py-1.5 text-center shadow-2xs ${tier.cls}`}>
                  <div className="text-xs font-black">{tier.label}</div>
                  <div className="text-[11px] font-medium opacity-90">{tier.sub}</div>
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
              { label: 'PB', cls: 'bg-rose-100 text-rose-900' },
            ]}
          />
        </div>
      );

    case 'U1-ST3':
      return (
        <div className="card-bento border-indigo-200 bg-indigo-50/40 p-3.5">
          <div className="mb-2.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
            CPU &amp; System Bus Block Diagram
          </div>
          <div className="rounded-2xl border-2 border-[#05166E] bg-white p-3">
            <div className="text-center text-xs font-black uppercase tracking-wider text-[#05166E]">
              CPU (Central Processing Unit)
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl bg-amber-100 p-2 ring-1 ring-amber-200">
                <div className="text-xs font-black text-amber-950">ALU</div>
                <div className="text-[11px] font-semibold text-amber-900">Math/Logic</div>
              </div>
              <div className="rounded-xl bg-indigo-100 p-2 ring-1 ring-indigo-200">
                <div className="text-xs font-black text-[#05166E]">CU</div>
                <div className="text-[11px] font-semibold text-indigo-900">Control</div>
              </div>
              <div className="rounded-xl bg-emerald-100 p-2 ring-1 ring-emerald-200">
                <div className="text-xs font-black text-emerald-950">Registers</div>
                <div className="text-[11px] font-semibold text-emerald-900">Temp</div>
              </div>
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-xs font-bold">
            <div className="rounded-lg bg-white px-1 py-1.5 text-slate-800 ring-1 ring-slate-200">Data Bus ↔</div>
            <div className="rounded-lg bg-white px-1 py-1.5 text-slate-800 ring-1 ring-slate-200">Address →</div>
            <div className="rounded-lg bg-white px-1 py-1.5 text-slate-800 ring-1 ring-slate-200">Control ↔</div>
          </div>
        </div>
      );

    case 'U1-ST4':
      return (
        <PillRow
          title="Key Computer Ports & I/O Standards"
          items={[
            { label: 'USB (Type-A / C)', sub: 'Plug & Play data + power', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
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
          title="Operating System Types at a Glance"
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
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-sky-900">
            <Monitor className="h-4 w-4" /> Windows Boot Sequence
          </div>
          <div className="flex flex-col items-center gap-1">
            {['Power On', 'POST (Power-On Self-Test)', 'BIOS / UEFI Firmware', 'Bootloader → OS Kernel', 'Login & Desktop'].map((step, i, arr) => (
              <React.Fragment key={step}>
                <div className="w-full rounded-xl bg-sky-50 px-3 py-2 text-center text-xs font-extrabold text-sky-950 ring-1 ring-sky-200">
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
          title="Built-in Windows Accessories & Shortcuts"
          items={[
            { label: 'Notepad (.txt)', sub: 'Plain unformatted text', cls: 'bg-slate-50 text-slate-900 ring-slate-200' },
            { label: 'WordPad (.rtf)', sub: 'Rich formatted text', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Win + V', sub: 'Clipboard History', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'Win + Shift + S', sub: 'Snipping Screenshot', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
          ]}
        />
      );

    case 'U2-ST4':
      return (
        <div className="space-y-3">
          <div className="card-bento border-slate-300 bg-slate-900 p-3.5 text-white">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-300">
              <Terminal className="h-4 w-4" /> Linux Architecture Layers
            </div>
            <div className="space-y-1.5 text-center">
              {[
                { name: 'User & Apps', cls: 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/30' },
                { name: 'Shell (bash / sh interpreter)', cls: 'bg-sky-500/20 text-sky-200 ring-sky-400/30' },
                { name: 'Kernel (core resource manager)', cls: 'bg-amber-500/25 text-amber-200 ring-amber-400/40' },
                { name: 'Hardware (CPU / RAM / Disk)', cls: 'bg-white/10 text-slate-200 ring-white/20' },
              ].map((l) => (
                <div key={l.name} className={`rounded-xl px-3 py-2 text-xs font-extrabold ring-1 ${l.cls}`}>
                  {l.name}
                </div>
              ))}
            </div>
          </div>
          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
              <Folder className="h-4 w-4 text-[#05166E]" /> Key Linux Directories
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs font-bold">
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
          title="Document Essentials (MS Word)"
          items={[
            { label: '.docx / .dotx', sub: 'Document / Template', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'F12 Key', sub: 'Save As directly', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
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
          title="Page Setup, TOC & References"
          items={[
            { label: 'A4 Paper', sub: '210 × 297 mm default', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Heading 1 / 2', sub: 'Required for Auto TOC', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Footnote', sub: 'Bottom of current page', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Endnote', sub: 'End of whole document', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
          ]}
        />
      );

    case 'U3-ST4':
      return (
        <div className="space-y-3">
          <div className="card-bento border-blue-200 p-3.5">
            <div className="mb-2 text-xs font-black uppercase tracking-wider text-[#05166E]">
              Mail Merge 3-Step Workflow
            </div>
            <div className="flex items-center justify-between gap-1.5 text-center">
              <div className="flex-1 rounded-xl bg-blue-50 p-2 ring-1 ring-blue-200">
                <FileText className="mx-auto h-4 w-4 text-blue-700" />
                <div className="mt-1 text-xs font-black text-blue-950">Letter</div>
              </div>
              <span className="text-sm font-black text-slate-500">+</span>
              <div className="flex-1 rounded-xl bg-emerald-50 p-2 ring-1 ring-emerald-200">
                <Database className="mx-auto h-4 w-4 text-emerald-700" />
                <div className="mt-1 text-xs font-black text-emerald-950">Data List</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#05166E]" />
              <div className="flex-1 rounded-xl bg-amber-100 p-2 ring-1 ring-amber-300">
                <Sparkles className="mx-auto h-4 w-4 text-amber-700" />
                <div className="mt-1 text-xs font-black text-amber-950">Merged</div>
              </div>
            </div>
          </div>
          <FlowStrip
            title="Review, Track Changes & Security"
            steps={[
              { label: 'F7 Spell', cls: 'bg-sky-100 text-sky-900' },
              { label: 'Track Changes', cls: 'bg-amber-100 text-amber-900' },
              { label: 'Accept / Reject', cls: 'bg-emerald-100 text-emerald-900' },
              { label: 'Print (Ctrl+P)', cls: 'bg-indigo-100 text-[#05166E]' },
            ]}
          />
        </div>
      );

    case 'U3-ST5':
      return (
        <PillRow
          title="OpenOffice / LibreOffice / WPS Writer Equivalents"
          items={[
            { label: '.odt / .ott', sub: 'Writer Doc / Template', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: '.wps / .docx', sub: 'WPS Writer formats', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'F5 / F11', sub: 'Navigator / Styles panel', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Ctrl + F10', sub: 'Non-printing marks toggle', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
          ]}
        />
      );

    /* ==================== UNIT 4 (5/5) ==================== */
    case 'U4-ST1':
      return (
        <div className="space-y-3">
          <div className="card-bento border-emerald-200 bg-emerald-50/50 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-900">
              <FileSpreadsheet className="h-4 w-4" /> Spreadsheet Grid &amp; Formula Start
            </div>
            <div className="rounded-xl bg-white p-3 text-center font-mono text-base font-black tracking-wide text-[#05166E] shadow-2xs ring-1 ring-emerald-200">
              <span className="text-rose-600">=</span>
              <span className="text-emerald-700">SUM</span>
              <span>(</span>
              <span className="text-indigo-700">A1:A10</span>
              <span>)</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-xs font-bold">
              <div className="rounded-lg bg-rose-50 py-1 text-rose-800">= Start</div>
              <div className="rounded-lg bg-emerald-100 py-1 text-emerald-900">Function</div>
              <div className="rounded-lg bg-indigo-50 py-1 text-indigo-900">Range</div>
            </div>
          </div>
          <PillRow
            title="Cell Addressing Modes (F4 cycles $)"
            items={[
              { label: 'A1 (Relative)', sub: 'Changes when copied', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: '$A$1 (Absolute)', sub: 'Locks row AND column', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
              { label: '$A1 / A$1', sub: 'Mixed reference lock', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
              { label: 'Alignment', sub: 'Text Left • Numbers Right', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            ]}
          />
        </div>
      );

    case 'U4-ST2':
      return (
        <div className="space-y-3">
          <PillRow
            title="High-Yield Functions"
            items={[
              { label: 'SUM / AVERAGE', sub: 'Total & mean of range', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
              { label: 'COUNT / COUNTA', sub: 'Numbers vs non-empty', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: 'IF / AND / OR', sub: 'Logical conditions', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
              { label: 'VLOOKUP / HLOOKUP', sub: 'Table search by key', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            ]}
          />
          <div className="card-bento border-amber-200 bg-amber-50/60 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-700" /> Formula Error Codes Decoder
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
              <div className="rounded-lg bg-white px-2.5 py-1.5 text-slate-800 ring-1 ring-amber-200">#DIV/0! — Divide by 0</div>
              <div className="rounded-lg bg-white px-2.5 py-1.5 text-slate-800 ring-1 ring-amber-200">#NAME? — Function typo</div>
              <div className="rounded-lg bg-white px-2.5 py-1.5 text-slate-800 ring-1 ring-amber-200">#VALUE! — Wrong type</div>
              <div className="rounded-lg bg-white px-2.5 py-1.5 text-slate-800 ring-1 ring-amber-200">#REF! — Deleted ref</div>
              <div className="rounded-lg bg-white px-2.5 py-1.5 text-slate-800 ring-1 ring-amber-200">#N/A — Lookup missing</div>
              <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-900 ring-1 ring-emerald-200">##### — Widen column!</div>
            </div>
          </div>
        </div>
      );

    case 'U4-ST3':
      return (
        <PillRow
          title="Formatting, Layout & Sheet Security"
          items={[
            { label: 'Ctrl + 1', sub: 'Format Cells dialog', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Conditional Format', sub: 'Auto-color by value rules', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Freeze Panes', sub: 'Pin headers while scrolling', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Protect Sheet', sub: 'Lock cells & structure', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
          ]}
        />
      );

    case 'U4-ST4':
      return (
        <div className="space-y-3">
          <PillRow
            title="Chart Types Visual Guide"
            items={[
              { label: 'Bar / Column', sub: 'Compare categories', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
              { label: 'Line Chart', sub: 'Trends over time', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: 'Pie Chart', sub: 'Parts of 100% (1 series)', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
              { label: 'XY Scatter', sub: 'Correlation pairs', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            ]}
          />
          <FlowStrip
            title="Data Tools Pipeline"
            steps={[
              { label: 'Sort / Filter', cls: 'bg-sky-100 text-sky-900' },
              { label: 'Validation', cls: 'bg-amber-100 text-amber-900' },
              { label: 'Pivot Table', cls: 'bg-emerald-100 text-emerald-900' },
              { label: 'Goal Seek', cls: 'bg-indigo-100 text-[#05166E]' },
            ]}
          />
        </div>
      );

    case 'U4-ST5':
      return (
        <PillRow
          title="OpenOffice / LibreOffice / WPS Calc Essentials"
          items={[
            { label: '.ods / .ots', sub: 'Calc Sheet / Template', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Semicolon (;)', sub: 'Formula arg separator', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'DataPilot', sub: 'Calc Pivot Table name', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Ctrl + F2', sub: 'Calc Function Wizard', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
          ]}
        />
      );

    /* ==================== UNIT 5 (4/4) ==================== */
    case 'U5-ST1':
      return (
        <div className="card-bento border-amber-200 bg-amber-50/40 p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-900">
            <Presentation className="h-4 w-4" /> Slide Master Inheritance
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="rounded-xl bg-[#05166E] px-4 py-2 text-xs font-black text-amber-300 shadow-xs">
              Slide Master (Logo • Font • Theme)
            </div>
            <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
            <div className="grid w-full grid-cols-3 gap-1.5 text-center text-xs font-bold text-slate-700">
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
            { label: '4 Anim Types', sub: 'Entrance, Emphasis, Exit, Path', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            { label: 'Handouts', sub: '1, 2, 3, 4, 6, 9 per page', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
          ]}
        />
      );

    case 'U5-ST4':
      return (
        <PillRow
          title="OpenOffice / LibreOffice / WPS Impress"
          items={[
            { label: '.odp / .otp', sub: 'Impress Deck / Template', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            { label: 'Fontwork', sub: 'WordArt equivalent', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
            { label: 'Sidebar Deck', sub: 'Transitions & Master Slides', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
            { label: 'Export', sub: 'PDF, HTML, or PPTX', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
          ]}
        />
      );

    /* ==================== UNIT 6 (4/4) ==================== */
    case 'U6-ST1':
      return (
        <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
            <Layers className="h-4 w-4" /> NIC e-Office v7.0 Governance Overview
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-white p-2.5 ring-1 ring-indigo-200">
              <div className="text-xs font-black text-[#05166E]">Inbox &amp; Dashboard</div>
              <div className="text-[11.5px] font-medium text-slate-600">Live counters &amp; alerts</div>
            </div>
            <div className="rounded-xl bg-white p-2.5 ring-1 ring-emerald-200">
              <div className="text-xs font-black text-emerald-900">RBAC Access</div>
              <div className="text-[11.5px] font-medium text-slate-600">Role-based permissions</div>
            </div>
          </div>
        </div>
      );

    case 'U6-ST2':
      return (
        <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
            <ScanLine className="h-4 w-4" /> Receipt / Tapal → eFile Creation
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-center">
            {[
              { label: 'Incoming Tapal', cls: 'bg-sky-100 text-sky-900' },
              { label: 'Scan PDF', cls: 'bg-indigo-100 text-[#05166E]' },
              { label: 'Diarise Receipt', cls: 'bg-amber-100 text-amber-900' },
              { label: 'Put in a File', cls: 'bg-emerald-100 text-emerald-900' },
            ].map((s, idx, arr) => (
              <React.Fragment key={s.label}>
                <span className={`rounded-xl px-2.5 py-2 text-xs font-black leading-tight ${s.cls}`}>
                  {s.label}
                </span>
                {idx < arr.length - 1 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
              </React.Fragment>
            ))}
          </div>
        </div>
      );

    case 'U6-ST3':
      return (
        <div className="card-bento border-emerald-200 bg-gradient-to-br from-emerald-50/50 to-white p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-900">
            <PenTool className="h-4 w-4 text-emerald-700" /> Noting &amp; Draft For Approval (DFA)
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-emerald-100/90 p-2.5 ring-1 ring-emerald-300">
              <div className="text-xs font-black text-emerald-950">Green Note</div>
              <div className="mt-0.5 text-[11.5px] font-medium text-emerald-900">Permanent official record</div>
            </div>
            <div className="rounded-xl bg-amber-100/90 p-2.5 ring-1 ring-amber-300">
              <div className="text-xs font-black text-amber-950">Yellow Note</div>
              <div className="mt-0.5 text-[11.5px] font-medium text-amber-900">Temporary editable draft</div>
            </div>
            <div className="rounded-xl bg-sky-50 p-2.5 ring-1 ring-sky-200">
              <div className="text-xs font-black text-sky-950">Quick Noting</div>
              <div className="mt-0.5 text-[11.5px] font-medium text-sky-800">Rapid standard remarks</div>
            </div>
            <div className="rounded-xl bg-indigo-50 p-2.5 ring-1 ring-indigo-200">
              <div className="text-xs font-black text-[#05166E]">Draft (DFA)</div>
              <div className="mt-0.5 text-[11.5px] font-medium text-indigo-800">Outgoing letter + #tags</div>
            </div>
          </div>
        </div>
      );

    case 'U6-ST4':
      return (
        <div className="space-y-3">
          <div className="card-bento border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-white p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
              <FileCheck2 className="h-4 w-4" /> Approval, e-Sign &amp; Dispatch
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {[
                { label: 'Approve Draft', cls: 'bg-sky-100 text-sky-900' },
                { label: 'DSC / e-Sign', cls: 'bg-emerald-100 text-emerald-900' },
                { label: 'Dispatch', cls: 'bg-amber-100 text-amber-900' },
              ].map((s, idx, arr) => (
                <React.Fragment key={s.label}>
                  <span className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-black ${s.cls}`}>
                    {idx === 2 && <Send className="h-3.5 w-3.5" />}
                    {s.label}
                  </span>
                  {idx < arr.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-slate-400" />}
                </React.Fragment>
              ))}
            </div>
          </div>
          <PillRow
            title="File Lifecycle Verbs (Audit Trail Logged)"
            items={[
              { label: 'Link File', sub: 'Attach related eFiles', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: 'Park File', sub: 'Hold until reminder date', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
              { label: 'Close / Reopen', sub: 'Archive or reactivate', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
              { label: 'Volume (Part II)', sub: 'Split oversized file', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            ]}
          />
        </div>
      );

    /* ==================== UNIT 7 (4/4) ==================== */
    case 'U7-ST1':
      return (
        <div className="space-y-3">
          <FlowStrip
            title="Network Scale Ladder (Small → Global)"
            steps={[
              { label: 'PAN (~10m)', cls: 'bg-slate-100 text-slate-900' },
              { label: 'LAN (Office)', cls: 'bg-sky-100 text-sky-900' },
              { label: 'MAN (City)', cls: 'bg-amber-100 text-amber-900' },
              { label: 'WAN (Internet)', cls: 'bg-emerald-100 text-emerald-900' },
            ]}
          />
          <PillRow
            title="Key Network Devices"
            items={[
              { label: 'Switch', sub: 'LAN forwarding via MAC', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: 'Router', sub: 'Links networks via IP', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
              { label: 'Modem', sub: 'Modulator-Demodulator', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
              { label: 'Repeater', sub: 'Boosts weak signal', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            ]}
          />
        </div>
      );

    case 'U7-ST2':
      return (
        <div className="space-y-3">
          <div className="card-bento border-emerald-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> HTTP vs HTTPS Security
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-rose-50 p-2.5 ring-1 ring-rose-200">
                <HardDrive className="mx-auto h-4 w-4 text-rose-600" />
                <div className="mt-1 text-xs font-black text-rose-900">HTTP (Port 80)</div>
                <div className="text-[11.5px] font-semibold text-rose-700">Unencrypted</div>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5 ring-1 ring-emerald-200">
                <Lock className="mx-auto h-4 w-4 text-emerald-700" />
                <div className="mt-1 text-xs font-black text-emerald-900">HTTPS (Port 443)</div>
                <div className="text-[11.5px] font-semibold text-emerald-700">SSL/TLS Lock</div>
              </div>
            </div>
          </div>
          <div className="card-bento border-indigo-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
              <Globe className="h-4 w-4" /> DNS &amp; Essential HTML Tags
            </div>
            <div className="grid grid-cols-2 gap-1.5 font-mono text-xs font-bold">
              <div className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[#05166E] ring-1 ring-indigo-200">DNS → Name to IP</div>
              <div className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-amber-900 ring-1 ring-amber-200">&lt;a href&gt; — Link</div>
              <div className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-sky-900 ring-1 ring-sky-200">&lt;h1–h6&gt; — Heading</div>
              <div className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-900 ring-1 ring-emerald-200">&lt;img src&gt; — Image</div>
            </div>
          </div>
        </div>
      );

    case 'U7-ST3':
      return (
        <div className="space-y-3">
          <div className="card-bento border-indigo-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#05166E]">
              <Mail className="h-4 w-4" /> Email Fields &amp; Protocols
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <div className="rounded-xl bg-sky-50 p-2.5 text-sky-900 ring-1 ring-sky-200">CC — Visible copy</div>
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-900 ring-1 ring-amber-200">BCC — Hidden copy</div>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-900 ring-1 ring-emerald-200">SMTP — Send mail</div>
              <div className="rounded-xl bg-indigo-50 p-2.5 text-[#05166E] ring-indigo-200">IMAP / POP3 — Receive</div>
            </div>
          </div>
          <PillRow
            title="Search Engines & Cyber Safety"
            items={[
              { label: 'Web Crawlers', sub: 'Discover & index pages', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: '2FA + Strong Pass', sub: 'Stop phishing & malware', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
            ]}
          />
        </div>
      );

    case 'U7-ST4':
      return (
        <div className="space-y-3">
          <PillRow
            title="Google Workspace Cloud Suite (15 GB Free Drive)"
            items={[
              { label: 'Docs & Sheets', sub: 'Word & Excel in cloud', cls: 'bg-sky-50 text-sky-900 ring-sky-200' },
              { label: 'Slides & Forms', sub: 'Decks & survey quizzes', cls: 'bg-amber-50 text-amber-900 ring-amber-200' },
              { label: 'Drive & Meet', sub: 'Storage & video calls', cls: 'bg-emerald-50 text-emerald-900 ring-emerald-200' },
              { label: 'Live Roles', sub: 'Viewer / Commenter / Editor', cls: 'bg-indigo-50 text-[#05166E] ring-indigo-200' },
            ]}
          />
          <div className="card-bento border-slate-200 p-3.5">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
              <Search className="h-4 w-4 text-[#05166E]" /> Office Gadgets &amp; Scanning
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">MFP — Print + Scan</div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">150–300 DPI — Docs</div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">OCR — Searchable text</div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-800 ring-1 ring-slate-200">UPS — Backup power</div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
};

export const TheoryVisualDiagrams: React.FC<TheoryVisualDiagramsProps> = ({
  subtopicId,
  caption,
  onZoom,
  zoomed = false,
}) => {
  const aria = DIAGRAM_ARIA_LABELS[subtopicId];
  if (!aria) return null;

  return (
    <figure className="space-y-2" role="img" aria-label={aria}>
      {!zoomed && onZoom && (
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onZoom}
            aria-label="Enlarge visual diagram"
            className="tap-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-50 px-3 text-xs font-extrabold text-[#05166E] ring-1 ring-indigo-200"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Enlarge Visual
          </button>
        </div>
      )}
      <DiagramBody subtopicId={subtopicId} />
      {caption && (
        <figcaption className="rounded-xl bg-slate-100/90 px-3 py-2 text-xs font-medium leading-relaxed text-slate-700">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
