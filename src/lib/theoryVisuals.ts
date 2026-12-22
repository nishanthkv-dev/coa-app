/**
 * Converts flat TheorySubtopicNote records into rich, scannable, Gen-Z
 * micro-learning visual blocks (Flashcards, Comparison Tables, Keycap Pills,
 * Linux Command Chips, DoTE Exam Trap callouts, Cheat-Sheet Strip, & Quiz Teasers).
 */
import type { TheorySubtopicNote } from '../data/theoryNotes';

export interface ConceptCard {
  term: string;
  body: string;
  subItems?: string[];
  hook?: string;
}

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
  'U3-ST4': 'Mail Merge, Envelopes & Labels',
  'U3-ST5': 'Track Changes & Open-Source',
  'U4-ST1': 'Excel Basics & Cell Handling',
  'U4-ST2': 'Formulas, References & Errors',
  'U4-ST3': 'Built-in Functions & Dates',
  'U4-ST4': 'Charts, Sort & Validation',
  'U4-ST5': 'Pivot, Protect & Calc',
  'U5-ST1': 'Slide Basics & Slide Master',
  'U5-ST2': 'Draw/Ink, SmartArt & Media',
  'U5-ST3': 'Transitions, Animation & Show',
  'U5-ST4': 'Package, Print & Impress',
  'U6-ST1': 'e-Office Intro, Inbox & Roles',
  'U6-ST2': 'Receipts, Files & Noting',
  'U6-ST3': 'Draft, e-Sign & Dispatch',
  'U6-ST4': 'Link, Park, Close & Search',
  'U7-ST1': 'Internet, HTTPS & Browsers',
  'U7-ST2': 'Email, CC/BCC & Netiquette',
  'U7-ST3': 'Google Docs & Office Gadgets',
  'U7-ST4': 'Web Crawlers & Basic HTML',
};

export function getSubtopicShortTitle(id: string, fallback: string): string {
  return SUBTOPIC_SHORT_TITLES[id] || fallback;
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

export interface VisualTheoryData {
  concepts: ConceptCard[];
  shortcuts: KeycapShortcut[];
  commands: CommandChip[];
  comparison: ComparisonBlock | null;
  cheatSheet: string[];
  quizTeaser: string;
  targetScore: number;
}

const ANALOGY_HOOKS: Record<string, string> = {
  'U1-ST1': 'Think of the IPO cycle like a mixer grinder: raw items in (Input), blend (Process), juice out (Output)!',
  'U1-ST2': 'RAM is your study desk (fast, cleared when you leave); SSD/HDD is your bookshelf (stays forever).',
  'U1-ST3': 'CPU = Brain, Motherboard = Nervous System, SMPS = Heart pumping steady power.',
  'U1-ST4': 'MICR reads bank cheques, OMR reads exam bubbles — never mix them up!',
  'U2-ST1': 'OS is like a school principal managing teachers (CPU), classrooms (RAM), and students (Apps).',
  'U2-ST2': 'Cold Boot = waking up from deep sleep. Warm Boot = refreshing your mind without sleeping.',
  'U2-ST3': 'Notepad is a plain sticky note; WordPad is a decorated greeting card.',
  'U2-ST4': 'Linux permissions are binary power: Read = 4, Write = 2, Execute = 1 (add them up!).',
  'U2-ST5': 'Remember the trio: `pwd` (Where am I?), `ls` (What is here?), `cd` (Move there!).',
  'U3-ST1': 'F12 = fast Save As shortcut in Word, Excel, AND PowerPoint.',
  'U3-ST2': 'Center is `Ctrl + E` (think "Middle/Even") because `Ctrl + C` is already Copy!',
  'U3-ST3': 'Foot = bottom of THIS page; End = very END of the whole document.',
  'U3-ST4': 'Mail Merge = wedding invite template + Excel guest list → instant personalized letters!',
  'U3-ST5': 'Track Changes = red pen edits a boss can Accept or Reject one by one.',
  'U4-ST1': 'Every Excel formula starts with `=` — forget `=` and Excel treats it as plain text.',
  'U4-ST2': 'Absolute `$A$1` locks the cell with dollar "anchors" when you drag a formula down.',
  'U5-ST1': 'Slide Master = dress code for the whole presentation — change once, updates everywhere!',
  'U6-ST1': 'NIC e-Office replaces physical paper bundles with searchable digital green/yellow files.',
  'U6-ST2': 'Green Note = official permanent record; Yellow Note = quick rough draft inside the file.',
  'U7-ST1': 'Think of HTTPS as a locked bank envelope vs HTTP as an open postcard.',
};

const COMPARISONS: Record<string, ComparisonBlock> = {
  'U1-ST2': {
    title: 'RAM vs ROM at a Glance',
    leftHeader: 'RAM (Primary)',
    rightHeader: 'ROM (Primary)',
    rows: [
      { left: 'Volatile (lost on power OFF)', right: 'Non-volatile (permanent)' },
      { left: 'Read & Write memory', right: 'Read-Only (stores BIOS)' },
      { left: 'Holds running apps/OS', right: 'Boots computer (POST)' },
    ],
  },
  'U1-ST4': {
    title: 'Impact vs Non-Impact Printers',
    leftHeader: 'Impact',
    rightHeader: 'Non-Impact',
    rows: [
      { left: 'Strikes ribbon (noisy)', right: 'No striking (quiet)' },
      { left: 'Dot Matrix, Line printer', right: 'Inkjet, Laser, Thermal' },
      { left: 'Carbon copy bills', right: 'Sharp office documents' },
    ],
  },
  'U2-ST2': {
    title: 'Cold Boot vs Warm Boot',
    leftHeader: 'Cold Boot',
    rightHeader: 'Warm Boot',
    rows: [
      { left: 'Power OFF → ON', right: 'Restart (Ctrl+Alt+Del)' },
      { left: 'Full hardware POST', right: 'Skips cold power check' },
    ],
  },
  'U2-ST3': {
    title: 'Notepad vs WordPad',
    leftHeader: 'Notepad',
    rightHeader: 'WordPad',
    rows: [
      { left: 'Plain text (.txt)', right: 'Rich formatted (.rtf)' },
      { left: 'No bold/color/images', right: 'Supports fonts & pictures' },
    ],
  },
  'U2-ST4': {
    title: 'Linux Octal Permission Quick Map',
    leftHeader: 'Octal Code',
    rightHeader: 'Access Rights',
    rows: [
      { left: '7 (4+2+1)', right: 'rwx (Read, Write, Exec)' },
      { left: '6 (4+2)', right: 'rw- (Read & Write)' },
      { left: '4 (4)', right: 'r-- (Read Only)' },
    ],
  },
  'U3-ST3': {
    title: 'Footnote vs Endnote',
    leftHeader: 'Footnote',
    rightHeader: 'Endnote',
    rows: [
      { left: 'Bottom of current page', right: 'End of document/section' },
      { left: 'Quick citations', right: 'Full chapter references' },
    ],
  },
  'U6-ST2': {
    title: 'Green Note vs Yellow Note (e-Office)',
    leftHeader: 'Green Note',
    rightHeader: 'Yellow Note',
    rows: [
      { left: 'Official, permanent record', right: 'Temporary working draft' },
      { left: 'Cannot be edited once sent', right: 'Editable before finalizing' },
    ],
  },
  'U7-ST2': {
    title: 'CC vs BCC in Email',
    leftHeader: 'CC (Carbon Copy)',
    rightHeader: 'BCC (Blind Carbon Copy)',
    rows: [
      { left: 'Recipients see each other', right: 'Hidden from other recipients' },
      { left: 'Open team updates', right: 'Privacy / bulk announcements' },
    ],
  },
};

function cleanBackticks(str: string): string {
  return str.replace(/`/g, '').trim();
}

function parseConceptCards(note: TheorySubtopicNote): ConceptCard[] {
  const cards: ConceptCard[] = [];
  const hook = ANALOGY_HOOKS[note.id];

  note.keyPoints.forEach((raw, idx) => {
    const cleaned = cleanBackticks(raw);
    const colonIdx = cleaned.indexOf(':');
    let term = '';
    let body = cleaned;

    if (colonIdx > 1 && colonIdx <= 44) {
      term = cleaned.slice(0, colonIdx).trim();
      body = cleaned.slice(colonIdx + 1).trim();
    } else {
      const words = cleaned.split(' ');
      const shortTerm = words.slice(0, 3).join(' ').replace(/[.,;]+$/, '');
      term = shortTerm.length > 2 ? shortTerm : `Key Idea ${idx + 1}`;
    }

    // Automatically split any "•"-separated multi-item concept into stacked one-by-one items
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
  const rawList = note.keyPoints.slice(0, 3);
  for (const pt of rawList) {
    const cleaned = cleanBackticks(pt);
    const short = cleaned.length > 68 ? `${cleaned.slice(0, 65).trim()}…` : cleaned;
    items.push(short);
  }
  return items;
}

function buildQuizTeaser(note: TheorySubtopicNote): string {
  const shortTitle = note.title.split(',')[0].split('&')[0].trim();
  const unitTag = note.unit === 6 ? 'NIC e-Office' : note.unit === 2 ? 'OS & Linux' : shortTitle;
  const hooks = [
    `Think you’ve got ${unitTag} locked in? 30 exam-style questions are waiting — 70% of students slip on the tricky options here.`,
    `Quick reality check: can you score 24+/30 on ${unitTag} without peeking back? Let’s find out!`,
    `Reading builds memory — quizzing builds marks! Test your ${unitTag} speed & accuracy right now.`,
  ];
  return hooks[note.unit % hooks.length];
}

export function buildVisualTheoryData(note: TheorySubtopicNote): VisualTheoryData {
  return {
    concepts: parseConceptCards(note),
    shortcuts: parseShortcuts(note.shortcuts),
    commands: parseLinuxCommands(note),
    comparison: COMPARISONS[note.id] ?? null,
    cheatSheet: buildCheatSheet(note),
    quizTeaser: buildQuizTeaser(note),
    targetScore: 24,
  };
}
