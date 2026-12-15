import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Columns2,
  MoveHorizontal,
  Pencil,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { evaluateRisk, SafetyInspection } from '../types/safety';
import { getSvgSceneDataUrl, InspectionPhoto } from './InspectionPhoto';
import { SignaturePad } from './SignaturePad';

interface BeforeAfterCompareModalProps {
  item: SafetyInspection | null;
  onClose: () => void;
  onEditItem: (item: SafetyInspection) => void;
  onUpdateCompletion?: (
    id: string,
    payload: {
      completedAt?: string;
      actionVerifier?: string;
      actionSignature?: string;
    }
  ) => void;
}

type CompareMode = 'side-by-side' | 'slider';

function resolveRenderableSrc(src: string): string {
  if (!src) return '';
  return src.startsWith('svg:') ? getSvgSceneDataUrl(src) : src;
}

export const BeforeAfterCompareModal: React.FC<BeforeAfterCompareModalProps> = ({
  item,
  onClose,
  onEditItem,
  onUpdateCompletion,
}) => {
  const [mode, setMode] = useState<CompareMode>('side-by-side');
  const [sliderPercent, setSliderPercent] = useState<number>(50);
  const [isDraggingSlider, setIsDraggingSlider] = useState(false);
  const [isEditingStamp, setIsEditingStamp] = useState(false);
  const [completedAtDraft, setCompletedAtDraft] = useState('');
  const [verifierDraft, setVerifierDraft] = useState('');
  const [signatureDraft, setSignatureDraft] = useState('');

  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!item) return;
    setIsEditingStamp(false);
    setCompletedAtDraft(item.completedAt ?? '');
    setVerifierDraft(item.actionVerifier ?? '');
    setSignatureDraft(item.actionSignature ?? '');
  }, [item]);

  if (!item) return null;

  const risk = evaluateRisk(item.frequency, item.severity);
  const beforeRenderSrc = resolveRenderableSrc(item.beforeImage);
  const afterRenderSrc = resolveRenderableSrc(item.afterImage);

  const hasWatermarkInfo = Boolean(
    item.completedAt || item.actionVerifier || item.actionSignature
  );

  const updateSliderFromClientX = (clientX: number) => {
    const container = overlayRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = ((clientX - rect.left) / rect.width) * 100;
    setSliderPercent(Math.max(0, Math.min(100, Math.round(ratio * 10) / 10)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingSlider(true);
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSlider) return;
    updateSliderFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    setIsDraggingSlider(false);
  };

  const fillNowTimestamp = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    setCompletedAtDraft(`${yyyy}-${mm}-${dd} ${hh}:${min}`);
  };

  const handleSaveStamp = () => {
    if (!onUpdateCompletion) return;
    onUpdateCompletion(item.id, {
      completedAt: completedAtDraft.trim() || undefined,
      actionVerifier: verifierDraft.trim() || undefined,
      actionSignature: signatureDraft || undefined,
    });
    setIsEditingStamp(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 sm:items-center sm:p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
              <span className="font-mono-tabular font-semibold text-amber-400">
                {item.docNumber}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.trade}</span>
              <span aria-hidden="true">·</span>
              <span>{item.contractor}</span>
              <span aria-hidden="true">·</span>
              <span>
                위험등급 {risk.grade} ({risk.score}점)
              </span>
            </div>
            <h2
              id="compare-modal-title"
              className="mt-0.5 truncate text-sm font-semibold sm:text-base"
            >
              개선 전·후 1:1 대조 뷰어 — {item.zone}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setMode('side-by-side')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'side-by-side'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>나란히 비교</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('slider')}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'slider'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>슬라이더 겹쳐 비교</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="1:1 대조 뷰어 닫기"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {mode === 'side-by-side' ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">
                    개선 전 (위험 지적·마킹 부위)
                  </span>
                  <span className="font-mono-tabular text-slate-500">
                    점검일 {item.date}
                  </span>
                </div>
                <InspectionPhoto
                  src={item.beforeImage}
                  alt={`${item.zone} 개선 전 사진`}
                  badgeLabel="개선 전"
                />
                <p className="text-xs leading-relaxed text-slate-700">
                  {item.description}
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-800">
                    개선 후 (시정조치 완료 결과)
                  </span>
                  <span className="font-mono-tabular text-slate-500">
                    상태: {item.status}
                  </span>
                </div>
                <div className="relative">
                  <InspectionPhoto
                    src={item.afterImage}
                    alt={`${item.zone} 개선 후 사진`}
                    badgeLabel="개선 후"
                    emptyHint="개선 후 사진을 등록하면 1:1 비교가 가능합니다"
                    onEmptyClick={() => {
                      onClose();
                      onEditItem(item);
                    }}
                  />
                  {item.afterImage && hasWatermarkInfo && (
                    <div className="pointer-events-none absolute right-2 bottom-2 max-w-[85%] rounded bg-slate-900/80 px-2.5 py-1.5 text-right text-[11px] text-white backdrop-blur-xs">
                      {item.completedAt && (
                        <p className="font-mono-tabular font-semibold text-amber-300">
                          조치완료 {item.completedAt}
                        </p>
                      )}
                      {item.actionVerifier && (
                        <p className="truncate text-[10px] text-slate-100">
                          {item.actionVerifier}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-slate-700">
                  {item.actionPlan || '시정조치 진행 중 (완료 후 조치 내용 입력)'}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {!beforeRenderSrc || !afterRenderSrc ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    슬라이더 겹쳐 비교를 위해 개선 전·후 사진이 모두 필요합니다.
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    현재 {!beforeRenderSrc ? '개선 전' : '개선 후'} 사진이 미등록 상태입니다. 나란히 비교 탭에서 확인하거나 사진을 먼저 등록해 주세요.
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMode('side-by-side')}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      나란히 비교로 전환
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditItem(item);
                      }}
                      className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      사진 등록하러 가기
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl space-y-3">
                  {/* Interactive Overlay Container */}
                  <div
                    ref={overlayRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className="relative aspect-[4/3] w-full cursor-ew-resize select-none overflow-hidden rounded-xl border border-slate-300 bg-slate-900 touch-none"
                  >
                    {/* Right layer: After */}
                    <img
                      src={afterRenderSrc}
                      alt={`${item.zone} 개선 후 사진`}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />

                    {/* Left layer: Before (clipped by sliderPercent) */}
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{
                        clipPath: `inset(0 ${100 - sliderPercent}% 0 0)`,
                      }}
                    >
                      <img
                        src={beforeRenderSrc}
                        alt={`${item.zone} 개선 전 사진`}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Labels */}
                    <span className="pointer-events-none absolute top-3 left-3 rounded bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-white">
                      개선 전 (지적·마킹)
                    </span>
                    <span className="pointer-events-none absolute top-3 right-3 rounded bg-emerald-700/90 px-2.5 py-1 text-xs font-semibold text-white">
                      개선 후 (조치결과)
                    </span>

                    {/* After Watermark Stamp */}
                    {hasWatermarkInfo && (
                      <div className="pointer-events-none absolute right-3 bottom-3 rounded bg-slate-900/80 px-2.5 py-1.5 text-right text-[11px] text-white">
                        {item.completedAt && (
                          <p className="font-mono-tabular font-semibold text-amber-300">
                            조치완료 {item.completedAt}
                          </p>
                        )}
                        {item.actionVerifier && (
                          <p className="text-[10px] text-slate-100">
                            {item.actionVerifier}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Divider Line & Handle */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(15,23,42,0.75)]"
                      style={{ left: `${sliderPercent}%` }}
                    >
                      <div className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-amber-600 text-white shadow-lg">
                        <MoveHorizontal className="h-4 w-4" />
                      </div>
                    </div>
                  </div>

                  {/* Accessible Range Slider Bar */}
                  <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5">
                    <span className="whitespace-nowrap text-xs font-semibold text-slate-700">
                      개선 전
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sliderPercent}
                      onChange={(e) => setSliderPercent(Number(e.target.value))}
                      aria-label="개선 전후 비교 슬라이더"
                      className="h-2 flex-1 cursor-pointer accent-amber-600"
                    />
                    <span className="whitespace-nowrap text-xs font-semibold text-emerald-700">
                      개선 후
                    </span>
                  </div>

                  {/* Paired Details */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                      <p className="font-semibold text-slate-500">지적사항 (개선 전)</p>
                      <p className="mt-1 leading-relaxed text-slate-800">{item.description}</p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                      <p className="font-semibold text-emerald-700">시정조치 결과 (개선 후)</p>
                      <p className="mt-1 leading-relaxed text-slate-800">
                        {item.actionPlan || '조치 결과 미입력'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Completion Timestamp & Verifier Confirmation Strip */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="font-semibold text-slate-800">
                  조치 완료 일시 및 확인 표기
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  |
                </span>
                <span className="font-mono-tabular text-slate-700">
                  {item.completedAt || '일시 미입력'}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="font-medium text-slate-700">
                  {item.actionVerifier || '확인 표기 미입력'}
                </span>
                {item.actionSignature && (
                  <img
                    src={item.actionSignature}
                    alt="확인자 서명"
                    className="h-7 rounded border border-slate-200 bg-white px-1"
                  />
                )}
              </div>

              {onUpdateCompletion && (
                <button
                  type="button"
                  onClick={() => setIsEditingStamp((v) => !v)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {isEditingStamp ? '편집 닫기' : '조치 일시·서명 입력'}
                </button>
              )}
            </div>

            {isEditingStamp && onUpdateCompletion && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      조치 완료 일시
                    </label>
                    <button
                      type="button"
                      onClick={fillNowTimestamp}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-amber-50"
                    >
                      <Clock className="h-3 w-3 text-amber-600" />
                      <span>현재 일시</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={completedAtDraft}
                    onChange={(e) => setCompletedAtDraft(e.target.value)}
                    placeholder="예: 2026-12-15 15:20"
                    className="font-mono-tabular mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    조치자·확인자 확인 표기
                  </label>
                  <input
                    type="text"
                    value={verifierDraft}
                    onChange={(e) => setVerifierDraft(e.target.value)}
                    placeholder="예: 안전보건관리팀 확인 · 협력업체 소장(인)"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <SignaturePad
                    value={signatureDraft}
                    onChange={(url) => setSignatureDraft(url)}
                  />
                </div>

                <div className="flex justify-end sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleSaveStamp}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>조치 일시·확인 저장</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <p className="text-xs text-slate-500">법규 기준: {item.regulation}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditItem(item);
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>사진 마킹·수정</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
