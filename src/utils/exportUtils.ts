import { evaluateRisk, SafetyInspection, SiteSettings } from '../types/safety';

export function buildKakaoActionMessage(
  item: SafetyInspection,
  settings: SiteSettings
): string {
  const risk = evaluateRisk(item.frequency, item.severity);
  return [
    '[안전순찰 시정조치 요청]',
    `■ 현장명: ${settings.siteName}`,
    `■ 관리번호: ${item.docNumber}`,
    `■ 점검일자: ${item.date}`,
    `■ 현장구역: ${item.zone}`,
    `■ 공종 / 협력업체: ${item.trade} / ${item.contractor}`,
    `■ 위험등급: ${risk.grade}등급 (${risk.score}점 · ${risk.actionGuide})`,
    `■ 지적사항: ${item.description}`,
    `■ 조치기준: ${item.regulation}`,
    `■ 시정기한: ${item.dueDate} 까지`,
    '■ 회신안내: 개선 조치 완료 후 안전관리팀으로 조치 전·후 비교 사진을 회신해 주시기 바랍니다.',
  ].join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.top = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const sanitized = str.replace(/\r?\n/g, ' ');
  if (/[",]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function exportInspectionsToCsv(
  items: SafetyInspection[],
  settings: SiteSettings
): void {
  const headers = [
    '순번',
    '관리번호',
    '현장명',
    '점검일자',
    '현장구역',
    '공종',
    '협력업체',
    '빈도(1-3)',
    '강도(1-3)',
    '위험도점수',
    '위험등급',
    '조치기준등급',
    '지적사항',
    '산업안전보건기준 준수사항',
    '시정조치 내용',
    '조치상태',
    '시정기한',
    '개선전사진',
    '개선후사진',
  ];

  const rows = items.map((item, index) => {
    const risk = evaluateRisk(item.frequency, item.severity);
    return [
      index + 1,
      item.docNumber,
      settings.siteName,
      item.date,
      item.zone,
      item.trade,
      item.contractor,
      item.frequency,
      item.severity,
      risk.score,
      `${risk.grade}등급`,
      risk.actionGuide,
      item.description,
      item.regulation,
      item.actionPlan || '-',
      item.status,
      item.dueDate,
      item.beforeImage ? '등록됨' : '미등록',
      item.afterImage ? '등록됨' : '미등록',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `안전순찰_시정조치대장_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBackupJson(
  items: SafetyInspection[],
  settings: SiteSettings
): void {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    inspections: items,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `안전순찰_백업_${today}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Compresses an uploaded image file via Canvas so localStorage remains fast and under quota.
 */
export function compressImageFile(file: File, maxWidth = 1100, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('이미지 파일을 읽을 수 없습니다.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('유효한 이미지 형식이 아닙니다.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function generateNextDocNumber(
  items: SafetyInspection[],
  prefix: string
): string {
  const numbers = items
    .map((item) => {
      const match = item.docNumber.match(/(\d+)$/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const next = (numbers.length > 0 ? Math.max(...numbers) : 0) + 1;
  return `${prefix}-${String(next).padStart(3, '0')}`;
}
