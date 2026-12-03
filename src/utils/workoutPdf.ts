import { jsPDF } from 'jspdf';
import { ClientProfile, ExerciseItem, Language } from '../types';

const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN = 72;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_SAFE_Y = PAGE_H - 96;

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (ctx.measureText(word).width > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
          } else {
            chunk += ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

export async function exportWorkoutPlanPdf(params: {
  client: ClientProfile;
  exercises: ExerciseItem[];
  lang: Language;
}): Promise<void> {
  const { client, exercises, lang } = params;
  const isAr = lang === 'ar';

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const fontFamily = isAr
    ? "'Cairo', 'Plus Jakarta Sans', system-ui, sans-serif"
    : "'Plus Jakarta Sans', 'Cairo', system-ui, sans-serif";

  const programTitle =
    isAr && client.programTitleAr ? client.programTitleAr : client.programTitle;
  const programSubtitle =
    isAr && client.programSubtitleAr ? client.programSubtitleAr : client.programSubtitle;
  const generalCoachNote =
    isAr && client.coachNoteAr ? client.coachNoteAr : client.coachNote;

  const dateLabel = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const canvases: HTMLCanvasElement[] = [];

  const createPage = (pageNum: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; startY: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to initialize canvas context.');

    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.fillStyle = '#FDF7F8';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Top accent bar
    ctx.fillStyle = '#BF3F58';
    ctx.fillRect(0, 0, PAGE_W, 14);

    const startX = isAr ? PAGE_W - MARGIN : MARGIN;
    const endX = isAr ? MARGIN : PAGE_W - MARGIN;
    let y = 58;

    if (pageNum === 1) {
      drawRoundedRect(ctx, MARGIN, y, CONTENT_W, 174, 24, '#FFFFFF', '#F0E2E5');

      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillStyle = '#BF3F58';
      ctx.font = `700 20px ${fontFamily}`;
      ctx.fillText('TOQA ONLINE COACH', startX + (isAr ? -28 : 28), y + 46);

      ctx.fillStyle = '#1B1718';
      ctx.font = `700 36px ${fontFamily}`;
      ctx.fillText(programTitle, startX + (isAr ? -28 : 28), y + 96);

      ctx.fillStyle = '#6B6063';
      ctx.font = `500 22px ${fontFamily}`;
      const metaText = `${client.displayName} · ${programSubtitle}`;
      ctx.fillText(metaText, startX + (isAr ? -28 : 28), y + 136);

      ctx.textAlign = isAr ? 'left' : 'right';
      ctx.fillStyle = '#6B6063';
      ctx.font = `600 19px ${fontFamily}`;
      ctx.fillText(dateLabel, endX + (isAr ? 28 : -28), y + 46);

      ctx.fillStyle = '#BF3F58';
      ctx.font = `700 20px ${fontFamily}`;
      const countText = isAr ? `${exercises.length} تمارين` : `${exercises.length} Exercises`;
      ctx.fillText(countText, endX + (isAr ? 28 : -28), y + 96);

      y += 198;

      if (generalCoachNote.trim()) {
        ctx.font = `500 20px ${fontFamily}`;
        const notePrefix = isAr ? 'ملاحظة الكوتش: ' : 'Coach Note: ';
        const noteLines = wrapLines(ctx, `${notePrefix}${generalCoachNote}`, CONTENT_W - 56);
        const noteBoxH = 44 + noteLines.length * 30;
        drawRoundedRect(ctx, MARGIN, y, CONTENT_W, noteBoxH, 18, '#FBF0F2', '#F3DCE1');

        ctx.textAlign = isAr ? 'right' : 'left';
        ctx.fillStyle = '#3A2D31';
        noteLines.forEach((line, idx) => {
          ctx.fillText(line, startX + (isAr ? -28 : 28), y + 40 + idx * 30);
        });
        y += noteBoxH + 24;
      }
    } else {
      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillStyle = '#BF3F58';
      ctx.font = `700 20px ${fontFamily}`;
      ctx.fillText(`TOQA ONLINE COACH — ${programTitle}`, startX, y + 24);

      ctx.textAlign = isAr ? 'left' : 'right';
      ctx.fillStyle = '#6B6063';
      ctx.font = `500 18px ${fontFamily}`;
      ctx.fillText(client.displayName, endX, y + 24);

      y += 56;
    }

    // Footer
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#8B7D82';
    ctx.font = `500 18px ${fontFamily}`;
    ctx.fillText('@toqa.online.coach', startX, PAGE_H - 42);

    ctx.textAlign = isAr ? 'left' : 'right';
    const pageLabel = isAr ? `صفحة ${pageNum}` : `Page ${pageNum}`;
    ctx.fillText(pageLabel, endX, PAGE_H - 42);

    canvases.push(canvas);
    return { canvas, ctx, startY: y };
  };

  let pageNum = 1;
  let page = createPage(pageNum);
  let cursorY = page.startY;

  for (let i = 0; i < exercises.length; i++) {
    const ex = exercises[i];
    const exName = isAr && ex.nameAr ? ex.nameAr : ex.name;
    const exNote = isAr && ex.coachNoteAr ? ex.coachNoteAr : ex.coachNote;
    const videoLink = (ex.videoUrl || '').trim();

    page.ctx.font = `500 19px ${fontFamily}`;
    const noteLines = exNote ? wrapLines(page.ctx, exNote, CONTENT_W - 56) : [];
    const setsRowsCount = ex.sets.length;
    const videoBlockH = videoLink ? 34 : 0;
    const noteBlockH = noteLines.length > 0 ? 18 + noteLines.length * 28 : 0;
    const cardH = 92 + setsRowsCount * 38 + noteBlockH + videoBlockH + 24;

    if (cursorY + cardH > FOOTER_SAFE_Y && cursorY > page.startY) {
      pageNum += 1;
      page = createPage(pageNum);
      cursorY = page.startY;
    }

    const { ctx } = page;
    const startX = isAr ? PAGE_W - MARGIN : MARGIN;
    const endX = isAr ? MARGIN : PAGE_W - MARGIN;

    drawRoundedRect(ctx, MARGIN, cursorY, CONTENT_W, cardH, 20, '#FFFFFF', '#F0E2E5');

    // Exercise Title & Meta
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#1B1718';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(`${i + 1}. ${exName}`, startX + (isAr ? -28 : 28), cursorY + 42);

    ctx.textAlign = isAr ? 'left' : 'right';
    ctx.fillStyle = '#BF3F58';
    ctx.font = `600 18px ${fontFamily}`;
    const metaInfo = isAr
      ? `الإيقاع: ${ex.tempo}  ·  الراحة: ${ex.restSeconds}ث`
      : `Tempo: ${ex.tempo}  ·  Rest: ${ex.restSeconds}s`;
    ctx.fillText(metaInfo, endX + (isAr ? 28 : -28), cursorY + 42);

    // Sets Header Divider
    let rowY = cursorY + 72;
    ctx.fillStyle = '#F7ECEE';
    ctx.fillRect(MARGIN + 24, rowY - 12, CONTENT_W - 48, 2);

    // Sets List
    for (const s of ex.sets) {
      const setLabel = isAr ? `جولة ${s.setNumber}` : `Set ${s.setNumber}`;
      const kgVal = s.kg ? `${s.kg} kg` : '—';
      const repsVal = s.reps ? `${s.reps} reps` : '—';
      const prevVal = s.prev && s.prev !== '—' ? (isAr ? `(السابق: ${s.prev})` : `(Prev: ${s.prev})`) : '';
      const statusBadge = s.completed ? (isAr ? 'مكتمل ✓' : 'Done ✓') : isAr ? 'مخطط' : 'Planned';

      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillStyle = '#1B1718';
      ctx.font = `700 19px ${fontFamily}`;
      ctx.fillText(setLabel, startX + (isAr ? -28 : 28), rowY + 18);

      ctx.fillStyle = '#3A2D31';
      ctx.font = `500 19px ${fontFamily}`;
      const detailText = `${kgVal} × ${repsVal}   ${prevVal}`.trim();
      ctx.fillText(detailText, startX + (isAr ? -145 : 145), rowY + 18);

      ctx.textAlign = isAr ? 'left' : 'right';
      ctx.fillStyle = s.completed ? '#16A34A' : '#6B6063';
      ctx.font = `600 18px ${fontFamily}`;
      ctx.fillText(statusBadge, endX + (isAr ? 28 : -28), rowY + 18);

      rowY += 38;
    }

    if (noteLines.length > 0) {
      rowY += 10;
      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillStyle = '#6B6063';
      ctx.font = `500 19px ${fontFamily}`;
      noteLines.forEach((line, lIdx) => {
        ctx.fillText(line, startX + (isAr ? -28 : 28), rowY + lIdx * 28);
      });
      rowY += noteLines.length * 28;
    }

    if (videoLink) {
      rowY += 10;
      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.fillStyle = '#BF3F58';
      ctx.font = `600 17px ${fontFamily}`;
      const trimmedVideo = videoLink.length > 75 ? `${videoLink.slice(0, 72)}...` : videoLink;
      const vidLabel = isAr ? `فيديو الشرح: ${trimmedVideo}` : `Demo video: ${trimmedVideo}`;
      ctx.fillText(vidLabel, startX + (isAr ? -28 : 28), rowY + 12);
    }

    cursorY += cardH + 20;
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  canvases.forEach((canvas, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  });

  const safeClientName =
    client.displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-')
      .replace(/^-|-$/g, '') || 'client';
  pdf.save(`toqa-workout-${safeClientName}.pdf`);
}
