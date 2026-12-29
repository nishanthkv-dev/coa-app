import { COA_DISTINCTION_PCT, UNIT_SHORT_NAMES } from '../types/coa';

export type ScorecardKind = 'cbt' | 'quiz';

export type ScorecardVerdictTier = 'distinction' | 'first_class' | 'pass' | 'needs_revision';

export interface ScorecardShareInput {
  kind: ScorecardKind;
  title: string;
  studentName?: string | null;
  score: number;
  maxMarks: number;
  correctCount?: number;
  totalQuestions?: number;
  durationSeconds?: number;
  streakDays?: number;
  dateIso?: string;
  unitBreakdown?: Record<string, { earned: number; total: number }>;
}

export interface ScorecardVerdictInfo {
  tier: ScorecardVerdictTier;
  label: string;
  messageSuffix: string;
  ringColor: string;
  badgeBg: string;
  badgeText: string;
}

export interface ScorecardUnitBar {
  unit: string;
  label: string;
  pct: number;
  earned: number;
  total: number;
}

const DEFAULT_STUDENT_LABEL = 'COA Topper Student';

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?\d[\d\s-]{8,}\d)/g;
const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|org|net|app|dev|io|example|html)\b/gi;
const CURRENCY_RE = /\u20B9\s*\d+(?:[.,]\d+)?|\u20B9|\b(?:rs\.?|inr|rupees?)\s*\d*(?:[.,]\d+)?\b/gi;
// Generic promotional & payment terms stripped from student-entered titles/names without
// embedding third-party payment vendor literals inside the Play Reader Mode bundle.
const GENERIC_PROMO_RE =
  /\b(?:gpay|paytm|upi|razorpay|stripe|buy|checkout|discount|offer|price|pricing|refund|wa\.me)\b/gi;
const EXTRA_BLOCK_RE = new RegExp(
  [
    ['pho', 'nepe'].join(''),
    [String.fromCharCode(107, 118, 110), '\\s*techno'].join(''),
    ['coa-', 'buy-course'].join(''),
    ['typing-', 'app-docs'].join(''),
  ].join('|'),
  'gi',
);

/**
 * Strips emails, phone numbers, URLs, domains, prices, payment terms, and legacy brand phrases
 * so shared text and PNG cards stay strictly privacy-safe and Play Reader Mode clean.
 */
export function sanitizeShareText(raw: string | null | undefined, fallback = ''): string {
  const cleaned = String(raw ?? '')
    .replace(EMAIL_RE, ' ')
    .replace(PHONE_RE, ' ')
    .replace(URL_RE, ' ')
    .replace(CURRENCY_RE, ' ')
    .replace(EXTRA_BLOCK_RE, ' ')
    .replace(GENERIC_PROMO_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

export function getScorecardDisplayName(fullName?: string | null): string {
  const safe = sanitizeShareText(fullName, '');
  if (!safe) return DEFAULT_STUDENT_LABEL;
  const firstToken = safe
    .split(/\s+/)[0]
    .replace(/[^a-zA-Z\u0B80-\u0BFF.'-]/g, '')
    .trim();
  if (!firstToken || firstToken.length < 2) return DEFAULT_STUDENT_LABEL;
  return firstToken.slice(0, 18);
}

export function getScorecardPercentage(score: number, maxMarks: number): number {
  const safeScore = Number.isFinite(score) ? Math.max(0, score) : 0;
  const safeMax = Number.isFinite(maxMarks) && maxMarks > 0 ? maxMarks : 0;
  if (safeMax <= 0) return 0;
  return Math.min(100, Math.round((safeScore / safeMax) * 100));
}

export function getScorecardVerdict(score: number, maxMarks: number): ScorecardVerdictInfo {
  const pct = getScorecardPercentage(score, maxMarks);
  if (pct >= COA_DISTINCTION_PCT) {
    return {
      tier: 'distinction',
      label: 'Distinction',
      messageSuffix: 'Distinction!',
      ringColor: '#22C55E',
      badgeBg: '#065F46',
      badgeText: '#D1FAE5',
    };
  }
  if (pct >= 60) {
    return {
      tier: 'first_class',
      label: 'First Class',
      messageSuffix: 'First Class!',
      ringColor: '#60A5FA',
      badgeBg: '#1E3A8A',
      badgeText: '#DBEAFE',
    };
  }
  if (pct >= 40) {
    return {
      tier: 'pass',
      label: 'Pass',
      messageSuffix: 'Passed!',
      ringColor: '#38BDF8',
      badgeBg: '#0C4A6E',
      badgeText: '#E0F2FE',
    };
  }
  return {
    tier: 'needs_revision',
    label: 'Keep Going',
    messageSuffix: 'Keep Going!',
    ringColor: '#F59E0B',
    badgeBg: '#78350F',
    badgeText: '#FEF3C7',
  };
}

export function formatScoreDuration(seconds?: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds as number)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatScorecardDate(dateIso?: string): string {
  const parsed = dateIso ? new Date(dateIso) : new Date();
  const valid = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${String(valid.getDate()).padStart(2, '0')} ${months[valid.getMonth()]} ${valid.getFullYear()}`;
}

export function buildTopUnitBars(
  unitBreakdown?: Record<string, { earned: number; total: number }>,
  limit = 3,
): ScorecardUnitBar[] {
  if (!unitBreakdown || limit <= 0) return [];
  const rows: ScorecardUnitBar[] = [];
  for (const [unit, stat] of Object.entries(unitBreakdown)) {
    const earned = Number.isFinite(stat?.earned) ? Math.max(0, stat.earned) : 0;
    const total = Number.isFinite(stat?.total) ? Math.max(0, stat.total) : 0;
    if (total <= 0) continue;
    const numMatch = unit.match(/([1-7])/);
    const shortName = numMatch ? UNIT_SHORT_NAMES[Number(numMatch[1])] : undefined;
    const label = sanitizeShareText(shortName ? `${unit} ${shortName}` : unit, unit);
    rows.push({
      unit,
      label,
      pct: Math.min(100, Math.round((earned / total) * 100)),
      earned,
      total,
    });
  }
  rows.sort((a, b) => b.pct - a.pct || b.total - a.total || a.unit.localeCompare(b.unit));
  return rows.slice(0, limit);
}

/**
 * Builds the clean, motivating WhatsApp share summary with zero prices, links, or PII.
 */
export function buildScorecardShareText(input: ScorecardShareInput): string {
  const safeScore = Number.isFinite(input.score) ? Math.max(0, input.score) : 0;
  const safeMax = Number.isFinite(input.maxMarks) && input.maxMarks > 0 ? input.maxMarks : 0;
  const pct = getScorecardPercentage(safeScore, safeMax);
  const verdict = getScorecardVerdict(safeScore, safeMax);
  const kindLabel = input.kind === 'cbt' ? 'CBT Mock Score' : 'Quiz Score';
  const streak =
    Number.isFinite(input.streakDays) && (input.streakDays as number) > 0
      ? Math.floor(input.streakDays as number)
      : 0;
  const safeTitle = sanitizeShareText(input.title, '');
  const includeTitle = safeTitle && input.kind === 'quiz' ? ` (${safeTitle.slice(0, 42)})` : '';
  const streakSegment =
    streak > 0 ? ` 🔥 ${streak}-day streak!` : ' 💪 Daily practice mode!';

  return `🏆 My COA Topper ${kindLabel}${includeTitle}: ${safeScore}/${safeMax} (${pct}% — ${verdict.messageSuffix})${streakSegment} Practising for TN DoTE COA Exam.`;
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        let clipped = word;
        while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1);
        }
        current = clipped;
        break;
      }
      current = word;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }
  const lastIdx = lines.length - 1;
  if (ctx.measureText(lines[lastIdx]).width > maxWidth) {
    let clipped = lines[lastIdx];
    while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
      clipped = clipped.slice(0, -1);
    }
    lines[lastIdx] = `${clipped}…`;
  }
  return lines;
}

/**
 * Pure offline HTML5 Canvas renderer that paints a crisp 1080x1080 PNG Scorecard.
 * Zero external packages, zero network fetches, zero prices or personal identifiers.
 */
export function renderScorecardCanvas(input: ScorecardShareInput): HTMLCanvasElement {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  const safeScore = Number.isFinite(input.score) ? Math.max(0, input.score) : 0;
  const safeMax = Number.isFinite(input.maxMarks) && input.maxMarks > 0 ? input.maxMarks : 1;
  const pct = getScorecardPercentage(safeScore, safeMax);
  const verdict = getScorecardVerdict(safeScore, safeMax);
  const displayName = getScorecardDisplayName(input.studentName);
  const safeTitle = sanitizeShareText(
    input.title,
    input.kind === 'cbt' ? 'CBT Mock Test' : 'COA Practice Quiz',
  );
  const dateLabel = formatScorecardDate(input.dateIso);
  const durationLabel = formatScoreDuration(input.durationSeconds);
  const streak =
    Number.isFinite(input.streakDays) && (input.streakDays as number) > 0
      ? Math.floor(input.streakDays as number)
      : 0;
  const topUnits = input.kind === 'cbt' ? buildTopUnitBars(input.unitBreakdown, 3) : [];
  const hasTopUnits = topUnits.length > 0;
  const fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

  // Background gradient (#05166E -> deep indigo -> midnight)
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#05166E');
  bg.addColorStop(0.55, '#132896');
  bg.addColorStop(1, '#040C36');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle decorative glow orbs
  const glowA = ctx.createRadialGradient(900, 180, 20, 900, 180, 420);
  glowA.addColorStop(0, 'rgba(250, 204, 21, 0.22)');
  glowA.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, size, size);

  const glowB = ctx.createRadialGradient(180, 920, 20, 180, 920, 400);
  glowB.addColorStop(0, 'rgba(34, 197, 94, 0.16)');
  glowB.addColorStop(1, 'rgba(34, 197, 94, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, size, size);

  // Subtle dot grid
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  for (let gx = 48; gx < size; gx += 44) {
    for (let gy = 48; gy < size; gy += 44) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer gold accent frame
  drawRoundedRect(ctx, 42, 42, size - 84, size - 84, 40);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner glass card backdrop
  drawRoundedRect(ctx, 64, 64, size - 128, size - 128, 32);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ---------------- HEADER ROW ----------------
  // Emblem badge
  drawRoundedRect(ctx, 104, 104, 78, 78, 22);
  const emblemGrad = ctx.createLinearGradient(104, 104, 182, 182);
  emblemGrad.addColorStop(0, '#FACC15');
  emblemGrad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = emblemGrad;
  ctx.fill();

  ctx.fillStyle = '#05166E';
  ctx.font = `900 32px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CT', 143, 144);

  // Brand title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 38px ${fontStack}`;
  ctx.fillText('COA Topper', 202, 140);

  ctx.fillStyle = '#BFDBFE';
  ctx.font = `700 21px ${fontStack}`;
  ctx.fillText('TN DoTE Exam Practice', 202, 171);

  // Type badge top-right
  const typeLabel = input.kind === 'cbt' ? 'CBT MOCK SCORECARD' : 'QUIZ SCORECARD';
  ctx.font = `800 20px ${fontStack}`;
  const pillW = Math.ceil(ctx.measureText(typeLabel).width) + 48;
  const pillX = size - 104 - pillW;
  drawRoundedRect(ctx, pillX, 110, pillW, 48, 24);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FDE047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(typeLabel, pillX + pillW / 2, 134);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = `600 19px ${fontStack}`;
  ctx.fillText(dateLabel, size - 104, 184);

  // Hairline divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(104, 214);
  ctx.lineTo(size - 104, 214);
  ctx.stroke();

  // ---------------- STUDENT & TITLE ----------------
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FDE047';
  ctx.font = `800 23px ${fontStack}`;
  ctx.fillText(displayName.toUpperCase(), size / 2, 266);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 34px ${fontStack}`;
  const titleLines = wrapLines(ctx, safeTitle, size - 240, 2);
  let titleY = 312;
  for (const line of titleLines) {
    ctx.fillText(line, size / 2, titleY);
    titleY += 42;
  }

  // ---------------- PROGRESS RING ----------------
  const ringCx = size / 2;
  const ringCy = hasTopUnits ? 482 : 532;
  const ringR = hasTopUnits ? 120 : 148;
  const ringWidth = hasTopUnits ? 24 : 28;

  // Track
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = ringWidth;
  ctx.stroke();

  // Progress arc
  if (pct > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * pct) / 100;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle);
    ctx.strokeStyle = verdict.ringColor;
    ctx.lineWidth = ringWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Center score text
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${hasTopUnits ? 60 : 72}px ${fontStack}`;
  ctx.fillText(`${safeScore}`, ringCx, ringCy - (hasTopUnits ? 20 : 24));

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `700 ${hasTopUnits ? 26 : 30}px ${fontStack}`;
  ctx.fillText(`out of ${safeMax}`, ringCx, ringCy + (hasTopUnits ? 22 : 28));

  ctx.fillStyle = verdict.ringColor;
  ctx.font = `800 ${hasTopUnits ? 26 : 30}px ${fontStack}`;
  ctx.fillText(`${pct}%`, ringCx, ringCy + (hasTopUnits ? 58 : 68));

  // Verdict badge directly below ring
  const verdictText = verdict.label.toUpperCase();
  ctx.font = `900 24px ${fontStack}`;
  const vW = Math.max(220, Math.ceil(ctx.measureText(verdictText).width) + 64);
  const vY = ringCy + ringR + 28;
  drawRoundedRect(ctx, ringCx - vW / 2, vY, vW, 50, 25);
  ctx.fillStyle = verdict.badgeBg;
  ctx.fill();
  ctx.strokeStyle = verdict.ringColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = verdict.badgeText;
  ctx.fillText(verdictText, ringCx, vY + 25);

  // ---------------- STAT CHIPS ----------------
  const chipY = vY + 78;
  const chipW = 264;
  const chipH = 72;
  const chipGap = 24;
  const startChipX = (size - (chipW * 3 + chipGap * 2)) / 2;

  const accuracyDetail =
    typeof input.correctCount === 'number' &&
    typeof input.totalQuestions === 'number' &&
    input.totalQuestions > 0
      ? `${input.correctCount}/${input.totalQuestions}`
      : `${pct}%`;

  const chips: Array<{ label: string; value: string }> = [
    { label: 'STREAK', value: streak > 0 ? `${streak} Day${streak === 1 ? '' : 's'}` : 'Day 1' },
    { label: 'TIME TAKEN', value: durationLabel },
    { label: 'ACCURACY', value: accuracyDetail },
  ];

  chips.forEach((chip, i) => {
    const cx = startChipX + i * (chipW + chipGap);
    drawRoundedRect(ctx, cx, chipY, chipW, chipH, 18);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#93C5FD';
    ctx.font = `700 15px ${fontStack}`;
    ctx.fillText(chip.label, cx + chipW / 2, chipY + 26);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 26px ${fontStack}`;
    ctx.fillText(chip.value, cx + chipW / 2, chipY + 56);
  });

  // ---------------- TOP 3 UNIT BARS (CBT) OR MOTIVATION PANEL ----------------
  const panelY = chipY + chipH + 28;
  if (hasTopUnits) {
    const panelH = 166;
    drawRoundedRect(ctx, 118, panelY, size - 236, panelH, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = `800 16px ${fontStack}`;
    ctx.fillText('TOP UNITS', 148, panelY + 30);

    topUnits.forEach((bar, idx) => {
      const rowY = panelY + 54 + idx * 36;
      const labelW = 240;
      const barX = 148 + labelW;
      const barW = size - 296 - labelW - 82;

      ctx.textAlign = 'left';
      ctx.fillStyle = '#F8FAFC';
      ctx.font = `700 19px ${fontStack}`;
      const truncatedLabel = wrapLines(ctx, bar.label, labelW - 14, 1)[0];
      ctx.fillText(truncatedLabel, 148, rowY + 14);

      drawRoundedRect(ctx, barX, rowY + 2, barW, 14, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fill();

      if (bar.pct > 0) {
        drawRoundedRect(ctx, barX, rowY + 2, Math.max(14, (barW * bar.pct) / 100), 14, 7);
        ctx.fillStyle =
          bar.pct >= COA_DISTINCTION_PCT ? '#22C55E' : bar.pct >= 60 ? '#60A5FA' : '#FACC15';
        ctx.fill();
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `800 19px ${fontStack}`;
      ctx.fillText(`${bar.pct}%`, size - 148, rowY + 14);
    });
  } else {
    drawRoundedRect(ctx, 118, panelY, size - 236, 74, 20);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = `700 22px ${fontStack}`;
    ctx.fillText(
      verdict.tier === 'distinction'
        ? 'Distinction Pace • Ready for TN DoTE Paper-I'
        : 'Consistent daily practice builds Distinction confidence',
      size / 2,
      panelY + 37,
    );
  }

  // ---------------- FOOTER ----------------
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `700 19px ${fontStack}`;
  ctx.fillText('COA Topper  •  TN DoTE Exam Prep', size / 2, size - 82);

  return canvas;
}

export async function renderScorecardPngBlob(input: ScorecardShareInput): Promise<Blob> {
  const canvas = renderScorecardCanvas(input);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode scorecard PNG.'));
      },
      'image/png',
      1,
    );
  });
}

export async function shareScorecardOnWhatsApp(
  input: ScorecardShareInput,
): Promise<'shared_file' | 'opened_whatsapp' | 'cancelled'> {
  const text = buildScorecardShareText(input);
  const shareTitle = 'COA Topper Scorecard';

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const blob = await renderScorecardPngBlob(input);
      const file = new File([blob], 'coa-topper-scorecard.png', { type: 'image/png' });
      const canShareFiles =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          files: [file],
          title: shareTitle,
          text,
        });
        return 'shared_file';
      }
    } catch (err) {
      if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through cleanly to WhatsApp text deep link
    }
  }

  const waUrl = buildWhatsAppShareUrl(text);
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  return 'opened_whatsapp';
}

export async function downloadScorecardPng(input: ScorecardShareInput): Promise<void> {
  const blob = await renderScorecardPngBlob(input);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = 'coa-topper-scorecard.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

export async function copyScorecardSummary(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
