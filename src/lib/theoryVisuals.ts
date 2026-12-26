/**
 * Converts flat TheorySubtopicNote records into rich, scannable, exam-ready
 * micro-learning visual blocks (Flashcards, Comparison Tables, Keycap Pills,
 * Linux Command Chips, Worked Exam Examples, Diagram Captions, DoTE Exam Traps,
 * 30-Second Cheat Sheet, & Quiz Teasers).
 *
 * ALL 31 entries strictly match `bank_manifest.json` and `theoryNotes.ts`!
 */
import type { TheorySubtopicNote } from '../data/theoryNotes';

export interface ConceptCard {
  term: string;
  body: string;
  subItems?: string[];
  hook?: string;
}

export interface KeycapShortcut {
  keys: string[];
  label: string;
}

export interface ComparisonBlock {
  title: string;
  leftHeader: string;
  rightHeader: string;
  rows: Array<{ left: string; right: string }>;
}

export interface CommandChip {
  cmd: string;
  desc: string;
}

export interface WorkedExample {
  title: string;
  steps: string[];
  answer: string;
}

export interface VisualTheoryData {
  concepts: ConceptCard[];
  shortcuts: KeycapShortcut[];
  commands: CommandChip[];
  comparison: ComparisonBlock | null;
  example: WorkedExample | null;
  visualCaption: string;
  cheatSheet: string[];
  quizTeaser: string;
  targetScore: number;
}

// Strictly aligned 31/31 with public/coa_question_bank/bank_manifest.json & src/data/theoryNotes.ts
export const SUBTOPIC_SHORT_TITLES: Record<string, string> = {
  'U1-ST1': 'Computer Basics & 5 Generations',
  'U1-ST2': 'Memory Units, RAM & Storage',
  'U1-ST3': 'CPU & System Components',
  'U1-ST4': 'I/O Devices, Ports & Setup',
  'U2-ST1': 'OS Definition, Functions & Types',
  'U2-ST2': 'Windows Boot, Desktop & Admin',
  'U2-ST3': 'Window Parts & Accessories',
  'U2-ST4': 'Linux Features & Architecture',
  'U2-ST5': '23 Syllabus Linux Commands',
  'U3-ST1': 'Documents, Editing & Shortcuts',
  'U3-ST2': 'Text, Paragraph & Page Format',
  'U3-ST3': 'Tables, Graphics & TOC',
  'U3-ST4': 'Mail Merge, Track Changes & Print',
  'U3-ST5': 'OpenOffice, LibreOffice & WPS Writer',
  'U4-ST1': 'Spreadsheet Basics & Cell Addressing',
  'U4-ST2': 'Formulas, Functions & Errors',
  'U4-ST3': 'Formatting, Freeze & Sheet Security',
  'U4-ST4': 'Sort, Filter, Charts & Pivot Tables',
  'U4-ST5': 'OpenOffice, LibreOffice & WPS Calc',
  'U5-ST1': 'Slide Basics, Layouts & Master',
  'U5-ST2': 'SmartArt, Draw/Ink & Media',
  'U5-ST3': 'Transitions, Animations & Handouts',
  'U5-ST4': 'OpenOffice, LibreOffice & WPS Impress',
  'U6-ST1': 'e-Office Intro, Roles & UI',
  'U6-ST2': 'Receipts, Tapals & File Creation',
  'U6-ST3': 'Green/Yellow Notes & Draft (DFA)',
  'U6-ST4': 'e-Sign, Dispatch & File Lifecycle',
  'U7-ST1': 'Networks, Topologies & Devices',
  'U7-ST2': 'Internet, URL, HTTPS, DNS & HTML',
  'U7-ST3': 'Search Engines, Social Media & Email',
  'U7-ST4': 'Google Workspace, Gadgets & Scanning',
};

export function getSubtopicShortTitle(id: string, fallback: string): string {
  return SUBTOPIC_SHORT_TITLES[id] || fallback;
}

const ANALOGY_HOOKS: Record<string, string> = {
  'U1-ST1': 'Think of the IPO cycle like a mixer grinder: raw items in (Input), blend (Process), juice out (Output)!',
  'U1-ST2': 'RAM is your study desk (fast, cleared when you leave); SSD/HDD is your bookshelf (stays forever).',
  'U1-ST3': 'CPU = Brain, Motherboard = Nervous System, SMPS = Heart pumping regulated power.',
  'U1-ST4': 'MICR reads bank cheques, OMR reads exam bubbles, OCR turns scans into editable text!',
  'U2-ST1': 'An OS is like a school principal managing teachers (CPU), classrooms (RAM), and students (Apps).',
  'U2-ST2': 'Cold Boot = waking from deep sleep (Power OFF → ON). Warm Boot = quick refresh (Restart).',
  'U2-ST3': 'Notepad is a plain sticky note (.txt); WordPad is a decorated card (.rtf).',
  'U2-ST4': 'Linux permissions are binary power: Read = 4, Write = 2, Execute = 1 (add them up!).',
  'U2-ST5': 'Remember the trio: pwd (Where am I?), ls (What is here?), cd (Move there!).',
  'U3-ST1': 'F12 = instant Save As shortcut in Word, Excel, AND PowerPoint.',
  'U3-ST2': 'Center is Ctrl + E (think "Even/Center") because Ctrl + C is already Copy!',
  'U3-ST3': 'Footnote = foot (bottom) of THIS page; Endnote = END of the whole document.',
  'U3-ST4': 'Mail Merge = letter template + Excel guest list → instant personalized letters!',
  'U3-ST5': 'ODF extensions match office apps: Writer = .odt (Text), Calc = .ods (Sheet), Impress = .odp (Presentation).',
  'U4-ST1': 'Every formula starts with = — and pressing F4 locks $A$1 with dollar "anchors"!',
  'U4-ST2': '##### is NOT a broken formula — Excel just needs a wider column to display the number.',
  'U4-ST3': 'Ctrl + 1 opens Format Cells fast; Freeze Panes pins your header row like a bookmark.',
  'U4-ST4': 'Use Pie for parts of 100%, Line for trends over time, Bar/Column to compare categories.',
  'U4-ST5': 'In OpenOffice Calc, formulas use semicolon ; instead of comma , and Pivot Table is called DataPilot!',
  'U5-ST1': 'Slide Master = dress code for all slides — edit your logo/font once, updates everywhere!',
  'U5-ST2': 'Draw/Ink lets you sketch rough shapes by hand and tap Ink to Shape for crisp geometry.',
  'U5-ST3': 'Transition = move BETWEEN slides. Animation = move objects INSIDE a slide.',
  'U5-ST4': 'Impress uses .odp, and its WordArt equivalent is called Fontwork.',
  'U6-ST1': 'NIC e-Office replaces dusty paper bundles with searchable digital files under Role-Based Access.',
  'U6-ST2': 'Diarise every incoming Tapal first, then Put in a File to generate its official eFile Number.',
  'U6-ST3': 'Green Note = permanent official record; Yellow Note = rough editable draft inside the file.',
  'U6-ST4': 'Remember the 5 file lifecycle verbs: Link, Park, Close, Reopen, Volume!',
  'U7-ST1': 'Area grows step by step: PAN (10 m) < LAN (building) < MAN (city) < WAN (Internet).',
  'U7-ST2': 'HTTPS (443) is a sealed bank envelope; HTTP (80) is an open postcard anyone can read.',
  'U7-ST3': 'BCC is "Blind" — recipients cannot see each other’s email addresses!',
  'U7-ST4': 'Google Docs auto-saves every keystroke in the cloud — no manual Ctrl + S needed.',
};

const VISUAL_CAPTIONS: Record<string, string> = {
  'U1-ST1': 'Walkthrough: Every computer takes raw input, processes it inside the CPU, and gives useful output — evolving across 5 hardware generations.',
  'U1-ST2': 'Walkthrough: Closer to the CPU means faster access and higher cost per byte. Storage units multiply by 1024 at each step.',
  'U1-ST3': 'Walkthrough: ALU handles math/logic, CU directs traffic, Registers hold instant values; Address Bus flows one way while Data Bus is bidirectional.',
  'U1-ST4': 'Walkthrough: Match each port to its signal — HDMI carries digital audio+video, VGA carries analog video only, RJ-45 connects wired LAN.',
  'U2-ST1': 'Walkthrough: Operating Systems split into proprietary desktop, open-source Linux, mobile touch OS, and browser-based cloud OS.',
  'U2-ST2': 'Walkthrough: Follow the 5-step boot order from pressing Power until the Desktop appears.',
  'U2-ST3': 'Walkthrough: Use Notepad for plain .txt, WordPad for formatted .rtf, Win+V for clipboard history, and Win+Shift+S for screen snips.',
  'U2-ST4': 'Walkthrough: The Kernel talks directly to hardware while the Shell translates your typed commands into kernel actions.',
  'U2-ST5': 'Walkthrough: Start navigation with pwd, inspect files with ls -la, move with cd, and adjust rights with chmod.',
  'U3-ST1': 'Walkthrough: Master the 4 everyday Word/Writer essentials: default extensions, Save As (F12), Find/Replace, and Undo/Redo.',
  'U3-ST2': 'Walkthrough: Memorize the 4 alignment shortcuts — especially Ctrl+E for Center (not Ctrl+C).',
  'U3-ST3': 'Walkthrough: Standard A4 paper is 210×297 mm; keep Footnotes at the page bottom and Endnotes at the document end.',
  'U3-ST4': 'Walkthrough: Combine one template letter with one recipient list (Excel/CSV) to generate personalized letters automatically.',
  'U3-ST5': 'Walkthrough: Compare MS Word and LibreOffice/OpenOffice Writer file formats, Styles, Navigator, and formatting-mark shortcuts.',
  'U4-ST1': 'Walkthrough: Every formula starts with =, followed by a function/expression and cell references; F4 toggles relative/absolute $ locks.',
  'U4-ST2': 'Walkthrough: Spot the formula error code fast — remember ##### only means the column is too narrow.',
  'U4-ST3': 'Walkthrough: Combine number formatting, Freeze Panes, Conditional Formatting, and sheet protection to keep tables clean and safe.',
  'U4-ST4': 'Walkthrough: Pick the chart that matches your data story, then summarize large tables using Filter, Validation, and Pivot Tables.',
  'U4-ST5': 'Walkthrough: Key differences when switching between MS Excel (.xlsx) and OpenOffice/LibreOffice Calc (.ods).',
  'U5-ST1': 'Walkthrough: Edit Slide Master once to push consistent fonts, logos, and colors to every slide underneath.',
  'U5-ST2': 'Walkthrough: June 2025 additions highlight Draw/Ink tools (Ink to Shape, Lasso Select), SmartArt, and Trim Video.',
  'U5-ST3': 'Walkthrough: Remember Transitions animate slide changes; Animations move text/objects inside a slide.',
  'U5-ST4': 'Walkthrough: Core delivery tools (Slide Sorter, Handouts, Package) and OpenOffice Impress (.odp / Fontwork).',
  'U6-ST1': 'Walkthrough: NIC e-Office v7.0 gives every officer a Role-Based Inbox, live counters, and paperless audit trail.',
  'U6-ST2': 'Walkthrough: Incoming Tapal is scanned and diarised as a Receipt before being placed into a numbered electronic File (eFile).',
  'U6-ST3': 'Walkthrough: Use Yellow Note for internal drafting, confirm to Green Note for the permanent official record, and attach a Draft (DFA).',
  'U6-ST4': 'Walkthrough: Approved drafts are authenticated with DSC/e-Sign, dispatched, and tracked via Link, Park, Close, Reopen, or Volume.',
  'U7-ST1': 'Walkthrough: Networks scale from personal Bluetooth (PAN) to the global Internet (WAN); Switches use MAC, Routers use IP.',
  'U7-ST2': 'Walkthrough: URL breaks into Protocol + Domain + Path; DNS maps domain to IP, HTTPS encrypts on port 443, and HTML builds pages.',
  'U7-ST3': 'Walkthrough: Search crawlers index pages; SMTP sends email, IMAP/POP3 receive it; BCC hides recipients from each other.',
  'U7-ST4': 'Walkthrough: Cloud Workspace apps auto-save with live sharing, while scanners convert paper at 150–300 DPI + OCR.',
};

const COMPARISONS: Record<string, ComparisonBlock> = {
  'U1-ST2': {
    title: 'RAM vs ROM at a Glance',
    leftHeader: 'RAM (Primary)',
    rightHeader: 'ROM (Primary)',
    rows: [
      { left: 'Volatile (lost on power OFF)', right: 'Non-volatile (permanent)' },
      { left: 'Read & Write memory', right: 'Read-Only (stores BIOS)' },
      { left: 'Holds running apps & OS', right: 'Boots computer (POST)' },
    ],
  },
  'U1-ST4': {
    title: 'Impact vs Non-Impact Printers',
    leftHeader: 'Impact',
    rightHeader: 'Non-Impact',
    rows: [
      { left: 'Strikes ribbon (noisy)', right: 'No striking (quiet)' },
      { left: 'Dot Matrix, Line printer', right: 'Inkjet, Laser, Thermal' },
      { left: 'Carbon-copy bills', right: 'Sharp office documents' },
    ],
  },
  'U2-ST2': {
    title: 'Cold Boot vs Warm Boot',
    leftHeader: 'Cold Boot',
    rightHeader: 'Warm Boot',
    rows: [
      { left: 'Power OFF → ON', right: 'Restart without power off' },
      { left: 'Full hardware POST check', right: 'Quick reload of OS' },
    ],
  },
  'U2-ST3': {
    title: 'Notepad vs WordPad',
    leftHeader: 'Notepad',
    rightHeader: 'WordPad',
    rows: [
      { left: 'Plain text (.txt)', right: 'Rich formatted (.rtf)' },
      { left: 'No fonts, colors, or images', right: 'Supports fonts & pictures' },
    ],
  },
  'U2-ST4': {
    title: 'Linux Octal Permission Quick Map',
    leftHeader: 'Octal Code',
    rightHeader: 'Access Rights',
    rows: [
      { left: '7 (4+2+1)', right: 'rwx (Read, Write, Exec)' },
      { left: '6 (4+2)', right: 'rw- (Read & Write)' },
      { left: '5 (4+1)', right: 'r-x (Read & Execute)' },
      { left: '4 (4)', right: 'r-- (Read Only)' },
    ],
  },
  'U3-ST3': {
    title: 'Footnote vs Endnote',
    leftHeader: 'Footnote',
    rightHeader: 'Endnote',
    rows: [
      { left: 'Bottom of current page', right: 'End of document/section' },
      { left: 'Quick page citations', right: 'Full chapter references' },
    ],
  },
  'U3-ST5': {
    title: 'MS Word vs OpenOffice/LibreOffice Writer',
    leftHeader: 'MS Word',
    rightHeader: 'Writer',
    rows: [
      { left: 'Default file: .docx', right: 'Default file: .odt' },
      { left: 'Show marks: Ctrl + Shift + *', right: 'Show marks: Ctrl + F10' },
      { left: 'Navigation Pane', right: 'Navigator (F5) / Styles (F11)' },
    ],
  },
  'U4-ST5': {
    title: 'MS Excel vs OpenOffice/LibreOffice Calc',
    leftHeader: 'MS Excel',
    rightHeader: 'Calc',
    rows: [
      { left: 'Default file: .xlsx', right: 'Default file: .ods' },
      { left: 'Separator: comma (,)', right: 'Separator: semicolon (;)' },
      { left: 'Pivot Table', right: 'DataPilot / Pivot Table' },
      { left: 'Function dialog: Shift + F3', right: 'Function Wizard: Ctrl + F2' },
    ],
  },
  'U5-ST3': {
    title: 'Slide Transition vs Animation',
    leftHeader: 'Transition',
    rightHeader: 'Animation',
    rows: [
      { left: 'Applies BETWEEN slides', right: 'Applies ON objects inside a slide' },
      { left: 'Fade, Push, Wipe, Morph', right: 'Entrance, Emphasis, Exit, Path' },
    ],
  },
  'U5-ST4': {
    title: 'MS PowerPoint vs OpenOffice/LibreOffice Impress',
    leftHeader: 'PowerPoint',
    rightHeader: 'Impress',
    rows: [
      { left: 'Default file: .pptx', right: 'Default file: .odp' },
      { left: 'Decorative text: WordArt', right: 'Decorative text: Fontwork' },
    ],
  },
  'U6-ST3': {
    title: 'Green Note vs Yellow Note (NIC e-Office)',
    leftHeader: 'Green Note',
    rightHeader: 'Yellow Note',
    rows: [
      { left: 'Official, permanent record', right: 'Temporary working draft' },
      { left: 'Cannot be edited once sent', right: 'Editable before finalizing' },
    ],
  },
  'U7-ST2': {
    title: 'IPv4 vs IPv6 Addressing',
    leftHeader: 'IPv4',
    rightHeader: 'IPv6',
    rows: [
      { left: '32-bit dotted decimal', right: '128-bit hexadecimal' },
      { left: 'Example: 192.168.1.1', right: 'Huge address pool for IoT/5G' },
    ],
  },
  'U7-ST3': {
    title: 'CC vs BCC in Email',
    leftHeader: 'CC (Carbon Copy)',
    rightHeader: 'BCC (Blind Carbon Copy)',
    rows: [
      { left: 'Recipients see each other', right: 'Hidden from other recipients' },
      { left: 'Open team updates', right: 'Privacy & bulk announcements' },
    ],
  },
};

const WORKED_EXAMPLES: Record<string, WorkedExample> = {
  'U1-ST1': {
    title: 'Exam Example: Match Generation to Hardware',
    steps: [
      '1st Gen → Vacuum Tubes (huge heat, ENIAC/UNIVAC).',
      '2nd Gen → Transistors (smaller, faster).',
      '3rd Gen → Integrated Circuits (IC silicon chips).',
      '4th Gen → Microprocessors (VLSI, PCs/Laptops).',
      '5th Gen → AI / ULSI (smart robotics & machine learning).',
    ],
    answer: 'Tip: Read "V → T → I → M → A" (Very Tiny Integrated Microchips using AI).',
  },
  'U1-ST2': {
    title: 'Exam Example: Convert 2 GB to MB',
    steps: [
      '1 GB = 1024 MB (binary unit step).',
      'Multiply 2 × 1024 = 2048 MB.',
    ],
    answer: '2 GB = 2048 MB (remember: 1 Byte = 8 Bits, 1 Nibble = 4 Bits).',
  },
  'U2-ST4': {
    title: 'Exam Example: Decode chmod 755 file.sh',
    steps: [
      'Owner (7) = 4 + 2 + 1 → rwx (Read, Write, Execute).',
      'Group (5) = 4 + 0 + 1 → r-x (Read, Execute).',
      'Others (5) = 4 + 0 + 1 → r-x (Read, Execute).',
    ],
    answer: 'chmod 755 = rwxr-xr-x (owner edits & runs; others read & run).',
  },
  'U3-ST4': {
    title: 'Exam Example: Sending 100 Exam Hall Tickets',
    steps: [
      'Prepare 1 Main Document (letter layout with placeholders like <<Name>>).',
      'Connect Data Source (Excel sheet with 100 student rows).',
      'Insert Merge Fields and click Finish & Merge → Print / PDF.',
    ],
    answer: 'All 100 personalized letters are generated in seconds.',
  },
  'U4-ST2': {
    title: 'Exam Example: Pass/Fail Formula in Excel',
    steps: [
      'Check if student total in C2 is at least 40 marks.',
      'Write: =IF(C2>=40, "Pass", "Fail")',
      'Copy down with AutoFill; remember to use ; in OpenOffice Calc.',
    ],
    answer: 'Returns "Pass" for 40 or higher, and "Fail" for below 40.',
  },
  'U6-ST2': {
    title: 'Exam Example: Office Letter Lifecycle in e-Office',
    steps: [
      'Scan incoming physical letter (Tapal) to PDF.',
      'Diarise metadata (Subject, Sender, Date) → generates Receipt No.',
      'Attach Receipt using "Put in a File" to create/open an eFile.',
    ],
    answer: 'Order: Tapal → Scan & Diarise → Put in a File → Noting → DFA → Dispatch.',
  },
  'U7-ST2': {
    title: 'Exam Example: Break Down a URL',
    steps: [
      'URL: https://www.example.com/coa/notes.html',
      'Protocol = https (encrypted via SSL/TLS on port 443).',
      'Domain = www.example.com (DNS maps it to an IP address).',
      'Path = /coa/notes.html (exact file on the server).',
    ],
    answer: 'Protocol + Domain + Path = full Uniform Resource Locator (URL).',
  },
};

function cleanBackticks(str: string): string {
  return str.replace(/`/g, '').trim();
}

function findTopLevelIndex(str: string, needle: string, maxIdx: number): number {
  let depth = 0;
  for (let i = 0; i <= str.length - needle.length && i <= maxIdx; i += 1) {
    const ch = str[i];
    if (ch === '(') depth += 1;
    else if (ch === ')' && depth > 0) depth -= 1;
    else if (depth === 0 && str.startsWith(needle, i)) {
      return i;
    }
  }
  return -1;
}

function stripParentheticals(str: string): string {
  return str.replace(/\s*\([^)]*\)/g, '').trim();
}

function parseConceptCards(note: TheorySubtopicNote): ConceptCard[] {
  const cards: ConceptCard[] = [];
  const hook = ANALOGY_HOOKS[note.id];

  note.keyPoints.forEach((raw, idx) => {
    const cleaned = cleanBackticks(raw);
    const colonIdx = findTopLevelIndex(cleaned, ':', 60);
    const eqIdx = colonIdx === -1 ? findTopLevelIndex(cleaned, ' = ', 52) : -1;
    let term = '';
    let body = cleaned;

    if (colonIdx > 1) {
      term = cleaned.slice(0, colonIdx).trim();
      body = cleaned.slice(colonIdx + 1).trim() || cleaned;
    } else if (eqIdx > 1 && !cleaned.slice(0, eqIdx).includes(';')) {
      term = cleaned.slice(0, eqIdx).trim();
      body = cleaned.slice(eqIdx + 3).trim() || cleaned;
    } else {
      const vsIdx = findTopLevelIndex(cleaned, ' vs ', 60);
      if (vsIdx > 1) {
        const left = stripParentheticals(cleaned.slice(0, vsIdx));
        const rightRaw = stripParentheticals(cleaned.slice(vsIdx + 4)).replace(/[.;,]+$/, '');
        const rightWords = rightRaw.split(/\s+/).filter(Boolean);
        if (left && rightWords.length >= 1 && rightWords.length <= 3 && `${left} vs ${rightRaw}`.length <= 42) {
          term = `${left} vs ${rightRaw}`;
        }
      }
      if (!term) {
        term = 'Key Point';
      }
    }

    // Split bullet-separated multi-item points into clean stacked cards
    const bulletParts = body
      .split(/\s*•\s*/)
      .map((s) => s.trim().replace(/\.$/, ''))
      .filter((s) => s.length > 1);

    if (bulletParts.length >= 2) {
      cards.push({
        term,
        body: '',
        subItems: bulletParts,
        hook: idx === 0 ? hook : undefined,
      });
    } else {
      cards.push({
        term,
        body,
        hook: idx === 0 ? hook : undefined,
      });
    }
  });

  return cards;
}

function parseShortcuts(rawList?: string[]): KeycapShortcut[] {
  if (!rawList || rawList.length === 0) return [];
  const parsed: KeycapShortcut[] = [];
  for (const item of rawList) {
    const colonIdx = item.indexOf(':');
    if (colonIdx > 0) {
      const keyPart = item.slice(0, colonIdx).trim();
      const label = item.slice(colonIdx + 1).trim();
      const keys = keyPart
        .split(/\s*\+\s*|\s*\/\s*/)
        .map((k) => k.trim())
        .filter(Boolean);
      parsed.push({ keys, label });
    } else {
      parsed.push({ keys: [item.trim()], label: '' });
    }
  }
  return parsed;
}

function parseLinuxCommands(note: TheorySubtopicNote): CommandChip[] {
  if (note.id !== 'U2-ST5') return [];
  const chips: CommandChip[] = [];
  const re = /`([^`]+)`\s*\(([^)]+)\)/g;
  for (const pt of note.keyPoints) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(pt)) !== null) {
      chips.push({ cmd: m[1].trim(), desc: m[2].trim() });
    }
  }
  return chips;
}

function buildCheatSheet(note: TheorySubtopicNote): string[] {
  const items: string[] = [];
  for (const pt of note.keyPoints.slice(0, 3)) {
    const cleaned = cleanBackticks(pt);
    items.push(cleaned);
  }
  return items;
}

function buildQuizTeaser(note: TheorySubtopicNote): string {
  const shortTitle = getSubtopicShortTitle(note.id, note.title);
  const hooks = [
    `Think you’ve got ${shortTitle} locked in? 30 exam-style questions are ready — test recall now!`,
    `Quick check: can you score 24+/30 on ${shortTitle} without peeking back?`,
    `Reading builds memory — quizzing builds marks! Check your ${shortTitle} accuracy now.`,
  ];
  return hooks[note.unit % hooks.length];
}

export function buildVisualTheoryData(note: TheorySubtopicNote): VisualTheoryData {
  return {
    concepts: parseConceptCards(note),
    shortcuts: parseShortcuts(note.shortcuts),
    commands: parseLinuxCommands(note),
    comparison: COMPARISONS[note.id] ?? null,
    example: WORKED_EXAMPLES[note.id] ?? null,
    visualCaption: VISUAL_CAPTIONS[note.id] ?? '',
    cheatSheet: buildCheatSheet(note),
    quizTeaser: buildQuizTeaser(note),
    targetScore: 24,
  };
}
