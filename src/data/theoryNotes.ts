/**
 * High-Yield Theory & Revision Notes for all 31 TN DoTE COA (June 2025 Pattern) subtopics.
 * Strictly excludes MS Access / OpenOffice Base; grounded in MS Office, OpenOffice/LibreOffice/WPS,
 * all 23 syllabus Linux commands, and NIC e-Office v7.0 terminology.
 */

export interface TheorySubtopicNote {
  id: string;
  unit: number;
  title: string;
  readMinutes: number;
  keyPoints: string[];
  shortcuts?: string[];
  examTip: string;
}

export const THEORY_NOTES: TheorySubtopicNote[] = [
  // ================= UNIT 1: BASICS OF COMPUTER =================
  {
    id: 'U1-ST1',
    unit: 1,
    title: 'Introduction, Generations, Characteristics & Types of Computers',
    readMinutes: 3,
    keyPoints: [
      'Computer follows the IPO (Input → Process → Output) cycle, plus Storage.',
      '5 Generations: 1st Vacuum Tubes (ENIAC, UNIVAC) • 2nd Transistors • 3rd Integrated Circuits (IC) • 4th Microprocessors (VLSI — Very Large Scale Integration) • 5th AI (Artificial Intelligence) / ULSI (Ultra Large Scale Integration).',
      'Core characteristics: Speed, Accuracy (GIGO = Garbage In, Garbage Out), Diligence, Versatility, Storage. Limitations: Zero IQ (Intelligence Quotient), no feelings.',
      'Types by size: Supercomputer (Param, weather/research) > Mainframe (banking) > Minicomputer > Microcomputer (PC/Laptop/Tablet).',
      'Types by signal: Analog (continuous), Digital (binary 0/1), Hybrid (ICU monitors, petrol pumps).',
    ],
    examTip: 'Often asked in Match-the-Following: pair 1st–5th generations with Vacuum Tubes, Transistors, IC, VLSI/Microprocessor, and ULSI/AI.',
  },
  {
    id: 'U1-ST2',
    unit: 1,
    title: 'Memory Units, Primary & Secondary Storage',
    readMinutes: 3,
    keyPoints: [
      'Hierarchy: 1 Bit (0 or 1) → 4 Bits = 1 Nibble → 8 Bits = 1 Byte → 1024 B = 1 KB → 1024 KB = 1 MB → 1024 MB = 1 GB → 1024 GB = 1 TB → 1024 TB = 1 PB.',
      'Primary Memory: RAM (Random Access Memory — volatile, read/write; SRAM = Static RAM Cache, DRAM = Dynamic RAM main memory) & ROM (Read-Only Memory — non-volatile, stores BIOS/POST; PROM, EPROM, EEPROM).',
      'Cache Memory sits between CPU and RAM for fastest repeated instruction access; Registers sit inside the CPU (fastest overall).',
      'Secondary Storage (non-volatile): HDD (Hard Disk Drive — magnetic), SSD (Solid State Drive — flash, faster, no moving parts), Optical (CD 700 MB, DVD 4.7 GB, Blu-ray 25–50 GB), USB Pen Drive.',
    ],
    examTip: 'Speed order fastest → slowest: Registers > Cache > RAM > SSD > HDD > Optical. Two-Statement Qs love testing volatile (RAM) vs non-volatile (ROM).',
  },
  {
    id: 'U1-ST3',
    unit: 1,
    title: 'CPU & Internal System Components',
    readMinutes: 3,
    keyPoints: [
      'CPU (Central Processing Unit) = ALU (Arithmetic & Logic Unit) + CU (Control Unit) + Registers.',
      'Motherboard connects CPU, RAM, chipset, expansion slots, CMOS battery (keeps BIOS date/time), and power connector.',
      'SMPS (Switched Mode Power Supply) converts AC mains to regulated DC power (+3.3V, +5V, +12V).',
      'System Buses: Data Bus (bidirectional), Address Bus (unidirectional CPU → RAM), Control Bus (timing/read/write signals).',
      'Software types: System Software (OS, drivers, utilities), Application Software (Word, Excel, browsers), Firmware (BIOS in ROM).',
    ],
    examTip: 'Remember: Address Bus is unidirectional while Data Bus is bidirectional — a frequent True/False and Two-Statement exam favorite.',
  },
  {
    id: 'U1-ST4',
    unit: 1,
    title: 'Input/Output Devices, Ports & Installation',
    readMinutes: 3,
    keyPoints: [
      'Input devices: Keyboard, Mouse, Scanner, MICR (Magnetic Ink Character Recognition — bank cheques), OCR (Optical Character Recognition — printed text), OMR (Optical Mark Recognition — exam sheets), BCR (Barcode Reader), Touch Screen (both I/O).',
      'Output devices: Monitor (LCD/LED/OLED), Printers — Impact (Dot Matrix, Line) vs Non-Impact (Inkjet, Laser, Thermal), Plotter (CAD — Computer-Aided Design maps), Speaker.',
      'Key Ports: USB (Universal Serial Bus, Type-A/C, plug-and-play), HDMI (High-Definition Multimedia Interface — digital audio + video), VGA (Video Graphics Array — analog video only, 15-pin), RJ-45 (Ethernet LAN — Local Area Network).',
      'Driver software enables the OS to communicate with newly attached hardware; Plug-and-Play auto-detects devices.',
    ],
    examTip: 'Remember MICR = cheques, OMR = bubble sheets, OCR = editable text from scan, Plotter = large engineering/CAD drawings.',
  },

  // ================= UNIT 2: OPERATING SYSTEMS =================
  {
    id: 'U2-ST1',
    unit: 2,
    title: 'OS Definition, Functions & Types',
    readMinutes: 3,
    keyPoints: [
      'OS (Operating System) is system software managing hardware and providing a user interface (CLI = Command-Line Interface or GUI = Graphical User Interface).',
      'Core functions: Process, Memory, File, Device/I-O, Security, and Network management.',
      'Types: Batch, Time-Sharing, Real-Time (RTOS — aircraft/medical), Distributed, Network, Embedded, Single-user vs Multi-user.',
      'Mobile OS (June 2025 syllabus): Android (Linux kernel, Google) & iOS (Apple). Cloud-based OS: ChromeOS / browser-centric environments relying on cloud apps & storage.',
    ],
    examTip: 'Know the difference between Open-Source OS (Linux/Ubuntu) and Proprietary OS (Windows, macOS, iOS).',
  },
  {
    id: 'U2-ST2',
    unit: 2,
    title: 'Windows Administration, Booting, Desktop & GUI',
    readMinutes: 3,
    keyPoints: [
      'Cold Boot (power OFF → ON) vs Warm Boot (Restart without turning off power).',
      'Boot sequence: Power On → POST (Power-On Self-Test) → BIOS/UEFI → Bootloader → OS Kernel → Login/Desktop.',
      'Desktop elements: Icons, Taskbar, Start Menu, Notification Area (System Tray), Recycle Bin (soft delete; Shift+Del = permanent delete).',
      'Windows Administration: Control Panel / Settings, User Accounts (Admin vs Standard), Task Manager, Disk Cleanup, Defragment & Optimize.',
    ],
    shortcuts: ['Win + D: Show Desktop', 'Win + L: Lock PC', 'Win + E: File Explorer', 'Ctrl + Shift + Esc: Task Manager', 'Shift + Delete: Permanent Delete'],
    examTip: 'Files deleted from USB/pen drive bypass the Recycle Bin and are deleted permanently.',
  },
  {
    id: 'U2-ST3',
    unit: 2,
    title: 'Window Parts, Menus, Accessories & Shortcuts',
    readMinutes: 2,
    keyPoints: [
      'Standard Window parts: Title Bar, Minimize/Maximize/Restore/Close buttons, Menu/Ribbon Bar, Scroll Bars, Status Bar.',
      'Built-in Accessories: Notepad (.txt plain text), WordPad (.rtf rich text), Paint (bitmap images), Calculator, Snipping Tool, Character Map.',
      'Clipboard stores copied/cut data temporarily; Win + V opens Clipboard History in Windows 10/11.',
    ],
    shortcuts: ['Alt + Tab: Switch apps', 'Alt + F4: Close window', 'F2: Rename file', 'Ctrl + Z / Y: Undo / Redo', 'Win + Shift + S: Screenshot snip'],
    examTip: 'Note the distinction: Notepad saves plain text (.txt); WordPad supports formatting (.rtf).',
  },
  {
    id: 'U2-ST4',
    unit: 2,
    title: 'Linux Introduction, Features, Architecture & Administration',
    readMinutes: 3,
    keyPoints: [
      'Linux is free, open-source, multi-user, multitasking, portable, and case-sensitive (file.txt ≠ File.txt).',
      'Architecture (inner → outer): Hardware → Kernel (core resource manager) → Shell (command interpreter: bash/sh) → Utilities/Apps → User.',
      'Root user (`/` top of filesystem tree; `root` superuser UID 0; `sudo` runs commands with admin privilege).',
      'Key directories: `/home` (user files), `/etc` (configs), `/bin` (essential commands), `/var` (logs), `/tmp` (temporary).',
      'Permissions: Read (r=4), Write (w=2), Execute (x=1) for Owner (u), Group (g), Others (o). Example: `chmod 755` = rwxr-xr-x.',
    ],
    examTip: 'Expect Linux permission octal math: r=4, w=2, x=1 (e.g., 644 = rw-r--r--, 777 = rwxrwxrwx).',
  },
  {
    id: 'U2-ST5',
    unit: 2,
    title: 'Linux Commands & Utilities (All 23 Syllabus Commands)',
    readMinutes: 4,
    keyPoints: [
      'Navigation & Listing: `pwd` (present working dir), `cd` (change dir), `ls` (list files; `-l` long, `-a` hidden).',
      'File & Dir ops: `mkdir` (make dir), `rmdir` (remove empty dir), `touch` (empty file/timestamp), `cp` (copy), `mv` (move/rename), `rm` (remove; `-r` recursive).',
      'Viewing & Text: `cat` (display/concat), `more`/`less` (paged view), `head` (first 10 lines), `tail` (last 10 lines), `wc` (lines/words/chars), `grep` (search pattern), `sort` (sort lines), `cut` (extract columns).',
      'System, Help & Admin: `man` (manual), `echo` (print text), `date` (system date/time), `cal` (calendar), `who`/`whoami` (logged users), `chmod` (change permissions), `clear` (clear screen), `sudo` (admin run).',
    ],
    examTip: 'Match-the-Following heavily tests `pwd`, `ls`, `mkdir`, `cp`, `mv`, `rm`, `cat`, `grep`, `chmod`, `wc`, `head`, `tail`, and `man`.',
  },

  // ================= UNIT 3: WORD PROCESSING =================
  {
    id: 'U3-ST1',
    unit: 3,
    title: 'Working with Documents, Editing & Shortcuts',
    readMinutes: 2,
    keyPoints: [
      'MS Word default file extension: `.docx` (older Word 97–2003: `.doc`); Template: `.dotx`.',
      'Insert vs Overtype mode; Undo (`Ctrl+Z`) & Redo (`Ctrl+Y`); Find (`Ctrl+F`) & Replace (`Ctrl+H`).',
      'Selection tricks: Double-click = word, Triple-click = paragraph, Ctrl+Click = sentence.',
    ],
    shortcuts: ['Ctrl + N / O / S: New / Open / Save', 'F12: Save As', 'Ctrl + A / C / X / V: All / Copy / Cut / Paste', 'Ctrl + G: Go To', 'Ctrl + F / H: Find / Replace'],
    examTip: 'Remember `F12` opens Save As directly in MS Word, Excel, and PowerPoint.',
  },
  {
    id: 'U3-ST2',
    unit: 3,
    title: 'Text, Paragraph & Page Formatting',
    readMinutes: 3,
    keyPoints: [
      'Font formatting: Bold, Italic, Underline, Strikethrough, Subscript (H₂O: `Ctrl+=`), Superscript (x²: `Ctrl+Shift++`), Change Case (`Shift+F3`).',
      'Paragraph alignment: Left (`Ctrl+L`), Center (`Ctrl+E`), Right (`Ctrl+R`), Justify (`Ctrl+J`). Line spacing: Single (`Ctrl+1`), Double (`Ctrl+2`), 1.5 (`Ctrl+5`).',
      'Format Painter copies formatting (double-click to apply multiple times).',
      'Page Setup: Orientation (Portrait/Landscape), Margins, Paper Size (A4 default 210×297 mm), Columns, Header/Footer, Page Break (`Ctrl+Enter`).',
    ],
    shortcuts: ['Ctrl + B / I / U: Bold / Italic / Underline', 'Ctrl + E / J: Center / Justify', 'Ctrl + ]: Increase Font', 'Shift + F3: Toggle Case', 'Ctrl + Enter: Page Break'],
    examTip: 'Center alignment is `Ctrl+E` (NOT Ctrl+C!). Justify is `Ctrl+J`.',
  },
  {
    id: 'U3-ST3',
    unit: 3,
    title: 'Tables, Graphics, TOC, Master Documents & Web Pages',
    readMinutes: 3,
    keyPoints: [
      'Tables: Merge/Split cells, Repeat header rows, Sort data, basic formula (`=SUM(ABOVE)`). Tab moves to next cell (adds new row at end).',
      'Graphics: Pictures, Shapes, Icons, SmartArt, WordArt, Text Box, Drop Cap (large decorative first letter).',
      'Table of Contents (TOC) requires applying Heading Styles (`Heading 1`, `Heading 2`) first; auto-updates page numbers.',
      'Footnotes appear at the bottom of the page; Endnotes appear at the end of the document/section.',
      'Master Document combines multiple Subdocuments; Save as `.html`/`.htm` creates a Web Page.',
    ],
    examTip: 'TOC cannot auto-generate entries unless Heading styles are applied to section titles.',
  },
  {
    id: 'U3-ST4',
    unit: 3,
    title: 'Tools, Mail Merge, Track Changes, Security & Printing',
    readMinutes: 3,
    keyPoints: [
      'Spell Check & Grammar (`F7`); Thesaurus (`Shift+F7`); Word Count shows words, characters, paragraphs, lines.',
      'Mail Merge combines 3 items: Main Document (letter/label) + Data Source (Excel/CSV/recipient list) + Merge Fields → Merged Output.',
      'Track Changes records insertions/deletions for review (`Accept`/`Reject`); Comments add side notes without altering text.',
      'Security: Protect Document with Password, Restrict Editing, Digital Signature (verifies authenticity & integrity).',
      'Print (`Ctrl+P`): choose copies, duplex, page range (e.g., `1,3-5`), orientation, scaling.',
    ],
    shortcuts: ['F7: Spell & Grammar', 'Shift + F7: Thesaurus', 'Ctrl + P: Print', 'Ctrl + K: Insert Hyperlink', 'Ctrl + Shift + E: Track Changes'],
    examTip: 'DoTE loves asking `F7` (Spelling) vs `Shift+F7` (Thesaurus) and the Mail Merge components.',
  },
  {
    id: 'U3-ST5',
    unit: 3,
    title: 'OpenOffice / LibreOffice / WPS Writer Equivalents',
    readMinutes: 3,
    keyPoints: [
      'OpenOffice / LibreOffice Writer default extension: `.odt` (OpenDocument Text); Template: `.ott`. WPS Writer uses `.wps` / `.docx`.',
      'Writer Navigator (`F5`) jumps across headings, tables, and graphics; Stylist / Styles (`F11`) manages styles.',
      'Equivalent features: Mail Merge Wizard (Tools → Mail Merge Wizard), Track Changes (`Edit → Track Changes`), Export Directly as PDF.',
      'Non-printing formatting marks toggle: `Ctrl+F10` in Writer (vs `Ctrl+Shift+*` in MS Word).',
    ],
    examTip: 'Memorize ODF extensions: Writer = `.odt`, Calc = `.ods`, Impress = `.odp`.',
  },

  // ================= UNIT 4: SPREADSHEETS =================
  {
    id: 'U4-ST1',
    unit: 4,
    title: 'Spreadsheet Basics, Addressing & Data Entry',
    readMinutes: 3,
    keyPoints: [
      'MS Excel extension: `.xlsx` (macro-enabled `.xlsm`, older `.xls`). Workbook contains Worksheets (rows numbered 1..1,048,576; columns A..XFD = 16,384).',
      'Cell addressing: Relative (`A1`, changes when copied), Absolute (`$A$1`, stays fixed), Mixed (`$A1` or `A$1`). Press `F4` to toggle `$`!',
      'AutoFill handle drags sequences (Mon/Tue, Jan/Feb, 1,2,3) and copies formulas.',
      'Text aligns Left by default; Numbers, Dates & Times align Right by default.',
    ],
    shortcuts: ['F2: Edit active cell', 'F4: Toggle Absolute ($)', 'Ctrl + ;: Today’s Date', 'Ctrl + Shift + ;: Current Time', 'Ctrl + Arrow: Jump data edge'],
    examTip: 'Remember: `=` starts every formula. Numbers align RIGHT, text aligns LEFT by default.',
  },
  {
    id: 'U4-ST2',
    unit: 4,
    title: 'Formulas, Functions & Error Handling',
    readMinutes: 3,
    keyPoints: [
      'Math/Stats: `SUM()`, `AVERAGE()`, `COUNT()` (numbers only), `COUNTA()` (non-empty), `COUNTIF()`, `MAX()`, `MIN()`, `ROUND()`.',
      'Logical: `IF(condition, true_val, false_val)`, `AND()`, `OR()`, `NOT()`.',
      'Text: `CONCAT()`, `LEN()`, `LEFT()`, `RIGHT()`, `MID()`, `UPPER()`, `LOWER()`, `TRIM()`.',
      'Lookup: `VLOOKUP(key, table, col_idx, FALSE)` (vertical), `HLOOKUP()` (horizontal).',
      'Common Errors: `#DIV/0!` (divide by 0), `#NAME?` (typo in function), `#VALUE!` (wrong data type), `#REF!` (deleted cell ref), `#N/A` (lookup not found), `#####` (column too narrow).',
    ],
    examTip: '`#####` is NOT a formula error — it simply means widen the column!',
  },
  {
    id: 'U4-ST3',
    unit: 4,
    title: 'Formatting, Layout, Hiding/Locking & Security',
    readMinutes: 2,
    keyPoints: [
      'Number formats: General, Currency (₹), Percentage (%), Date, Scientific, Custom.',
      'Conditional Formatting highlights cells automatically based on rules (color scales, > values, duplicates).',
      'Freeze Panes keeps header rows/columns visible while scrolling large tables.',
      'Hide/Unhide rows, columns, or sheets; Protect Sheet (locks cells marked Locked) & Protect Workbook (locks sheet structure).',
    ],
    shortcuts: ['Ctrl + 1: Format Cells dialog', 'Alt + =: AutoSum', 'Ctrl + Shift + L: Toggle Filter', 'Ctrl + `: Show Formulas', 'Alt + Enter: New line in cell'],
    examTip: 'Remember `Ctrl + 1` opens Format Cells (and `Alt + =` inserts AutoSum instantly).',
  },
  {
    id: 'U4-ST4',
    unit: 4,
    title: 'Sorting, Filtering, Validation, Charts, Pivot Tables & Tools',
    readMinutes: 3,
    keyPoints: [
      'Sort (A–Z / Z–A, multi-level sort); AutoFilter hides non-matching rows without deleting data.',
      'Data Validation restricts cell inputs (e.g., drop-down list, whole numbers 1–100, date limits, custom alert messages).',
      'Charts: Column/Bar (comparisons), Line (trends over time), Pie (parts of a whole — 1 series), Scatter/XY (correlations).',
      'Pivot Table summarizes huge datasets dynamically via drag-and-drop Rows, Columns, Values, and Filters.',
      'What-If Tools: Goal Seek (find input for desired output), Consolidate (combine ranges from multiple sheets).',
    ],
    examTip: 'Use Pie chart for a single data series summing to 100%, Line chart for trends over time.',
  },
  {
    id: 'U4-ST5',
    unit: 4,
    title: 'OpenOffice / LibreOffice / WPS Calc Equivalents',
    readMinutes: 2,
    keyPoints: [
      'OpenOffice / LibreOffice Calc default extension: `.ods` (OpenDocument Spreadsheet); Template: `.ots`.',
      'Argument separator in Calc formulas is semicolon `;` (e.g., `=SUM(A1;B1)`) — LibreOffice also accepts commas in some locales.',
      'Pivot Table in OpenOffice Calc is also called DataPilot (`Data → Pivot Table / DataPilot`).',
      'Function Wizard opens with `Ctrl+F2` in Calc (vs `Shift+F3` in MS Excel).',
    ],
    examTip: 'Remember: OpenOffice Calc = `.ods`, semicolon `;` separator in formulas, DataPilot = Pivot Table.',
  },

  // ================= UNIT 5: PRESENTATIONS =================
  {
    id: 'U5-ST1',
    unit: 5,
    title: 'Creating, Formatting Slides, Layouts & Master',
    readMinutes: 2,
    keyPoints: [
      'MS PowerPoint default extension: `.pptx` (Show-only: `.ppsx`, Template: `.potx`).',
      'Views: Normal (editing), Slide Sorter (reordering thumbnails), Reading View, Slide Show (`F5` start, `Shift+F5` current slide).',
      'Slide Master controls consistent fonts, logo, footer, colors, and background across ALL slides from one place.',
      'Layouts: Title Slide, Title and Content, Two Content, Comparison, Blank.',
    ],
    shortcuts: ['Ctrl + M: New Slide', 'F5: Start Slide Show', 'Shift + F5: From Current Slide', 'B / W: Black / White Screen', 'Esc: End Slide Show'],
    examTip: 'Classic exam trap: `Ctrl + M` inserts a NEW SLIDE (`Ctrl + N` creates a new presentation!).',
  },
  {
    id: 'U5-ST2',
    unit: 5,
    title: 'Graphics, SmartArt, Draw/Ink Tools & Media',
    readMinutes: 3,
    keyPoints: [
      'SmartArt creates diagrams (List, Process, Cycle, Hierarchy, Pyramid, Matrix).',
      'Draw / Ink Tools (June 2025 syllabus!): Pen Tool, Highlighter, Eraser, Lasso Select (select handwritten strokes), and Ink to Shape (auto-converts rough drawings to crisp shapes).',
      'Media: Insert Audio/Video → Trim Video (cuts start/end clips), Playback options (Automatically vs On Click, Loop).',
      'Hyperlinks & Action Buttons navigate to slides, files, or web URLs during presentations.',
    ],
    examTip: 'Pay special attention to June 2025 additions: `Ink to Shape`, `Lasso Select`, `Pen Tool`, and `Trim Video`.',
  },
  {
    id: 'U5-ST3',
    unit: 5,
    title: 'Animations, Transitions, Handouts & Packaging',
    readMinutes: 3,
    keyPoints: [
      'Slide Transition = effect BETWEEN slides (Fade, Push, Wipe, Morph).',
      'Animation = effect ON objects inside a slide (4 types: Entrance [green], Emphasis [yellow], Exit [red], Motion Paths).',
      'Handouts print multiple slides per page (1, 2, 3 [with note lines], 4, 6, 9); Speaker Notes appear only in Presenter View.',
      'Package Presentation for CD / Export copies slides + linked media into one portable folder.',
    ],
    examTip: 'Transition = slide-to-slide. Animation = object inside a slide (4 categories: Entrance, Emphasis, Exit, Motion Path).',
  },
  {
    id: 'U5-ST4',
    unit: 5,
    title: 'OpenOffice / LibreOffice / WPS Impress Equivalents',
    readMinutes: 2,
    keyPoints: [
      'OpenOffice / LibreOffice Impress default extension: `.odp` (OpenDocument Presentation); Template: `.otp`.',
      'Sidebar Deck houses Slide Transition, Animation, Master Slides, and Properties panels.',
      'Fontwork is the OpenOffice/LibreOffice equivalent of MS PowerPoint WordArt.',
      'Exports directly to PDF, SWF/HTML, or PPTX for sharing.',
    ],
    examTip: 'Impress = `.odp`, Fontwork = WordArt.',
  },

  // ================= UNIT 6: e-OFFICE APPLICATIONS (NEW) =================
  {
    id: 'U6-ST1',
    unit: 6,
    title: 'e-Office Introduction, User Roles, Access Control & UI',
    readMinutes: 3,
    keyPoints: [
      'NIC e-Office v7.0 (National Informatics Centre) is the Govt of India / TN digital workplace suite enabling paperless governance (Mission Mode Project under Digital India).',
      'RBAC (Role-Based Access Control): Users access files/actions strictly based on assigned Role/Post (Clerk, Section Officer, Under Secretary, Approver).',
      'Core UI elements: Dashboard, Inbox, Notification Counters (unread Receipts, Files, Alerts), User Profile, Quick Search / Advanced Search.',
      'Key benefits: Transparency, accountability, faster file movement, zero physical file loss, complete audit trail.',
    ],
    examTip: 'Focus on official NIC e-Office terms: RBAC, Dashboard, Inbox, Notification Counters, User Profile, Draft Approver, and e-Sign.',
  },
  {
    id: 'U6-ST2',
    unit: 6,
    title: 'Receipts, Tapals & File Creation',
    readMinutes: 3,
    keyPoints: [
      'Receipt / Tapal = incoming physical letter/dak scanned into PDF and entered via Browse & Diarise (Electronic vs Physical receipt).',
      'Mandatory metadata during diarisation: Subject, Category, Delivery Mode, Sender Details, Diary Date.',
      'Acknowledge sends receipt confirmation; Forward / Send moves receipt to the next officer.',
      'Put in a File attaches a Receipt into an existing File or a newly created Electronic File (File Number auto-generated per File Head/Subject/Year).',
    ],
    examTip: 'Know the lifecycle: Incoming Tapal → Scan & Diarise (Receipt) → Put in a File → Noting & Draft → Approval → Dispatch.',
  },
  {
    id: 'U6-ST3',
    unit: 6,
    title: 'Noting (Green/Yellow/Quick), Drafts, Templates & Referencing',
    readMinutes: 3,
    keyPoints: [
      'Green Note = official permanent note recorded inside a file (cannot be deleted once sent; shows officer timestamp & designation).',
      'Yellow Note = temporary / draft note used for internal editing & review before confirming into a Green Note.',
      'Quick Noting = pre-defined/rapid standard remarks (e.g., "Approved", "For perusal", "Discussed").',
      'Draft (DFA — Draft For Approval) = outgoing letter/G.O./order prepared from a Template for Approver review; can be edited until approved.',
      'Referencing links specific pages/receipts inside a file; Hashtags (`#tag`) categorize & retrieve files quickly.',
    ],
    examTip: 'Guaranteed exam favorite: Green Note (permanent official) vs Yellow Note (temporary/editable draft).',
  },
  {
    id: 'U6-ST4',
    unit: 6,
    title: 'Action, Signing, Approval, Dispatch & File Lifecycle',
    readMinutes: 3,
    keyPoints: [
      'Digital Signature / e-Sign (DSC = Digital Signature Certificate / Aadhaar e-Sign) legally authenticates an approved Draft.',
      'Dispatch sends the finalized signed communication via e-Mail, Speed Post, Registered Post, or Hand Delivery and marks it Dispatched.',
      'File Lifecycle Actions: Link (connect related files), Park (temporarily hold a file until a future reminder date), Close (mark completed), Reopen (re-activate a closed file), Volume (create Part II when a file grows large).',
      'All file movements are permanently logged in Movement History / Audit Trail.',
    ],
    examTip: 'Know all 5 file lifecycle verbs: Link, Park, Close, Reopen, and Volume!',
  },

  // ================= UNIT 7: DIGITAL COMMUNICATION & APPS =================
  {
    id: 'U7-ST1',
    unit: 7,
    title: 'Computer Networks & Internet Connections',
    readMinutes: 2,
    keyPoints: [
      'Network types by area: PAN (Personal Area Network, Bluetooth ~10m) < LAN (Local Area Network, office/building) < MAN (Metropolitan Area Network, city) < WAN (Wide Area Network, countries/Internet).',
      'Topologies: Star (hub/switch central — easiest fault isolation), Bus (single backbone), Ring, Mesh (highest redundancy).',
      'Devices: Modem (Modulator-Demodulator), Switch (LAN MAC address forwarding), Router (connects different networks via IP), Repeater (boosts signal).',
      'Internet connections: Broadband (DSL/Fiber), Mobile Data (4G/5G), Wi-Fi (IEEE 802.11), Hotspot.',
    ],
    examTip: 'Router operates at Network Layer (IP address); Switch operates at Data Link Layer (MAC address).',
  },
  {
    id: 'U7-ST2',
    unit: 7,
    title: 'Internet, Web Addressing, HTML Basics & Browsers',
    readMinutes: 3,
    keyPoints: [
      'URL (Uniform Resource Locator): `https://www.example.com/page.html` (Protocol + Domain + Path).',
      'HTTP (port 80, unencrypted) vs HTTPS (port 443, SSL/TLS encrypted — padlock icon).',
      'IPv4 = 32-bit (e.g., 192.168.1.1, dotted decimal); IPv6 = 128-bit hexadecimal. DNS (Domain Name System) translates domain names → IP (Internet Protocol) addresses.',
      'Basic HTML (HyperText Markup Language) tags: `<html>`, `<head>`, `<title>`, `<body>`, `<h1>–<h6>`, `<p>`, `<a href>`, `<img src>`, `<table>`, `<ul>/<ol>`.',
      'Browsers: Chrome, Edge, Firefox, Safari. Incognito/Private mode doesn’t save local history/cookies.',
    ],
    examTip: 'Feb 2026 PYQ trend: Remember HTTPS uses SSL/TLS encryption, DNS resolves names to IP, and `<a>` creates hyperlinks.',
  },
  {
    id: 'U7-ST3',
    unit: 7,
    title: 'Search Engines, Portals, Social Media, Blogs & Email',
    readMinutes: 3,
    keyPoints: [
      'Search engines (Google, Bing, DuckDuckGo) use Web Crawlers / Spiders to discover & index web pages.',
      'Email fields: To (primary), CC (Carbon Copy — visible to all), BCC (Blind Carbon Copy — hidden from other recipients).',
      'Email protocols: SMTP (Simple Mail Transfer Protocol — sending mail), IMAP (Internet Message Access Protocol — syncing across devices, stays on server), POP3 (Post Office Protocol v3 — downloads mail locally).',
      'Cyber Safety: Avoid phishing links, enable 2FA (Two-Factor Authentication), use strong passwords, watch out for Malware/Ransomware/Spam.',
    ],
    examTip: 'Classic MCQ: `BCC` hides recipient emails from everyone else; `SMTP` sends, `IMAP`/`POP3` receive.',
  },
  {
    id: 'U7-ST4',
    unit: 7,
    title: 'Google Workspace, Office Gadgets & Default Scanning/Editing',
    readMinutes: 3,
    keyPoints: [
      'Google Workspace: Google Docs (word processing), Google Sheets (spreadsheets), Google Slides (presentations), Google Drive (15 GB free cloud storage), Google Forms (surveys/quizzes), Google Meet (video conferencing).',
      'Real-time collaboration: Multiple users edit simultaneously with Share permissions (Viewer, Commenter, Editor) & automatic Version History.',
      'Office Gadgets: Multifunction Printer/Scanner (MFP), Biometric Attendance, Projector, Webcam, Barcode Scanner, UPS (Uninterruptible Power Supply).',
      'Scanning settings: DPI (Dots Per Inch — 150–300 DPI standard for documents), PDF/JPEG output, OCR (Optical Character Recognition) converts scanned image to searchable text.',
    ],
    examTip: 'Google Docs saves automatically to Google Drive in real time — no manual Ctrl+S needed!',
  },
];

export const THEORY_NOTES_BY_ID: Record<string, TheorySubtopicNote> = Object.fromEntries(
  THEORY_NOTES.map((n) => [n.id, n]),
);
