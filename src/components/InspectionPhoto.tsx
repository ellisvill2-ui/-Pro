import React, { useEffect, useState } from 'react';
import { Camera, ImageOff } from 'lucide-react';

interface InspectionPhotoProps {
  src: string;
  alt: string;
  badgeLabel: '개선 전' | '개선 후';
  emptyHint?: string;
  onEmptyClick?: () => void;
  printMode?: boolean;
}

export function getSvgSceneDataUrl(kind: string): string {
  let body = '';
  if (kind === 'svg:crane_before') {
    body = `<rect width="400" height="300" fill="#E2E8F0"/><rect x="0" y="0" width="400" height="210" fill="#CBD5E1"/><line x1="40" y1="0" x2="40" y2="210" stroke="#94A3B8" stroke-width="4"/><line x1="360" y1="0" x2="360" y2="210" stroke="#94A3B8" stroke-width="4"/><rect x="0" y="210" width="400" height="90" fill="#94A3B8"/><line x1="200" y1="0" x2="200" y2="75" stroke="#334155" stroke-width="6" stroke-dasharray="6 3"/><rect x="172" y="70" width="56" height="44" rx="6" fill="#D97706" stroke="#0F172A" stroke-width="2.5"/><circle cx="200" cy="92" r="10" fill="#1E293B"/><path d="M200 114 L200 142 C200 165, 232 165, 232 186 C232 206, 206 216, 186 206 C172 199, 170 184, 178 176" fill="none" stroke="#1E293B" stroke-width="12" stroke-linecap="round"/><line x1="178" y1="158" x2="215" y2="146" stroke="#DC2626" stroke-width="3" stroke-dasharray="4 4"/><circle cx="195" cy="158" r="24" fill="none" stroke="#DC2626" stroke-width="2.5" stroke-dasharray="5 3"/><rect x="18" y="18" width="166" height="48" rx="4" fill="#FFFFFF" stroke="#DC2626" stroke-width="1.5"/><text x="28" y="38" fill="#DC2626" font-size="11" font-weight="700" font-family="sans-serif">위험 · 해지장치 스프링 파손</text><text x="28" y="55" fill="#334155" font-size="10" font-family="sans-serif">훅 개방 상태 · 하부 통제선 미설치</text><rect x="120" y="232" width="160" height="42" rx="3" fill="#FEE2E2" stroke="#DC2626" stroke-width="1.5"/><text x="200" y="257" text-anchor="middle" fill="#991B1B" font-size="11" font-weight="700" font-family="sans-serif">하부 접근통제 미비 구역</text>`;
  } else if (kind === 'svg:crane_after') {
    body = `<rect width="400" height="210" fill="#E2E8F0"/><rect x="0" y="210" width="400" height="90" fill="#CBD5E1"/><line x1="200" y1="0" x2="200" y2="75" stroke="#334155" stroke-width="6" stroke-dasharray="6 3"/><rect x="172" y="70" width="56" height="44" rx="6" fill="#D97706" stroke="#0F172A" stroke-width="2.5"/><circle cx="200" cy="92" r="10" fill="#1E293B"/><path d="M200 114 L200 142 C200 165, 232 165, 232 186 C232 206, 206 216, 186 206 C172 199, 170 184, 178 176" fill="none" stroke="#1E293B" stroke-width="12" stroke-linecap="round"/><line x1="200" y1="142" x2="177" y2="177" stroke="#16A34A" stroke-width="5" stroke-linecap="round"/><circle cx="192" cy="158" r="24" fill="none" stroke="#16A34A" stroke-width="2.5"/><line x1="60" y1="245" x2="340" y2="245" stroke="#D97706" stroke-width="4" stroke-dasharray="12 6"/><polygon points="70,268 82,232 94,268" fill="#EA580C" stroke="#0F172A" stroke-width="1.5"/><polygon points="306,268 318,232 330,268" fill="#EA580C" stroke="#0F172A" stroke-width="1.5"/><rect x="135" y="230" width="130" height="32" rx="3" fill="#0F172A"/><text x="200" y="250" text-anchor="middle" fill="#FBBF24" font-size="11" font-weight="700" font-family="sans-serif">인양반경 출입통제</text><rect x="18" y="18" width="166" height="48" rx="4" fill="#FFFFFF" stroke="#16A34A" stroke-width="1.5"/><text x="28" y="38" fill="#15803D" font-size="11" font-weight="700" font-family="sans-serif">조치완료 · 해지장치 신품 교체</text><text x="28" y="55" fill="#334155" font-size="10" font-family="sans-serif">정상 체결 확인 · 신호수 배치 완료</text>`;
  } else if (kind === 'svg:passage_before') {
    body = `<rect width="400" height="300" fill="#64748B"/><polygon points="0,0 110,65 110,210 0,300" fill="#475569"/><polygon points="400,0 290,65 290,210 400,300" fill="#475569"/><rect x="110" y="65" width="180" height="145" fill="#334155"/><polygon points="110,210 290,210 400,300 0,300" fill="#94A3B8"/><rect x="85" y="218" width="115" height="22" rx="2" fill="#B45309" stroke="#0F172A" stroke-width="1.5"/><rect x="95" y="202" width="95" height="18" rx="2" fill="#D97706" stroke="#0F172A" stroke-width="1.5"/><circle cx="245" cy="242" r="14" fill="#475569" stroke="#0F172A" stroke-width="2"/><circle cx="272" cy="242" r="14" fill="#475569" stroke="#0F172A" stroke-width="2"/><circle cx="258" cy="220" r="14" fill="#64748B" stroke="#0F172A" stroke-width="2"/><line x1="196" y1="215" x2="225" y2="285" stroke="#DC2626" stroke-width="2.5" stroke-dasharray="5 4"/><rect x="18" y="18" width="186" height="48" rx="4" fill="#FFFFFF" stroke="#DC2626" stroke-width="1.5"/><text x="28" y="38" fill="#DC2626" font-size="11" font-weight="700" font-family="sans-serif">위험 · 통로 내 자재 적치</text><text x="28" y="55" fill="#334155" font-size="10" font-family="sans-serif">유효폭 50cm 미만 · 조명 미점등</text>`;
  } else {
    body = `<rect width="400" height="300" fill="#CBD5E1"/><polygon points="0,0 110,65 110,210 0,300" fill="#94A3B8"/><polygon points="400,0 290,65 290,210 400,300" fill="#94A3B8"/><rect x="110" y="65" width="180" height="145" fill="#E2E8F0"/><polygon points="110,210 290,210 400,300 0,300" fill="#CBD5E1"/><rect x="155" y="18" width="90" height="14" rx="4" fill="#FEF08A" stroke="#D97706" stroke-width="1.5"/><polygon points="155,32 245,32 290,120 110,120" fill="#FEF9C3" opacity="0.35"/><line x1="145" y1="210" x2="85" y2="300" stroke="#F59E0B" stroke-width="5"/><line x1="255" y1="210" x2="315" y2="300" stroke="#F59E0B" stroke-width="5"/><text x="200" y="265" text-anchor="middle" fill="#0F172A" font-size="12" font-weight="700" font-family="sans-serif">안전통로 확보 (폭 1.2m)</text><rect x="18" y="18" width="186" height="48" rx="4" fill="#FFFFFF" stroke="#16A34A" stroke-width="1.5"/><text x="28" y="38" fill="#15803D" font-size="11" font-weight="700" font-family="sans-serif">조치완료 · 자재 이적 및 조도 확보</text><text x="28" y="55" fill="#334155" font-size="10" font-family="sans-serif">LED 작업등 설치 · 보행선 구획</text>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600">${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function SvgTechnicalScene({ kind }: { kind: string }) {
  if (kind === 'svg:crane_before') {
    return (
      <svg viewBox="0 0 400 300" className="h-full w-full bg-slate-100" role="img" aria-label="크레인 훅 해지장치 파손 현장 도해">
        <defs>
          <pattern id="diagRed" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="12" fill="#FEE2E2" />
            <rect x="6" width="6" height="12" fill="#FECACA" />
          </pattern>
        </defs>
        <rect width="400" height="300" fill="#E2E8F0" />
        {/* Sky / structural backdrop */}
        <rect x="0" y="0" width="400" height="210" fill="#CBD5E1" />
        <line x1="40" y1="0" x2="40" y2="210" stroke="#94A3B8" strokeWidth="4" />
        <line x1="360" y1="0" x2="360" y2="210" stroke="#94A3B8" strokeWidth="4" />
        <rect x="0" y="210" width="400" height="90" fill="#94A3B8" />
        {/* Wire rope */}
        <line x1="200" y1="0" x2="200" y2="75" stroke="#334155" strokeWidth="6" strokeDasharray="6 3" />
        {/* Pulley block */}
        <rect x="172" y="70" width="56" height="44" rx="6" fill="#D97706" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="200" cy="92" r="10" fill="#1E293B" />
        {/* Hook body */}
        <path
          d="M200 114 L200 142 C200 165, 232 165, 232 186 C232 206, 206 216, 186 206 C172 199, 170 184, 178 176"
          fill="none"
          stroke="#1E293B"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Broken latch callout */}
        <line x1="178" y1="158" x2="215" y2="146" stroke="#DC2626" strokeWidth="3" strokeDasharray="4 4" />
        <circle cx="195" cy="158" r="24" fill="none" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="5 3" />
        {/* Warning box */}
        <rect x="18" y="18" width="166" height="48" rx="4" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.5" />
        <text x="28" y="38" fill="#DC2626" fontSize="11" fontWeight="700">위험 · 해지장치 스프링 파손</text>
        <text x="28" y="55" fill="#334155" fontSize="10">훅 개방 상태 · 하부 통제선 미설치</text>
        {/* Ground unguarded hazard */}
        <rect x="120" y="232" width="160" height="42" rx="3" fill="url(#diagRed)" stroke="#DC2626" strokeWidth="1.5" />
        <text x="200" y="257" textAnchor="middle" fill="#991B1B" fontSize="11" fontWeight="700">하부 접근통제 미비 구역</text>
      </svg>
    );
  }

  if (kind === 'svg:crane_after') {
    return (
      <svg viewBox="0 0 400 300" className="h-full w-full bg-slate-100" role="img" aria-label="크레인 훅 해지장치 교체 및 안전구획 완료 도해">
        <rect width="400" height="210" fill="#E2E8F0" />
        <rect x="0" y="210" width="400" height="90" fill="#CBD5E1" />
        {/* Wire rope */}
        <line x1="200" y1="0" x2="200" y2="75" stroke="#334155" strokeWidth="6" strokeDasharray="6 3" />
        {/* Pulley block */}
        <rect x="172" y="70" width="56" height="44" rx="6" fill="#D97706" stroke="#0F172A" strokeWidth="2.5" />
        <circle cx="200" cy="92" r="10" fill="#1E293B" />
        {/* Hook body */}
        <path
          d="M200 114 L200 142 C200 165, 232 165, 232 186 C232 206, 206 216, 186 206 C172 199, 170 184, 178 176"
          fill="none"
          stroke="#1E293B"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Intact spring safety latch */}
        <line x1="200" y1="142" x2="177" y2="177" stroke="#16A34A" strokeWidth="5" strokeLinecap="round" />
        <circle cx="192" cy="158" r="24" fill="none" stroke="#16A34A" strokeWidth="2.5" />
        {/* Barricade cones & fence */}
        <line x1="60" y1="245" x2="340" y2="245" stroke="#D97706" strokeWidth="4" strokeDasharray="12 6" />
        <polygon points="70,268 82,232 94,268" fill="#EA580C" stroke="#0F172A" strokeWidth="1.5" />
        <polygon points="306,268 318,232 330,268" fill="#EA580C" stroke="#0F172A" strokeWidth="1.5" />
        <rect x="135" y="230" width="130" height="32" rx="3" fill="#0F172A" />
        <text x="200" y="250" textAnchor="middle" fill="#FBBF24" fontSize="11" fontWeight="700">인양반경 출입통제</text>
        <rect x="18" y="18" width="166" height="48" rx="4" fill="#FFFFFF" stroke="#16A34A" strokeWidth="1.5" />
        <text x="28" y="38" fill="#15803D" fontSize="11" fontWeight="700">조치완료 · 해지장치 신품 교체</text>
        <text x="28" y="55" fill="#334155" fontSize="10">정상 체결 확인 · 신호수 배치 완료</text>
      </svg>
    );
  }

  if (kind === 'svg:passage_before') {
    return (
      <svg viewBox="0 0 400 300" className="h-full w-full bg-slate-100" role="img" aria-label="가설통로 자재 적치 및 조도 미흡 현장 도해">
        {/* Concrete corridor */}
        <rect width="400" height="300" fill="#64748B" />
        <polygon points="0,0 110,65 110,210 0,300" fill="#475569" />
        <polygon points="400,0 290,65 290,210 400,300" fill="#475569" />
        <rect x="110" y="65" width="180" height="145" fill="#334155" />
        <polygon points="110,210 290,210 400,300 0,300" fill="#94A3B8" />
        {/* Cluttered pipes and timber blocking path */}
        <rect x="85" y="218" width="115" height="22" rx="2" fill="#B45309" stroke="#0F172A" strokeWidth="1.5" />
        <rect x="95" y="202" width="95" height="18" rx="2" fill="#D97706" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="245" cy="242" r="14" fill="#475569" stroke="#0F172A" strokeWidth="2" />
        <circle cx="272" cy="242" r="14" fill="#475569" stroke="#0F172A" strokeWidth="2" />
        <circle cx="258" cy="220" r="14" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
        {/* Narrow walkway alert */}
        <line x1="196" y1="215" x2="225" y2="285" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="5 4" />
        <rect x="18" y="18" width="186" height="48" rx="4" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.5" />
        <text x="28" y="38" fill="#DC2626" fontSize="11" fontWeight="700">위험 · 통로 내 자재 적치</text>
        <text x="28" y="55" fill="#334155" fontSize="10">유효폭 50cm 미만 · 조명 미점등</text>
      </svg>
    );
  }

  // passage_after
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full bg-slate-100" role="img" aria-label="가설통로 정리정돈 및 조명 보강 완료 도해">
      <rect width="400" height="300" fill="#CBD5E1" />
      <polygon points="0,0 110,65 110,210 0,300" fill="#94A3B8" />
      <polygon points="400,0 290,65 290,210 400,300" fill="#94A3B8" />
      <rect x="110" y="65" width="180" height="145" fill="#E2E8F0" />
      <polygon points="110,210 290,210 400,300 0,300" fill="#CBD5E1" />
      {/* LED light fixtures */}
      <rect x="155" y="18" width="90" height="14" rx="4" fill="#FEF08A" stroke="#D97706" strokeWidth="1.5" />
      <polygon points="155,32 245,32 290,120 110,120" fill="#FEF9C3" opacity="0.35" />
      {/* Clear yellow walkway lines */}
      <line x1="145" y1="210" x2="85" y2="300" stroke="#F59E0B" strokeWidth="5" />
      <line x1="255" y1="210" x2="315" y2="300" stroke="#F59E0B" strokeWidth="5" />
      <text x="200" y="265" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="700">안전통로 확보 (폭 1.2m)</text>
      <rect x="18" y="18" width="186" height="48" rx="4" fill="#FFFFFF" stroke="#16A34A" strokeWidth="1.5" />
      <text x="28" y="38" fill="#15803D" fontSize="11" fontWeight="700">조치완료 · 자재 이적 및 조도 확보</text>
      <text x="28" y="55" fill="#334155" fontSize="10">LED 작업등 설치 · 보행선 구획</text>
    </svg>
  );
}

export const InspectionPhoto: React.FC<InspectionPhotoProps> = ({
  src,
  alt,
  badgeLabel,
  emptyHint,
  onEmptyClick,
  printMode = false,
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const badgeTone =
    badgeLabel === '개선 전'
      ? 'bg-slate-900/90 text-white'
      : 'bg-emerald-700/90 text-white';

  if (!src) {
    if (printMode) {
      return (
        <div className="relative flex aspect-[4/3] w-full flex-col items-center justify-center border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
          <span className="text-xs font-semibold text-slate-500">조치 진행 중</span>
          <span className="mt-1 text-[11px] text-slate-400">개선 조치 완료 후 사진 첨부 예정</span>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={onEmptyClick}
        disabled={!onEmptyClick}
        className={`group relative flex aspect-[4/3] w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 text-center transition-colors ${
          onEmptyClick ? 'cursor-pointer hover:border-amber-500 hover:bg-amber-50/40' : 'cursor-default'
        }`}
      >
        <span className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-md bg-white text-slate-500 shadow-xs ring-1 ring-slate-200 group-hover:text-amber-600">
          <Camera className="h-4 w-4" />
        </span>
        <span className="text-xs font-semibold text-slate-700">
          {badgeLabel} 사진 미등록
        </span>
        <span className="mt-1 text-[11px] text-slate-500">
          {emptyHint || '클릭하여 개선 후 사진 등록'}
        </span>
      </button>
    );
  }

  if (src.startsWith('svg:')) {
    return (
      <div className={`relative aspect-[4/3] w-full overflow-hidden border border-slate-200 bg-slate-100 ${printMode ? 'print-photo-frame' : 'rounded-lg'}`}>
        <SvgTechnicalScene kind={src} />
        <span
          className={`absolute top-2 left-2 px-2 py-0.5 text-[11px] font-semibold tracking-tight ${
            printMode ? 'rounded-xs' : 'rounded'
          } ${badgeTone}`}
        >
          {badgeLabel}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative aspect-[4/3] w-full overflow-hidden border border-slate-200 bg-slate-100 ${printMode ? 'print-photo-frame' : 'rounded-lg'}`}>
      {imgError ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 p-4 text-center text-slate-500">
          <ImageOff className="mb-1.5 h-5 w-5 text-slate-400" />
          <span className="text-xs font-medium">{alt}</span>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      )}
      <span
        className={`absolute top-2 left-2 px-2 py-0.5 text-[11px] font-semibold tracking-tight ${
          printMode ? 'rounded-xs' : 'rounded'
        } ${badgeTone}`}
      >
        {badgeLabel}
      </span>
    </div>
  );
};
