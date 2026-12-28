export type TheoryVisualType = 'flowchart' | 'concept' | 'plate';

export interface TheoryBookVisual {
  id: string;
  src: string;
  title: string;
  type: TheoryVisualType;
  caption: string;
  bookPage: number;
}

/**
 * Curated offline WebP concept diagrams, flowcharts & visual plates from the
 * 304-page COA Theory Book (total 62 files, ~3.49 MB).
 * Covers ALL 31/31 subtopics with 2 crisp visuals each.
 */
export const THEORY_BOOK_VISUALS: Record<string, TheoryBookVisual[]> = {
  'U1-ST1': [
    {
      id: 'u1-st1-flowchart',
      src: './visuals/u1-st1-flowchart.webp',
      title: 'How a Computer Works (5 Steps)',
      type: 'flowchart',
      caption: 'Input → RAM → CPU → Output → Save to SSD/HDD.',
      bookPage: 24,
    },
    {
      id: 'u1-st1-generations',
      src: './visuals/u1-st1-generations.webp',
      title: '5 Generations of Computers',
      type: 'concept',
      caption: 'Vacuum Tubes → Transistors → ICs → Microprocessors → AI.',
      bookPage: 12,
    },
  ],
  'U1-ST2': [
    {
      id: 'u1-st2-memory-hierarchy',
      src: './visuals/u1-st2-memory-hierarchy.webp',
      title: 'Memory Hierarchy Pyramid',
      type: 'concept',
      caption: 'Faster & costlier at top (Registers); larger & slower at bottom (Tape).',
      bookPage: 29,
    },
    {
      id: 'u1-st2-ram-vs-rom',
      src: './visuals/u1-st2-ram-vs-rom.webp',
      title: 'RAM vs. ROM Comparison',
      type: 'plate',
      caption: 'RAM is volatile working memory; ROM is non-volatile startup memory.',
      bookPage: 34,
    },
  ],
  'U1-ST3': [
    {
      id: 'u1-st3-cpu-internal',
      src: './visuals/u1-st3-cpu-internal.webp',
      title: 'Inside the CPU (ALU, CU & Registers)',
      type: 'concept',
      caption: 'ALU calculates, CU directs traffic, Registers hold active data.',
      bookPage: 40,
    },
    {
      id: 'u1-st3-block-diagram',
      src: './visuals/u1-st3-block-diagram.webp',
      title: 'Computer Block Diagram',
      type: 'plate',
      caption: 'Classic Von Neumann architecture linking Input, CPU, Memory & Output.',
      bookPage: 24,
    },
  ],
  'U1-ST4': [
    {
      id: 'u1-st4-ports-guide',
      src: './visuals/u1-st4-ports-guide.webp',
      title: 'Connecting Ports & Rear I/O Guide',
      type: 'plate',
      caption: 'Identify USB, HDMI, VGA, RJ-45 Ethernet & 3.5 mm audio ports at a glance.',
      bookPage: 52,
    },
    {
      id: 'u1-st4-printers',
      src: './visuals/u1-st4-printers.webp',
      title: 'Impact vs. Non-Impact Printers',
      type: 'concept',
      caption: 'Dot Matrix strikes ribbon (impact); Inkjet & Laser print silently.',
      bookPage: 50,
    },
  ],
  'U2-ST1': [
    {
      id: 'u2-st1-os-layers',
      src: './visuals/u2-st1-os-layers.webp',
      title: 'Operating System Layers',
      type: 'concept',
      caption: 'OS acts as the bridge between Hardware, Kernel, Apps & User.',
      bookPage: 66,
    },
    {
      id: 'u2-st1-os-types',
      src: './visuals/u2-st1-os-types.webp',
      title: 'Types of Operating Systems',
      type: 'plate',
      caption: 'Batch, Time-Sharing, Real-Time (RTOS), Distributed & Multi-user OS.',
      bookPage: 69,
    },
  ],
  'U2-ST2': [
    {
      id: 'u2-st2-boot-sequence',
      src: './visuals/u2-st2-boot-sequence.webp',
      title: 'Computer Boot Sequence',
      type: 'flowchart',
      caption: 'Power → BIOS/UEFI → POST check → Bootloader → OS Desktop.',
      bookPage: 72,
    },
    {
      id: 'u2-st2-desktop-gui',
      src: './visuals/u2-st2-desktop-gui.webp',
      title: 'Windows Desktop & GUI Elements',
      type: 'plate',
      caption: 'Key screen parts: Icons, Taskbar, Start Menu, System Tray & Wallpaper.',
      bookPage: 79,
    },
  ],
  'U2-ST3': [
    {
      id: 'u2-st3-dialog-controls',
      src: './visuals/u2-st3-dialog-controls.webp',
      title: '7 Dialog Box Controls',
      type: 'concept',
      caption: 'Radio (pick 1), Checkbox (pick many), Dropdown, Text Box & Buttons.',
      bookPage: 84,
    },
    {
      id: 'u2-st3-filesystems',
      src: './visuals/u2-st3-filesystems.webp',
      title: 'File Systems: FAT32, NTFS & ext4',
      type: 'plate',
      caption: 'NTFS adds security & large files; Linux uses ext4; USBs use FAT32/exFAT.',
      bookPage: 76,
    },
  ],
  'U2-ST4': [
    {
      id: 'u2-st4-linux-arch',
      src: './visuals/u2-st4-linux-arch.webp',
      title: 'Linux Architecture & Directory Tree',
      type: 'concept',
      caption: 'Everything starts at root (/); /home stores user files, /etc stores config.',
      bookPage: 90,
    },
    {
      id: 'u2-st4-win-vs-ubuntu',
      src: './visuals/u2-st4-win-vs-ubuntu.webp',
      title: 'Windows vs. Ubuntu Linux Desktop',
      type: 'plate',
      caption: 'Windows uses drive letters (C:\\); Ubuntu uses single root (/), left dock & case-sensitive paths.',
      bookPage: 88,
    },
  ],
  'U2-ST5': [
    {
      id: 'u2-st5-chmod-flowchart',
      src: './visuals/u2-st5-chmod-flowchart.webp',
      title: 'Linux chmod Permissions (4 + 2 + 1)',
      type: 'flowchart',
      caption: 'r=4, w=2, x=1. chmod 755 = rwxr-xr-x; chmod 644 = rw-r--r--.',
      bookPage: 95,
    },
    {
      id: 'u2-st5-linux-chmod-table',
      src: './visuals/u2-st5-linux-chmod-table.webp',
      title: 'Octal Permission Calculator (chmod)',
      type: 'concept',
      caption: 'Decode ls -l strings (-rwxr-xr-- = 754) and avoid insecure chmod 777 on shared servers.',
      bookPage: 96,
    },
  ],
  'U3-ST1': [
    {
      id: 'u3-st1-cut-copy-paste',
      src: './visuals/u3-st1-cut-copy-paste.webp',
      title: 'Cut, Copy & Paste via Clipboard',
      type: 'flowchart',
      caption: 'Cut (Ctrl+X) moves via Clipboard; Copy (Ctrl+C) duplicates safely.',
      bookPage: 105,
    },
    {
      id: 'u3-st1-word-6steps',
      src: './visuals/u3-st1-word-6steps.webp',
      title: '6 Steps to Create an Official Letter',
      type: 'flowchart',
      caption: 'Ctrl+N → Type → Format → Spell Check (F7) → Save (Ctrl+S) → Print (Ctrl+P).',
      bookPage: 108,
    },
  ],
  'U3-ST2': [
    {
      id: 'u3-st2-page-anatomy',
      src: './visuals/u3-st2-page-anatomy.webp',
      title: 'Page Layout & Margin Anatomy',
      type: 'concept',
      caption: 'Top/Bottom/Left/Right margins, Header, Footer, Gutter & Body area.',
      bookPage: 118,
    },
    {
      id: 'u3-st2-para-formatting',
      src: './visuals/u3-st2-para-formatting.webp',
      title: 'Paragraph Alignment & Spacing',
      type: 'plate',
      caption: 'Left, Center, Right, Justify (Ctrl+J) plus line & indent controls.',
      bookPage: 113,
    },
  ],
  'U3-ST3': [
    {
      id: 'u3-st3-table-ops',
      src: './visuals/u3-st3-table-ops.webp',
      title: 'Tables, Merge & Split Cells',
      type: 'concept',
      caption: 'Combine cells with Merge; divide cells with Split; align cleanly.',
      bookPage: 127,
    },
    {
      id: 'u3-st3-margins-indent',
      src: './visuals/u3-st3-margins-indent.webp',
      title: 'Margins, Gutter & Indent Anatomy',
      type: 'concept',
      caption: 'First-line indent pushes line 1; Hanging indent (Ctrl+T) pushes lines 2+; Gutter leaves binding space.',
      bookPage: 120,
    },
  ],
  'U3-ST4': [
    {
      id: 'u3-st4-mail-merge',
      src: './visuals/u3-st4-mail-merge.webp',
      title: 'Mail Merge Workflow',
      type: 'flowchart',
      caption: 'Main Document + Data Source (Excel/Calc) → Merged Letters/Labels.',
      bookPage: 131,
    },
    {
      id: 'u3-st4-mail-merge-real',
      src: './visuals/u3-st4-mail-merge-real.webp',
      title: 'Mail Merge Hall Ticket Example',
      type: 'plate',
      caption: '1 template (.docx/.odt) + 3-row Excel/Calc sheet → 3 personalized hall tickets automatically.',
      bookPage: 133,
    },
  ],
  'U3-ST5': [
    {
      id: 'u3-st5-word-vs-writer',
      src: './visuals/u3-st5-word-vs-writer.webp',
      title: 'MS Word vs. LibreOffice Writer',
      type: 'plate',
      caption: 'Compare .docx vs .odt formats, menu paths & equivalent shortcuts.',
      bookPage: 137,
    },
    {
      id: 'u3-st5-word-writer-map',
      src: './visuals/u3-st5-word-writer-map.webp',
      title: 'Word vs. Writer Shortcut Quick Map',
      type: 'concept',
      caption: 'Save As: F12 vs Ctrl+Shift+S; Clear Format: Ctrl+Space vs Ctrl+M; Export PDF button in Writer.',
      bookPage: 139,
    },
  ],
  'U4-ST1': [
    {
      id: 'u4-st1-cell-refs',
      src: './visuals/u4-st1-cell-refs.webp',
      title: 'Relative, Absolute & Mixed Cell Refs',
      type: 'concept',
      caption: 'A1 shifts when dragged; $A$1 locks with F4 (Excel / LibreOffice Calc 5.1+) or Shift+F4 (OpenOffice Calc / legacy).',
      bookPage: 150,
    },
    {
      id: 'u4-st1-ref-copydrag',
      src: './visuals/u4-st1-ref-copydrag.webp',
      title: 'Dragging $ Refs & Cross-Sheet Syntax',
      type: 'concept',
      caption: 'Excel uses Sheet2!A1 while Calc uses Sheet2.A1; lock fixed GST rates with $E$1.',
      bookPage: 152,
    },
  ],
  'U4-ST2': [
    {
      id: 'u4-st2-formula-precedence',
      src: './visuals/u4-st2-formula-precedence.webp',
      title: 'Formula Operator Precedence',
      type: 'concept',
      caption: 'Brackets → Power (^) → Multiply/Divide (* /) → Add/Subtract (+ -).',
      bookPage: 159,
    },
    {
      id: 'u4-st2-if-flowchart',
      src: './visuals/u4-st2-if-flowchart.webp',
      title: 'How IF() Formula Decides',
      type: 'flowchart',
      caption: 'True condition prints 1st value; False condition prints 2nd value.',
      bookPage: 161,
    },
  ],
  'U4-ST3': [
    {
      id: 'u4-st3-cell-lock',
      src: './visuals/u4-st3-cell-lock.webp',
      title: 'Cell Locking & Sheet Protection',
      type: 'flowchart',
      caption: 'Unlock editable cells first, then Protect Sheet with password.',
      bookPage: 165,
    },
    {
      id: 'u4-st3-sheet-anatomy',
      src: './visuals/u4-st3-sheet-anatomy.webp',
      title: 'Spreadsheet Workspace Anatomy',
      type: 'concept',
      caption: 'Name Box shows active cell (C2); Formula Bar shows =SUM(A2:B2); 1,048,576 rows × 16,384 cols (XFD).',
      bookPage: 147,
    },
  ],
  'U4-ST4': [
    {
      id: 'u4-st4-chart-types',
      src: './visuals/u4-st4-chart-types.webp',
      title: 'Choosing the Right Chart Type',
      type: 'concept',
      caption: 'Column compares items; Line shows trends; Pie shows % share of 100%.',
      bookPage: 172,
    },
    {
      id: 'u4-st4-data-pipeline',
      src: './visuals/u4-st4-data-pipeline.webp',
      title: 'Data Analysis Pipeline',
      type: 'flowchart',
      caption: 'Raw Table → Sort & Filter → Validation → PivotTable / Chart.',
      bookPage: 168,
    },
  ],
  'U4-ST5': [
    {
      id: 'u4-st5-excel-vs-calc',
      src: './visuals/u4-st5-excel-vs-calc.webp',
      title: 'MS Excel vs. LibreOffice Calc',
      type: 'plate',
      caption: 'Compare .xlsx vs .ods formats, argument separators & menu equivalents.',
      bookPage: 176,
    },
    {
      id: 'u4-st5-vlookup-register',
      src: './visuals/u4-st5-vlookup-register.webp',
      title: 'How VLOOKUP Finds Marks',
      type: 'flowchart',
      caption: 'Scan down Col. 1 for Roll No., move right to Col. 3, and use FALSE for exact match.',
      bookPage: 163,
    },
  ],
  'U5-ST1': [
    {
      id: 'u5-st1-slide-views',
      src: './visuals/u5-st1-slide-views.webp',
      title: 'Presentation Slide Views',
      type: 'plate',
      caption: 'Normal (edit), Slide Sorter (reorder), Reading & Slide Show (F5).',
      bookPage: 182,
    },
    {
      id: 'u5-st1-master-inherit',
      src: './visuals/u5-st1-master-inherit.webp',
      title: 'Slide Master Inheritance Hierarchy',
      type: 'concept',
      caption: 'Edit logo, footer, colors or font once on Top Slide Master to update every slide.',
      bookPage: 186,
    },
  ],
  'U5-ST2': [
    {
      id: 'u5-st2-ppt-steps',
      src: './visuals/u5-st2-ppt-steps.webp',
      title: '5 Steps to Build a Great Slide Deck',
      type: 'flowchart',
      caption: 'Choose Layout → Add Visuals → Apply Theme → Add Effects → Rehearse.',
      bookPage: 191,
    },
    {
      id: 'u5-st2-views-timeline',
      src: './visuals/u5-st2-views-timeline.webp',
      title: 'Views & Effect Timeline',
      type: 'concept',
      caption: 'Transitions act BETWEEN slides; Entrance/Emphasis/Exit animations act ON slide objects.',
      bookPage: 192,
    },
  ],
  'U5-ST3': [
    {
      id: 'u5-st3-trans-vs-anim',
      src: './visuals/u5-st3-trans-vs-anim.webp',
      title: 'Transitions vs. Animations',
      type: 'concept',
      caption: 'Transition moves between whole slides; Animation moves 1 object on a slide.',
      bookPage: 193,
    },
    {
      id: 'u5-st3-handout-layouts',
      src: './visuals/u5-st3-handout-layouts.webp',
      title: 'Handout Print Layouts',
      type: 'plate',
      caption: 'Print 2, 3 (with note lines), 4, 6 or 9 slides per sheet.',
      bookPage: 199,
    },
  ],
  'U5-ST4': [
    {
      id: 'u5-st4-ppt-vs-impress',
      src: './visuals/u5-st4-ppt-vs-impress.webp',
      title: 'MS PowerPoint vs. LibreOffice Impress',
      type: 'plate',
      caption: 'Compare .pptx vs .odp, Slide Master & Presenter Console shortcuts.',
      bookPage: 201,
    },
    {
      id: 'u5-st4-presentation-views',
      src: './visuals/u5-st4-presentation-views.webp',
      title: 'Presenter View Dual-Screen Setup',
      type: 'plate',
      caption: 'Alt+F5 shows clean slides to audience while speaker sees next slide, timer & notes.',
      bookPage: 197,
    },
  ],
  'U6-ST1': [
    {
      id: 'u6-st1-roles-actions',
      src: './visuals/u6-st1-roles-actions.webp',
      title: 'NIC e-Office User Roles & Actions',
      type: 'concept',
      caption: 'Clerk/Assistant diarises; Section Officer reviews; Approving Authority signs.',
      bookPage: 210,
    },
    {
      id: 'u6-st1-paper-vs-efile',
      src: './visuals/u6-st1-paper-vs-efile.webp',
      title: 'Paper File vs. Digital e-File',
      type: 'plate',
      caption: 'e-Files replace cotton-tape folders with searchable, tamper-proof Green Notes & audit trails.',
      bookPage: 208,
    },
  ],
  'U6-ST2': [
    {
      id: 'u6-st2-efile-anatomy',
      src: './visuals/u6-st2-efile-anatomy.webp',
      title: 'e-File Anatomy (Left & Right Sides)',
      type: 'plate',
      caption: 'Left side = Green/Yellow Noting; Right side = Receipts & Correspondence.',
      bookPage: 217,
    },
    {
      id: 'u6-st2-note-sheet-anatomy',
      src: './visuals/u6-st2-note-sheet-anatomy.webp',
      title: 'Left Noting Side: Green vs. Yellow',
      type: 'concept',
      caption: 'Yellow draft offers Edit/Discard/Confirm; confirming promotes it to permanent Green Note.',
      bookPage: 219,
    },
  ],
  'U6-ST3': [
    {
      id: 'u6-st3-green-vs-yellow',
      src: './visuals/u6-st3-green-vs-yellow.webp',
      title: 'Green Note vs. Yellow Note',
      type: 'concept',
      caption: 'Yellow is editable draft; once confirmed & sent, Green Note is permanent.',
      bookPage: 220,
    },
    {
      id: 'u6-st3-dsc-audit-flow',
      src: './visuals/u6-st3-dsc-audit-flow.webp',
      title: 'DSC / e-Sign & Audit Trail Flow',
      type: 'flowchart',
      caption: 'Approve DFA → Choose eSign/DSC → Hash & Sign → Dispatch → Permanent timestamped audit log.',
      bookPage: 223,
    },
  ],
  'U6-ST4': [
    {
      id: 'u6-st4-efile-lifecycle',
      src: './visuals/u6-st4-efile-lifecycle.webp',
      title: 'e-Office File Lifecycle',
      type: 'flowchart',
      caption: 'Receipt → Diarise → Create File → Noting → DFA → Sign → Dispatch → Close.',
      bookPage: 224,
    },
    {
      id: 'u6-st4-dsc-esign',
      src: './visuals/u6-st4-dsc-esign.webp',
      title: 'USB DSC Token vs. Aadhaar e-Sign',
      type: 'plate',
      caption: 'Under IT Act 2000 (Sec. 3/3A), both hardware DSC and OTP-based e-Sign equal wet-ink signatures.',
      bookPage: 226,
    },
  ],
  'U7-ST1': [
    {
      id: 'u7-st1-network-topologies',
      src: './visuals/u7-st1-network-topologies.webp',
      title: 'Network Types & Topologies',
      type: 'plate',
      caption: 'LAN/MAN/WAN sizes and Star, Bus, Ring & Mesh cabling shapes.',
      bookPage: 236,
    },
    {
      id: 'u7-st1-networking-hw',
      src: './visuals/u7-st1-networking-hw.webp',
      title: 'Core Networking Hardware & Cables',
      type: 'plate',
      caption: 'Router (LAN↔ISP), Switch (MAC linking), Modem, RJ-45 Cat6, Fiber Optic & NIC card.',
      bookPage: 234,
    },
  ],
  'U7-ST2': [
    {
      id: 'u7-st2-url-anatomy',
      src: './visuals/u7-st2-url-anatomy.webp',
      title: 'URL Anatomy & Web Addressing',
      type: 'concept',
      caption: 'Protocol (https://) + Domain + Path + Query Parameters.',
      bookPage: 243,
    },
    {
      id: 'u7-st2-website-opens',
      src: './visuals/u7-st2-website-opens.webp',
      title: 'How a Website Opens (5 Steps)',
      type: 'flowchart',
      caption: 'Type URL → DNS finds IP → Router sends request → Server replies → HTTPS opens safely.',
      bookPage: 244,
    },
  ],
  'U7-ST3': [
    {
      id: 'u7-st3-email-cc-bcc',
      src: './visuals/u7-st3-email-cc-bcc.webp',
      title: 'Email To, CC & BCC Explained',
      type: 'concept',
      caption: 'BCC hides recipient emails from everyone else; SMTP sends, IMAP/POP3 receive.',
      bookPage: 252,
    },
    {
      id: 'u7-st3-email-travel',
      src: './visuals/u7-st3-email-travel.webp',
      title: 'How an Email Travels (SMTP / IMAP)',
      type: 'flowchart',
      caption: 'SMTP sends mail out; Internet routes to domain; IMAP/POP3 delivers to receiver inbox.',
      bookPage: 253,
    },
  ],
  'U7-ST4': [
    {
      id: 'u7-st4-google-scan',
      src: './visuals/u7-st4-google-scan.webp',
      title: 'Google Workspace & Scanning Workflow',
      type: 'plate',
      caption: 'Scan → Resize (200×230 px) → Save → Share via Drive/Docs/Forms.',
      bookPage: 258,
    },
    {
      id: 'u7-st4-cyber-safety',
      src: './visuals/u7-st4-cyber-safety.webp',
      title: '3-Second Cyber Safety Check',
      type: 'flowchart',
      caption: 'Check sender → verify HTTPS domain → NEVER share OTP or password.',
      bookPage: 255,
    },
  ],
};

export function getTheoryBookVisuals(subtopicId?: string | null): TheoryBookVisual[] {
  if (!subtopicId) return [];
  return THEORY_BOOK_VISUALS[subtopicId] ?? [];
}

/**
 * Resolves a question bank item (e.g. subtopic="U1_S1_intro_history_types"
 * or quiz_id="U1-ST1") to its canonical Theory Book subtopic key ("U1-ST1").
 */
export function resolveSubtopicIdFromQuestion(
  subtopic?: string | null,
  quizId?: string | null,
): string | null {
  if (subtopic) {
    const exact = subtopic.match(/^(U[1-7]-ST\d+)$/i);
    if (exact) return exact[1].toUpperCase();
    const qb = subtopic.match(/^U([1-7])_S(\d+)/i);
    if (qb) {
      const candidate = `U${qb[1]}-ST${qb[2]}`;
      if (THEORY_BOOK_VISUALS[candidate]) return candidate;
    }
  }
  if (quizId) {
    const m = quizId.match(/^(U[1-7]-ST\d+)$/i);
    if (m) {
      const candidate = m[1].toUpperCase();
      if (THEORY_BOOK_VISUALS[candidate]) return candidate;
    }
  }
  return null;
}

export function getAllMappedVisualFiles(): TheoryBookVisual[] {
  return Object.values(THEORY_BOOK_VISUALS).flat();
}
