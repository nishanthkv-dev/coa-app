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
 * Curated offline WebP concept diagrams & flowcharts from the 304-page
 * COA Theory Book (total 43 files, ~2.71 MB). Covers all 31/31 subtopics.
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
  ],
  'U4-ST1': [
    {
      id: 'u4-st1-cell-refs',
      src: './visuals/u4-st1-cell-refs.webp',
      title: 'Relative, Absolute & Mixed Cell Refs',
      type: 'concept',
      caption: 'A1 shifts when dragged; $A$1 locks with F4 (Excel) / Shift+F4 (Calc).',
      bookPage: 150,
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
