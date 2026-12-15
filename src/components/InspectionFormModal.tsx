import React, { useEffect, useRef, useState } from 'react';
import { Clock, Highlighter, ImagePlus, PenTool, Sparkles, Upload, X } from 'lucide-react';
import { SAMPLE_PHOTO_PRESETS } from '../data/sampleData';
import {
  ActionStatus,
  evaluateRisk,
  FREQUENCY_LABELS,
  MarkupAnnotation,
  SafetyInspection,
  SEVERITY_LABELS,
  STATUS_LIST,
  TRADE_LIST,
  TRADE_REGULATIONS,
  TradeType,
  ZONE_PRESETS,
} from '../types/safety';
import { compressImageFile } from '../utils/exportUtils';
import { InspectionPhoto } from './InspectionPhoto';
import { PhotoMarkupModal } from './PhotoMarkupModal';
import { SignaturePad } from './SignaturePad';

interface InspectionFormModalProps {
  isOpen: boolean;
  editingItem: SafetyInspection | null;
  nextDocNumber: string;
  onClose: () => void;
  onSave: (data: Omit<SafetyInspection, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
}

const TRADE_SAMPLE_IMAGES: Record<TradeType, { before: string; after: string }> = {
  '가설·비계': {
    before: SAMPLE_PHOTO_PRESETS.scaffoldBefore,
    after: SAMPLE_PHOTO_PRESETS.scaffoldAfter,
  },
  '추락·개구부': {
    before: SAMPLE_PHOTO_PRESETS.openingBefore,
    after: SAMPLE_PHOTO_PRESETS.openingAfter,
  },
  '전기·화재': {
    before: SAMPLE_PHOTO_PRESETS.electricalBefore,
    after: SAMPLE_PHOTO_PRESETS.electricalAfter,
  },
  '장비·양중': {
    before: SAMPLE_PHOTO_PRESETS.craneBefore,
    after: SAMPLE_PHOTO_PRESETS.craneAfter,
  },
  '통행·정리정돈': {
    before: SAMPLE_PHOTO_PRESETS.passageBefore,
    after: SAMPLE_PHOTO_PRESETS.passageAfter,
  },
};

export const InspectionFormModal: React.FC<InspectionFormModalProps> = ({
  isOpen,
  editingItem,
  nextDocNumber,
  onClose,
  onSave,
}) => {
  const today = new Date().toISOString().slice(0, 10);

  const [docNumber, setDocNumber] = useState(nextDocNumber);
  const [date, setDate] = useState(today);
  const [zone, setZone] = useState('');
  const [trade, setTrade] = useState<TradeType>('가설·비계');
  const [contractor, setContractor] = useState('');
  const [status, setStatus] = useState<ActionStatus>('시정요청');
  const [dueDate, setDueDate] = useState(today);
  const [frequency, setFrequency] = useState<1 | 2 | 3>(2);
  const [severity, setSeverity] = useState<1 | 2 | 3>(3);
  const [description, setDescription] = useState('');
  const [regulation, setRegulation] = useState('');
  const [actionPlan, setActionPlan] = useState('');
  const [beforeImage, setBeforeImage] = useState('');
  const [afterImage, setAfterImage] = useState('');
  const [beforeRawImage, setBeforeRawImage] = useState('');
  const [beforeMarkups, setBeforeMarkups] = useState<MarkupAnnotation[]>([]);
  const [afterRawImage, setAfterRawImage] = useState('');
  const [afterMarkups, setAfterMarkups] = useState<MarkupAnnotation[]>([]);
  const [completedAt, setCompletedAt] = useState('');
  const [actionVerifier, setActionVerifier] = useState('');
  const [actionSignature, setActionSignature] = useState('');
  const [showSignPad, setShowSignPad] = useState(false);

  const [formError, setFormError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [markupTarget, setMarkupTarget] = useState<'before' | 'after' | null>(null);

  const beforeInputRef = useRef<HTMLInputElement>(null);
  const afterInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setShowSignPad(false);
    if (editingItem) {
      setDocNumber(editingItem.docNumber);
      setDate(editingItem.date);
      setZone(editingItem.zone);
      setTrade(editingItem.trade);
      setContractor(editingItem.contractor);
      setStatus(editingItem.status);
      setDueDate(editingItem.dueDate);
      setFrequency(editingItem.frequency);
      setSeverity(editingItem.severity);
      setDescription(editingItem.description);
      setRegulation(editingItem.regulation);
      setActionPlan(editingItem.actionPlan);
      setBeforeImage(editingItem.beforeImage);
      setAfterImage(editingItem.afterImage);
      setBeforeRawImage(editingItem.beforeRawImage ?? '');
      setBeforeMarkups(editingItem.beforeMarkups ?? []);
      setAfterRawImage(editingItem.afterRawImage ?? '');
      setAfterMarkups(editingItem.afterMarkups ?? []);
      setCompletedAt(editingItem.completedAt ?? '');
      setActionVerifier(editingItem.actionVerifier ?? '');
      setActionSignature(editingItem.actionSignature ?? '');
    } else {
      const defaultRule = TRADE_REGULATIONS['가설·비계'][0];
      setDocNumber(nextDocNumber);
      setDate(today);
      setZone('');
      setTrade('가설·비계');
      setContractor('');
      setStatus('시정요청');
      setDueDate(today);
      setFrequency(2);
      setSeverity(3);
      setDescription('');
      setRegulation(`${defaultRule.article}: ${defaultRule.summary}`);
      setActionPlan('');
      setBeforeImage('');
      setAfterImage('');
      setBeforeRawImage('');
      setBeforeMarkups([]);
      setAfterRawImage('');
      setAfterMarkups([]);
      setCompletedAt('');
      setActionVerifier('');
      setActionSignature('');
    }
  }, [isOpen, editingItem, nextDocNumber, today]);

  if (!isOpen) return null;

  const risk = evaluateRisk(frequency, severity);
  const recommendedRules = TRADE_REGULATIONS[trade];

  const handleTradeChange = (newTrade: TradeType) => {
    setTrade(newTrade);
    if (!editingItem) {
      const topRule = TRADE_REGULATIONS[newTrade][0];
      setRegulation(`${topRule.article}: ${topRule.summary}`);
    }
  };

  const applyRegulationTemplate = (idx: number) => {
    const tpl = recommendedRules[idx];
    if (!tpl) return;
    setRegulation(`${tpl.article}: ${tpl.summary}`);
    if (!actionPlan.trim()) {
      setActionPlan(tpl.recommendedAction);
    }
  };

  const formatCurrentDateTime = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  const handleFileUpload = async (
    file: File | undefined,
    target: 'before' | 'after'
  ) => {
    if (!file) return;
    setIsUploading(true);
    setFormError('');
    try {
      const compressed = await compressImageFile(file);
      if (target === 'before') {
        setBeforeImage(compressed);
        setBeforeRawImage(compressed);
        setBeforeMarkups([]);
      } else {
        setAfterImage(compressed);
        setAfterRawImage(compressed);
        setAfterMarkups([]);
        if (status === '시정요청') {
          setStatus('조치완료');
          if (!completedAt) {
            setCompletedAt(formatCurrentDateTime());
          }
        }
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : '이미지 처리 중 오류가 발생했습니다.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>,
    target: 'before' | 'after'
  ) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileUpload(file, target);
    }
  };

  const handleFillSamplePhotos = () => {
    const pair = TRADE_SAMPLE_IMAGES[trade];
    setBeforeImage(pair.before);
    setBeforeRawImage(pair.before);
    setBeforeMarkups([]);
    setAfterImage(pair.after);
    setAfterRawImage(pair.after);
    setAfterMarkups([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zone.trim()) {
      setFormError('현장 구역을 입력해 주세요.');
      return;
    }
    if (!contractor.trim()) {
      setFormError('담당 협력업체명을 입력해 주세요.');
      return;
    }
    if (!description.trim()) {
      setFormError('지적사항 상세 내용을 입력해 주세요.');
      return;
    }

    onSave(
      {
        docNumber: docNumber.trim() || nextDocNumber,
        date,
        zone: zone.trim(),
        trade,
        contractor: contractor.trim(),
        description: description.trim(),
        regulation: regulation.trim(),
        actionPlan: actionPlan.trim(),
        dueDate,
        status,
        frequency,
        severity,
        beforeImage,
        afterImage,
        beforeRawImage: beforeRawImage || undefined,
        beforeMarkups: beforeMarkups.length > 0 ? beforeMarkups : undefined,
        afterRawImage: afterRawImage || undefined,
        afterMarkups: afterMarkups.length > 0 ? afterMarkups : undefined,
        completedAt: completedAt.trim() || undefined,
        actionVerifier: actionVerifier.trim() || undefined,
        actionSignature: actionSignature || undefined,
      },
      editingItem?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspection-form-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div>
            <h2 id="inspection-form-title" className="text-base font-semibold sm:text-lg">
              {editingItem ? `점검 내역 수정 (${editingItem.docNumber})` : '현장 지적사항 신규 등록'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              현장 구역·공종·안전시설물 중심 기록 (개인정보 입력 불필요)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          {/* Section 1: Basic Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                관리번호
              </label>
              <input
                type="text"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                점검일자
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                시정조치 기한
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                현장 구역 (위치) <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={zone}
                onChange={(e) => setZone(e.target.value)}
                placeholder="예: 101동 지상 5층 외벽 시스템비계"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ZONE_PRESETS.slice(0, 4).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setZone(preset)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-amber-400 hover:bg-amber-50 hover:text-slate-900"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                담당 협력업체명 <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={contractor}
                onChange={(e) => setContractor(e.target.value)}
                placeholder="예: (주)태성가설산업"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {STATUS_LIST.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatus(st)}
                    className={`rounded-md border py-1.5 text-xs font-semibold transition-colors ${
                      status === st
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Trade selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              공종 선택
            </label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {TRADE_LIST.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTradeChange(t)}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    trade === t
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: 3x3 Risk Assessment Matrix */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  3×3 위험성 평가 자동 판정
                </h3>
                <p className="text-xs text-slate-500">
                  빈도(가능성 1~3)와 강도(중대성 1~3)를 선택하면 등급이 즉시 계산됩니다.
                </p>
              </div>
              <div
                className={`rounded-lg border px-3.5 py-2 text-right ${
                  risk.grade === '상'
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : risk.grade === '중'
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <p className="font-mono-tabular text-sm font-bold">
                  {risk.grade}등급 ({risk.score}점)
                </p>
                <p className="text-[11px] font-medium">{risk.actionGuide}</p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* Selectors */}
              <div className="space-y-3 lg:col-span-7">
                <div>
                  <span className="text-xs font-semibold text-slate-700">
                    빈도 (발생 가능성)
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFrequency(f)}
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          frequency === f
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold">{FREQUENCY_LABELS[f].title}</p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            frequency === f ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {FREQUENCY_LABELS[f].desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-700">
                    강도 (피해 중대성)
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSeverity(s)}
                        className={`rounded-lg border p-2.5 text-left transition-colors ${
                          severity === s
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <p className="text-xs font-bold">{SEVERITY_LABELS[s].title}</p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            severity === s ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {SEVERITY_LABELS[s].desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Interactive 3x3 Grid Matrix */}
              <div className="lg:col-span-5">
                <span className="text-xs font-semibold text-slate-700">
                  3×3 매트릭스 (클릭하여 바로 선택)
                </span>
                <div className="mt-1.5 overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                  <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
                    <div className="py-1 font-semibold text-slate-400">빈도\강도</div>
                    <div className="py-1 font-semibold text-slate-600">강도 1</div>
                    <div className="py-1 font-semibold text-slate-600">강도 2</div>
                    <div className="py-1 font-semibold text-slate-600">강도 3</div>

                    {([3, 2, 1] as const).map((f) => (
                      <React.Fragment key={f}>
                        <div className="flex items-center justify-center font-semibold text-slate-600">
                          빈도 {f}
                        </div>
                        {([1, 2, 3] as const).map((s) => {
                          const cell = evaluateRisk(f, s);
                          const isSelected = frequency === f && severity === s;
                          const cellColor =
                            cell.grade === '상'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : cell.grade === '중'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200';
                          return (
                            <button
                              key={`${f}-${s}`}
                              type="button"
                              onClick={() => {
                                setFrequency(f);
                                setSeverity(s);
                              }}
                              className={`font-mono-tabular rounded border py-2 font-semibold transition-all ${cellColor} ${
                                isSelected
                                  ? 'ring-2 ring-slate-900 ring-offset-1 font-bold'
                                  : 'opacity-80 hover:opacity-100'
                              }`}
                            >
                              {cell.grade} ({cell.score})
                            </button>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Description & KOSHA Regulation */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                지적사항 상세 내용 <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="현장에서 확인된 불안전한 상태 또는 시설물 미비 사항을 구체적으로 입력하세요."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  산업안전보건기준에 관한 규칙 핵심 준수사항 ({trade} 추천)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {recommendedRules.map((tpl, idx) => (
                    <button
                      key={tpl.article}
                      type="button"
                      onClick={() => applyRegulationTemplate(idx)}
                      className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <Sparkles className="h-3 w-3 text-amber-600" />
                      <span>추천 기준 {idx + 1} 적용</span>
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                value={regulation}
                onChange={(e) => setRegulation(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                시정조치 내용 및 결과
              </label>
              <textarea
                rows={2}
                value={actionPlan}
                onChange={(e) => setActionPlan(e.target.value)}
                placeholder="개선 조치 방향 또는 완료된 안전조치 결과를 입력하세요."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
              />
            </div>

            {/* Completion Timestamp & Verifier Confirmation (Non-PII) */}
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    조치 완료 일시
                  </label>
                  <button
                    type="button"
                    onClick={() => setCompletedAt(formatCurrentDateTime())}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:bg-amber-50"
                  >
                    <Clock className="h-3 w-3 text-amber-600" />
                    <span>현재 일시 채우기</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={completedAt}
                  onChange={(e) => setCompletedAt(e.target.value)}
                  placeholder="예: 2026-12-15 15:20"
                  className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    조치자·확인자 확인 표기 (서명)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSignPad((v) => !v)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:bg-amber-50"
                  >
                    <PenTool className="h-3 w-3 text-slate-600" />
                    <span>{showSignPad ? '서명패드 닫기' : actionSignature ? '서명 보기·수정' : '터치 서명'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={actionVerifier}
                  onChange={(e) => setActionVerifier(e.target.value)}
                  placeholder="예: 안전보건관리팀 확인 · 협력업체 소장(인)"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[
                    '안전보건관리팀 확인 완료',
                    '시공사·협력업체 합동확인(인)',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setActionVerifier(preset)}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 hover:border-amber-400 hover:text-slate-900"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {showSignPad && (
                <div className="sm:col-span-2">
                  <SignaturePad
                    value={actionSignature}
                    onChange={(dataUrl) => setActionSignature(dataUrl)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Before / After Photos */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  개선 전·후 현장 사진 등록
                </h3>
                <p className="text-xs text-slate-500">
                  사진을 드래그하거나 선택하세요. 모바일 촬영 사진도 자동 용량 최적화됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={handleFillSamplePhotos}
                className="inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-amber-400 hover:bg-amber-50 hover:text-slate-900"
              >
                <ImagePlus className="h-3.5 w-3.5 text-amber-600" />
                <span>샘플 현장 사진 자동 채우기</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Before Upload */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, 'before')}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    개선 전 (Before)
                  </span>
                  {beforeImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setBeforeImage('');
                        setBeforeRawImage('');
                        setBeforeMarkups([]);
                      }}
                      className="text-[11px] font-medium text-red-600 hover:underline"
                    >
                      사진 삭제
                    </button>
                  )}
                </div>
                <InspectionPhoto
                  src={beforeImage}
                  alt="개선 전 현장 사진 미리보기"
                  badgeLabel="개선 전"
                  emptyHint="파일 선택 또는 드래그하여 업로드"
                  onEmptyClick={() => beforeInputRef.current?.click()}
                />
                <input
                  ref={beforeInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], 'before')}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => beforeInputRef.current?.click()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{beforeImage ? '사진 교체' : '개선 전 사진 업로드'}</span>
                  </button>
                  {beforeImage && (
                    <button
                      type="button"
                      onClick={() => setMarkupTarget('before')}
                      className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <Highlighter className="h-3.5 w-3.5" />
                      <span>
                        {beforeMarkups.length > 0
                          ? `마킹 재편집 (${beforeMarkups.length})`
                          : '위험부위 표시'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* After Upload */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDrop(e, 'after')}
                className="space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    개선 후 (After)
                  </span>
                  {afterImage && (
                    <button
                      type="button"
                      onClick={() => {
                        setAfterImage('');
                        setAfterRawImage('');
                        setAfterMarkups([]);
                      }}
                      className="text-[11px] font-medium text-red-600 hover:underline"
                    >
                      사진 삭제
                    </button>
                  )}
                </div>
                <InspectionPhoto
                  src={afterImage}
                  alt="개선 후 현장 사진 미리보기"
                  badgeLabel="개선 후"
                  emptyHint="조치 완료 후 개선 사진 업로드"
                  onEmptyClick={() => afterInputRef.current?.click()}
                />
                <input
                  ref={afterInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], 'after')}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => afterInputRef.current?.click()}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{afterImage ? '사진 교체' : '개선 후 사진 업로드'}</span>
                  </button>
                  {afterImage && (
                    <button
                      type="button"
                      onClick={() => setMarkupTarget('after')}
                      className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <Highlighter className="h-3.5 w-3.5" />
                      <span>
                        {afterMarkups.length > 0
                          ? `마킹 재편집 (${afterMarkups.length})`
                          : '위험부위 표시'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="min-h-[44px] rounded-lg bg-amber-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-50"
            >
              {editingItem ? '수정 내용 저장' : '지적사항 등록 완료'}
            </button>
          </div>
        </form>
      </div>

      <PhotoMarkupModal
        isOpen={markupTarget !== null}
        baseImageSrc={
          markupTarget === 'before'
            ? beforeRawImage || beforeImage
            : afterRawImage || afterImage
        }
        initialLayers={markupTarget === 'before' ? beforeMarkups : afterMarkups}
        title={markupTarget === 'before' ? '개선 전(Before) 사진' : '개선 후(After) 사진'}
        onClose={() => setMarkupTarget(null)}
        onSave={(markedDataUrl, savedLayers, baseRawSrc) => {
          if (markupTarget === 'before') {
            setBeforeImage(markedDataUrl);
            setBeforeRawImage(baseRawSrc);
            setBeforeMarkups(savedLayers);
          } else if (markupTarget === 'after') {
            setAfterImage(markedDataUrl);
            setAfterRawImage(baseRawSrc);
            setAfterMarkups(savedLayers);
          }
          setMarkupTarget(null);
        }}
      />
    </div>
  );
};
