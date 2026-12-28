/**
 * 68 high-yield DoTE COA (June 2025 Pattern) keyboard & CLI shortcuts across Units 1–7,
 * comparing MS Office / Windows vs LibreOffice / OpenOffice / Ubuntu Linux.
 *
 * Freemium rule:
 * - First 15 shortcuts (`isFree: true`) are unlocked for every student.
 * - Remaining shortcuts unlock for `quiz`, `theory_quiz_combo`, or `complete_pass` owners.
 */
import type { UnlockedModules } from '../types/coa';

export type ShortcutCategory =
  | 'Windows/Linux'
  | 'Word/Writer'
  | 'Excel/Calc'
  | 'PPT/Impress'
  | 'e-Office/Web';

export type ShortcutFilter = 'All' | ShortcutCategory;

export const SHORTCUT_FILTERS: ShortcutFilter[] = [
  'All',
  'Windows/Linux',
  'Word/Writer',
  'Excel/Calc',
  'PPT/Impress',
  'e-Office/Web',
];

export interface ShortcutFlashcard {
  id: string;
  unit: number;
  category: ShortcutCategory;
  action: string;
  msKeys: string;
  loKeys: string;
  examTip: string;
  isFree: boolean;
}

export type ShortcutReviewStatus = 'got_it' | 'practice';

export const SHORTCUT_PROGRESS_STORAGE_KEY = 'coa_shortcut_flashcards_v1';

export function isShortcutUnlocked(
  card: Pick<ShortcutFlashcard, 'isFree'>,
  unlocked?: UnlockedModules,
): boolean {
  if (card.isFree) return true;
  return Boolean(
    unlocked?.complete_pass ||
      unlocked?.theory_quiz_combo ||
      unlocked?.quiz,
  );
}

export function readShortcutProgress(): Record<string, ShortcutReviewStatus> {
  try {
    const raw = localStorage.getItem(SHORTCUT_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, ShortcutReviewStatus> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === 'got_it' || v === 'practice') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveShortcutProgress(map: Record<string, ShortcutReviewStatus>): void {
  try {
    localStorage.setItem(SHORTCUT_PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export const SHORTCUT_FLASHCARDS: ShortcutFlashcard[] = [
  // ================ FIRST 15: FREE STARTER PACK (High-Yield Core) ================
  {
    id: 'SC-01',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Copy selected item to Clipboard',
    msKeys: 'Ctrl + C',
    loKeys: 'Ctrl + C  (Terminal: Ctrl + Shift + C)',
    examTip: 'Inside Ubuntu Terminal, plain Ctrl + C stops a running command — use Ctrl + Shift + C to copy text.',
    isFree: true,
  },
  {
    id: 'SC-02',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Cut (move) selected item',
    msKeys: 'Ctrl + X',
    loKeys: 'Ctrl + X',
    examTip: 'Cut moves the item via Clipboard; original disappears only after Paste (or dims until pasted).',
    isFree: true,
  },
  {
    id: 'SC-03',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Paste from Clipboard',
    msKeys: 'Ctrl + V',
    loKeys: 'Ctrl + V  (Terminal: Ctrl + Shift + V)',
    examTip: 'Classic DoTE trap: Ctrl + V pastes; Ctrl + P opens Print!',
    isFree: true,
  },
  {
    id: 'SC-04',
    unit: 3,
    category: 'Word/Writer',
    action: 'Undo last action',
    msKeys: 'Ctrl + Z',
    loKeys: 'Ctrl + Z',
    examTip: 'Works identically in MS Office, LibreOffice, Windows Explorer, and browsers.',
    isFree: true,
  },
  {
    id: 'SC-05',
    unit: 3,
    category: 'Word/Writer',
    action: 'Redo / Repeat last undone action',
    msKeys: 'Ctrl + Y',
    loKeys: 'Ctrl + Y  (Shift + Ctrl + Z in some Linux apps)',
    examTip: 'Pair Ctrl + Z (Undo) with Ctrl + Y (Redo) — frequently tested together in Match questions.',
    isFree: true,
  },
  {
    id: 'SC-06',
    unit: 3,
    category: 'Word/Writer',
    action: 'Save current document',
    msKeys: 'Ctrl + S',
    loKeys: 'Ctrl + S',
    examTip: 'Saves changes silently to the existing filename; use Save As for a new copy/format.',
    isFree: true,
  },
  {
    id: 'SC-07',
    unit: 3,
    category: 'Word/Writer',
    action: 'Save As (new filename or format)',
    msKeys: 'F12',
    loKeys: 'Ctrl + Shift + S',
    examTip: 'Top exam trap! MS Office uses F12 for Save As; LibreOffice Writer/Calc/Impress uses Ctrl + Shift + S.',
    isFree: true,
  },
  {
    id: 'SC-08',
    unit: 3,
    category: 'Word/Writer',
    action: 'Center-align paragraph text',
    msKeys: 'Ctrl + E',
    loKeys: 'Ctrl + E',
    examTip: 'Center is Ctrl + E (NOT Ctrl + C, which is Copy!). Remember E = Equal margins on both sides.',
    isFree: true,
  },
  {
    id: 'SC-09',
    unit: 3,
    category: 'Word/Writer',
    action: 'Justify paragraph alignment',
    msKeys: 'Ctrl + J',
    loKeys: 'Ctrl + J',
    examTip: 'Aligns text cleanly along BOTH left and right margins — standard for TN G.O. and official letters.',
    isFree: true,
  },
  {
    id: 'SC-10',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Toggle Absolute / Mixed cell reference ($A$1)',
    msKeys: 'F4',
    loKeys: 'F4  (OpenOffice Calc: Shift + F4)',
    examTip: 'Cycles A1 → $A$1 → A$1 → $A1. OpenOffice Calc uses Shift + F4 — a very common PYQ!',
    isFree: true,
  },
  {
    id: 'SC-11',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Insert AutoSum (=SUM) automatically',
    msKeys: 'Alt + =',
    loKeys: 'Alt + =  (Sigma toolbar icon in OpenOffice)',
    examTip: 'Select the cell right below a column of numbers and press Alt + = to sum instantly.',
    isFree: true,
  },
  {
    id: 'SC-12',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Insert a New Slide in current deck',
    msKeys: 'Ctrl + M',
    loKeys: 'Ctrl + M  (or Slide → New Slide)',
    examTip: 'Guaranteed DoTE MCQ: Ctrl + M adds a NEW SLIDE; Ctrl + N creates a whole NEW PRESENTATION.',
    isFree: true,
  },
  {
    id: 'SC-13',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Start Slide Show from Slide 1',
    msKeys: 'F5',
    loKeys: 'F5',
    examTip: 'F5 starts from the beginning; Shift + F5 starts from the currently selected slide.',
    isFree: true,
  },
  {
    id: 'SC-14',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Delete permanently (skip Recycle Bin / Trash)',
    msKeys: 'Shift + Delete',
    loKeys: 'Shift + Delete  (CLI: rm file)',
    examTip: 'Files removed from USB drives or via Linux rm command also bypass Recycle Bin / Trash.',
    isFree: true,
  },
  {
    id: 'SC-15',
    unit: 7,
    category: 'e-Office/Web',
    action: 'Open Find search box in page or document',
    msKeys: 'Ctrl + F',
    loKeys: 'Ctrl + F',
    examTip: 'Works across Word, Writer, PDFs, Chrome, Firefox, and NIC e-Office File Search views.',
    isFree: true,
  },

  // ================ WINDOWS / UBUNTU LINUX (Units 1–2) ================
  {
    id: 'SC-16',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Lock computer screen immediately',
    msKeys: 'Win + L',
    loKeys: 'Super + L  (or Ctrl + Alt + L)',
    examTip: 'Security habit tested in office administration questions — always lock PC when leaving desk.',
    isFree: false,
  },
  {
    id: 'SC-17',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Show / hide Desktop instantly',
    msKeys: 'Win + D',
    loKeys: 'Super + D  (or Ctrl + Alt + D)',
    examTip: 'Minimizes all open windows at once; pressing again restores them.',
    isFree: false,
  },
  {
    id: 'SC-18',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Open File Explorer / File Manager',
    msKeys: 'Win + E',
    loKeys: 'Activities / Super → Files  (no default Super + E)',
    examTip: 'Ubuntu GNOME does NOT bind Super + E to Files by default — press Super/Activities and open Files (or add a custom shortcut).',
    isFree: false,
  },
  {
    id: 'SC-19',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Open Task Manager / System Monitor',
    msKeys: 'Ctrl + Shift + Esc',
    loKeys: 'System Monitor  (gnome-system-monitor / CLI: top)',
    examTip: 'Ctrl + Shift + Esc opens Windows Task Manager directly. On Ubuntu GNOME, Ctrl + Alt + Del opens the Log Out / Power Off dialog — NOT System Monitor.',
    isFree: false,
  },
  {
    id: 'SC-20',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Switch between open applications',
    msKeys: 'Alt + Tab',
    loKeys: 'Alt + Tab  (or Super + Tab)',
    examTip: 'Hold Alt and press Tab repeatedly to cycle through active windows.',
    isFree: false,
  },
  {
    id: 'SC-21',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Close active window / shut down dialog',
    msKeys: 'Alt + F4',
    loKeys: 'Alt + F4  (or Ctrl + Q to quit app)',
    examTip: 'On an empty Desktop, Alt + F4 opens the Windows Shut Down dialog box.',
    isFree: false,
  },
  {
    id: 'SC-22',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Rename selected file or folder',
    msKeys: 'F2',
    loKeys: 'F2  (CLI: mv oldname newname)',
    examTip: 'F2 renames files in Explorer/Files AND edits active cells in Excel/Calc!',
    isFree: false,
  },
  {
    id: 'SC-23',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Capture screenshot snip of a region',
    msKeys: 'Win + Shift + S',
    loKeys: 'PrintScreen  (or Shift + PrtSc)',
    examTip: 'Windows Snipping Tool saves to Clipboard; Ubuntu PrintScreen opens Screenshot capture UI.',
    isFree: false,
  },
  {
    id: 'SC-24',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Open Clipboard History panel',
    msKeys: 'Win + V',
    loKeys: 'Clipboard app (e.g. CopyQ / GPaste)',
    examTip: 'Stores multiple previously copied items in Windows 10/11 once turned on.',
    isFree: false,
  },
  {
    id: 'SC-25',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Open Run command box',
    msKeys: 'Win + R',
    loKeys: 'Alt + F2  (Run a Command dialog)',
    examTip: 'Type winword, excel, calc, notepad, or cmd in Windows Run box to launch fast.',
    isFree: false,
  },
  {
    id: 'SC-26',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Open Terminal / Command Prompt quickly',
    msKeys: 'Win + R → cmd / wt',
    loKeys: 'Ctrl + Alt + T',
    examTip: 'Ctrl + Alt + T opens Ubuntu GNOME Terminal — staple shortcut in Practical Exam Lab!',
    isFree: false,
  },
  {
    id: 'SC-27',
    unit: 2,
    category: 'Windows/Linux',
    action: 'View current directory path (CLI)',
    msKeys: 'cd  (CMD) / pwd  (PowerShell)',
    loKeys: 'pwd',
    examTip: 'pwd stands for Print Working Directory — one of the 23 syllabus Linux commands.',
    isFree: false,
  },
  {
    id: 'SC-28',
    unit: 2,
    category: 'Windows/Linux',
    action: 'List all files including hidden files (CLI)',
    msKeys: 'dir /a',
    loKeys: 'ls -la',
    examTip: '-l gives long details (permissions, size); -a reveals hidden dot-files starting with .',
    isFree: false,
  },
  {
    id: 'SC-29',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Clear terminal screen (CLI)',
    msKeys: 'cls',
    loKeys: 'clear  (or Ctrl + L)',
    examTip: 'Remember: Windows CMD uses cls; Linux bash uses clear or Ctrl + L.',
    isFree: false,
  },
  {
    id: 'SC-30',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Change file permissions (CLI)',
    msKeys: 'icacls  (or File Properties → Security)',
    loKeys: 'chmod 755 file  (r=4, w=2, x=1)',
    examTip: 'Octal math favorite: 755 = rwxr-xr-x; 644 = rw-r--r--.',
    isFree: false,
  },
  {
    id: 'SC-31',
    unit: 2,
    category: 'Windows/Linux',
    action: 'Select All items in window / folder',
    msKeys: 'Ctrl + A',
    loKeys: 'Ctrl + A',
    examTip: 'Works inside Explorer, Word, Writer, Notepad, and browser pages.',
    isFree: false,
  },
  {
    id: 'SC-32',
    unit: 1,
    category: 'Windows/Linux',
    action: 'Open System Settings / Control Panel',
    msKeys: 'Win + I',
    loKeys: 'Super → Settings  (gnome-control-center)',
    examTip: 'Use Settings to manage Printers, Display resolution, Language (Tamil Unicode), and Users.',
    isFree: false,
  },

  // ================ WORD / WRITER (Unit 3) ================
  {
    id: 'SC-33',
    unit: 3,
    category: 'Word/Writer',
    action: 'Find and Replace text',
    msKeys: 'Ctrl + H',
    loKeys: 'Ctrl + H',
    examTip: 'Ctrl + F finds only; Ctrl + H opens Find & Replace directly.',
    isFree: false,
  },
  {
    id: 'SC-34',
    unit: 3,
    category: 'Word/Writer',
    action: 'Toggle Bold / Italic / Underline',
    msKeys: 'Ctrl + B  /  Ctrl + I  /  Ctrl + U',
    loKeys: 'Ctrl + B  /  Ctrl + I  /  Ctrl + U',
    examTip: 'Note: Ctrl + Shift + D applies Double Underline in MS Word (Ctrl + D in LibreOffice Writer).',
    isFree: false,
  },
  {
    id: 'SC-35',
    unit: 3,
    category: 'Word/Writer',
    action: 'Left-align / Right-align paragraph',
    msKeys: 'Ctrl + L  /  Ctrl + R',
    loKeys: 'Ctrl + L  /  Ctrl + R',
    examTip: 'Pair with Ctrl + E (Center) and Ctrl + J (Justify) — all four share the same keys in Word & Writer.',
    isFree: false,
  },
  {
    id: 'SC-36',
    unit: 3,
    category: 'Word/Writer',
    action: 'Set Single / Double / 1.5 line spacing',
    msKeys: 'Ctrl + 1  /  Ctrl + 2  /  Ctrl + 5',
    loKeys: 'Ctrl + 1  /  Ctrl + 2  /  Ctrl + 5',
    examTip: 'Watch the trap: 1.5 spacing is Ctrl + 5 (NOT Ctrl + 1.5!).',
    isFree: false,
  },
  {
    id: 'SC-37',
    unit: 3,
    category: 'Word/Writer',
    action: 'Insert manual Page Break',
    msKeys: 'Ctrl + Enter',
    loKeys: 'Ctrl + Enter',
    examTip: 'Never press Enter 20 times to start a new page — use Ctrl + Enter for clean layout!',
    isFree: false,
  },
  {
    id: 'SC-38',
    unit: 3,
    category: 'Word/Writer',
    action: 'Apply Subscript (H₂O)',
    msKeys: 'Ctrl + =',
    loKeys: 'Ctrl + Shift + B',
    examTip: 'Key difference! Word uses Ctrl + =; LibreOffice Writer uses Ctrl + Shift + B.',
    isFree: false,
  },
  {
    id: 'SC-39',
    unit: 3,
    category: 'Word/Writer',
    action: 'Apply Superscript (x²)',
    msKeys: 'Ctrl + Shift + +',
    loKeys: 'Ctrl + Shift + P',
    examTip: 'Key difference! Word uses Ctrl + Shift + +; Writer uses Ctrl + Shift + P.',
    isFree: false,
  },
  {
    id: 'SC-40',
    unit: 3,
    category: 'Word/Writer',
    action: 'Cycle text case (UPPER / lower / Title)',
    msKeys: 'Shift + F3',
    loKeys: 'Shift + F3',
    examTip: 'Select any heading and press Shift + F3 repeatedly to toggle uppercase, lowercase, and title case.',
    isFree: false,
  },
  {
    id: 'SC-41',
    unit: 3,
    category: 'Word/Writer',
    action: 'Run Spell Check & Grammar',
    msKeys: 'F7',
    loKeys: 'F7',
    examTip: 'Red wavy underline = spelling issue; Blue/Green wavy underline = grammar/style issue.',
    isFree: false,
  },
  {
    id: 'SC-42',
    unit: 3,
    category: 'Word/Writer',
    action: 'Open Thesaurus (synonyms/antonyms)',
    msKeys: 'Shift + F7',
    loKeys: 'Ctrl + F7',
    examTip: 'High-yield difference! Word = Shift + F7; LibreOffice Writer = Ctrl + F7.',
    isFree: false,
  },
  {
    id: 'SC-43',
    unit: 3,
    category: 'Word/Writer',
    action: 'Show / hide non-printing formatting marks (¶)',
    msKeys: 'Ctrl + Shift + *  (8)',
    loKeys: 'Ctrl + F10',
    examTip: 'Displays hidden spaces (·), tabs (→), and paragraph breaks (¶). Writer uses Ctrl + F10.',
    isFree: false,
  },
  {
    id: 'SC-44',
    unit: 3,
    category: 'Word/Writer',
    action: 'Insert Hyperlink',
    msKeys: 'Ctrl + K',
    loKeys: 'Ctrl + K',
    examTip: 'Links selected text to a URL, email address, file, or heading inside the document.',
    isFree: false,
  },
  {
    id: 'SC-45',
    unit: 3,
    category: 'Word/Writer',
    action: 'Toggle Track Changes (Review mode)',
    msKeys: 'Ctrl + Shift + E',
    loKeys: 'Edit → Track Changes → Record  (LO ≤7.2: Ctrl + Shift + C)',
    examTip: 'Word uses Ctrl + Shift + E. LibreOffice 7.3+ removed default Ctrl + Shift + C for Record Track Changes — use Edit → Track Changes → Record (legacy LO ≤7.2: Ctrl + Shift + C).',
    isFree: false,
  },
  {
    id: 'SC-46',
    unit: 3,
    category: 'Word/Writer',
    action: 'Open Styles / Navigator sidebar',
    msKeys: 'Ctrl + Alt + Shift + S  (Styles)',
    loKeys: 'F11 (Styles)  /  F5 (Navigator)',
    examTip: 'In LibreOffice Writer, F11 opens Styles panel and F5 opens Navigator (needed for Headings/TOC).',
    isFree: false,
  },
  {
    id: 'SC-47',
    unit: 3,
    category: 'Word/Writer',
    action: 'Increase / Decrease font size step by step',
    msKeys: 'Ctrl + ]  /  Ctrl + [',
    loKeys: 'Ctrl + ]  /  Ctrl + [',
    examTip: 'Adjusts font size by 1 pt cleanly without opening the Font dialog.',
    isFree: false,
  },
  {
    id: 'SC-48',
    unit: 3,
    category: 'Word/Writer',
    action: 'Open Print dialog',
    msKeys: 'Ctrl + P',
    loKeys: 'Ctrl + P',
    examTip: 'Use page ranges like 1,3-5 to print selective pages and save paper.',
    isFree: false,
  },

  // ================ EXCEL / CALC (Unit 4) ================
  {
    id: 'SC-49',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Edit active cell contents in place',
    msKeys: 'F2',
    loKeys: 'F2',
    examTip: 'Opens the cursor inside the active cell without erasing existing text or formulas.',
    isFree: false,
  },
  {
    id: 'SC-50',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Open Format Cells dialog box',
    msKeys: 'Ctrl + 1',
    loKeys: 'Ctrl + 1',
    examTip: 'Controls Number, Currency (INR / symbols), Date, Alignment, Font, Border, and Cell Protection (Locked).',
    isFree: false,
  },
  {
    id: 'SC-51',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Insert Today’s Date (static)',
    msKeys: 'Ctrl + ;',
    loKeys: 'Ctrl + ;',
    examTip: 'Ctrl + ; inserts a fixed date; =TODAY() updates automatically every day you open the file.',
    isFree: false,
  },
  {
    id: 'SC-52',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Insert Current Time (static)',
    msKeys: 'Ctrl + Shift + ;',
    loKeys: 'Ctrl + Shift + ;',
    examTip: 'Note the difference vs =NOW(), which returns both live date and time.',
    isFree: false,
  },
  {
    id: 'SC-53',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Toggle AutoFilter dropdown arrows',
    msKeys: 'Ctrl + Shift + L',
    loKeys: 'Ctrl + Shift + L',
    examTip: 'AutoFilter hides non-matching rows without deleting any data.',
    isFree: false,
  },
  {
    id: 'SC-54',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Show / hide all formulas on worksheet',
    msKeys: 'Ctrl + `  (grave accent)',
    loKeys: 'Ctrl + `  (View → Show Formula)',
    examTip: 'Press the key left of 1 (`) with Ctrl to inspect every formula in the sheet at once.',
    isFree: false,
  },
  {
    id: 'SC-55',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Open Function Wizard / Insert Function',
    msKeys: 'Shift + F3',
    loKeys: 'Ctrl + F2',
    examTip: 'Classic MS vs OpenOffice comparison: Excel = Shift + F3; Calc = Ctrl + F2.',
    isFree: false,
  },
  {
    id: 'SC-56',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Start a new line inside the same cell',
    msKeys: 'Alt + Enter',
    loKeys: 'Ctrl + Enter',
    examTip: 'Big trap! Excel uses Alt + Enter for line break inside a cell; LibreOffice Calc uses Ctrl + Enter.',
    isFree: false,
  },
  {
    id: 'SC-57',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Jump to edge of current data region',
    msKeys: 'Ctrl + Arrow key',
    loKeys: 'Ctrl + Arrow key',
    examTip: 'Add Shift (Ctrl + Shift + Arrow) to select the whole column/row of data fast.',
    isFree: false,
  },
  {
    id: 'SC-58',
    unit: 4,
    category: 'Excel/Calc',
    action: 'Create instant Chart on new sheet',
    msKeys: 'F11  (Alt + F1 embedded chart)',
    loKeys: 'Insert → Chart (toolbar wizard)',
    examTip: 'Use Column chart to compare items, Line for trends, and Pie for parts of 100%.',
    isFree: false,
  },

  // ================ POWERPOINT / IMPRESS (Unit 5) ================
  {
    id: 'SC-59',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Start Slide Show from Current Slide',
    msKeys: 'Shift + F5',
    loKeys: 'Shift + F5',
    examTip: 'Saves time during editing/testing when you only want to preview Slide 7 instead of Slide 1.',
    isFree: false,
  },
  {
    id: 'SC-60',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Blank screen Black / White during Slide Show',
    msKeys: 'B  (Black)  /  W  (White)',
    loKeys: 'B  (Black)  /  W  (White)',
    examTip: 'Pauses audience focus on the speaker without ending the presentation. Press again to resume.',
    isFree: false,
  },
  {
    id: 'SC-61',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Duplicate selected slide or object',
    msKeys: 'Ctrl + D',
    loKeys: 'Shift + F3  (Duplicate object) / Slide → Duplicate',
    examTip: 'In PowerPoint, Ctrl + D clones the selected shape or slide with identical formatting.',
    isFree: false,
  },
  {
    id: 'SC-62',
    unit: 5,
    category: 'PPT/Impress',
    action: 'End active Slide Show',
    msKeys: 'Esc',
    loKeys: 'Esc',
    examTip: 'Returns straight back to Normal editing view immediately.',
    isFree: false,
  },
  {
    id: 'SC-63',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Create a brand-new blank Presentation',
    msKeys: 'Ctrl + N',
    loKeys: 'Ctrl + N',
    examTip: 'Compare with Ctrl + M (adds a new slide inside the SAME deck!).',
    isFree: false,
  },
  {
    id: 'SC-64',
    unit: 5,
    category: 'PPT/Impress',
    action: 'Group selected shapes into one object',
    msKeys: 'Ctrl + G',
    loKeys: 'Ctrl + Shift + G',
    examTip: 'Ungroup in PowerPoint is Ctrl + Shift + G; in Impress it is Ctrl + Alt + Shift + G.',
    isFree: false,
  },

  // ================ e-OFFICE / WEB / GOOGLE (Units 6–7) ================
  {
    id: 'SC-65',
    unit: 7,
    category: 'e-Office/Web',
    action: 'Open new browser tab (e.g. e-Office portal)',
    msKeys: 'Ctrl + T',
    loKeys: 'Ctrl + T',
    examTip: 'Reopen an accidentally closed tab with Ctrl + Shift + T!',
    isFree: false,
  },
  {
    id: 'SC-66',
    unit: 7,
    category: 'e-Office/Web',
    action: 'Jump to browser address bar (enter URL)',
    msKeys: 'Ctrl + L  (or Alt + D / F6)',
    loKeys: 'Ctrl + L',
    examTip: 'Check for https:// and the padlock icon before logging into NIC e-Office or e-mail.',
    isFree: false,
  },
  {
    id: 'SC-67',
    unit: 7,
    category: 'e-Office/Web',
    action: 'Hard refresh web page (bypass cache)',
    msKeys: 'Ctrl + F5  (or Ctrl + Shift + R)',
    loKeys: 'Ctrl + Shift + R',
    examTip: 'Useful in NIC e-Office v7.0 and Google Workspace when notification counters look stale.',
    isFree: false,
  },
  {
    id: 'SC-68',
    unit: 6,
    category: 'e-Office/Web',
    action: 'Open browser Private / Incognito window',
    msKeys: 'Ctrl + Shift + N  (Chrome/Edge)',
    loKeys: 'Ctrl + Shift + P  (Firefox)',
    examTip: 'Does not save local browsing history or cookies — always use on shared office PCs when checking mail.',
    isFree: false,
  },
];

export const TOTAL_SHORTCUT_COUNT = SHORTCUT_FLASHCARDS.length;
export const FREE_SHORTCUT_COUNT = SHORTCUT_FLASHCARDS.filter((c) => c.isFree).length;
