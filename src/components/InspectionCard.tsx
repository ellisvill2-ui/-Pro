import React, { useState } from 'react';
import {
  Check,
  Columns2,
  FileText,
  MessageSquareShare,
  Pencil,
  Trash2,
} from 'lucide-react';
import {
  ActionStatus,
  evaluateRisk,
  SafetyInspection,
  STATUS_LIST,
} from '../types/safety';
import { InspectionPhoto } from './InspectionPhoto';

interface InspectionCardProps {
  item: SafetyInspection;
  selected: boolean;
  onToggleSelect: (id: string) => void;
  onStatusChange: (id: string, status: ActionStatus) => void;
  onCopyKakao: (item: SafetyInspection) => void;
  onOpenNotice: (item: SafetyInspection) => void;
  onCompare: (item: SafetyInspection) => void;
  onEdit: (item: SafetyInspection) => void;
  onDelete: (id: string) => void;
}

export const InspectionCard: React.FC<InspectionCardProps> = ({
  item,
  selected,
  onToggleSelect,
  onStatusChange,
  onCopyKakao,
  onOpenNotice,
  onCompare,
  onEdit,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [justCopied, setJustCopied] = useState(false);
  const risk = evaluateRisk(item.frequency, item.severity);

  const riskTextColor =
    risk.grade === '상'
      ? 'text-red-600'
      : risk.grade === '중'
      ? 'text-amber-600'
      : 'text-slate-600';

  const statusTextColor =
    item.status === '조치완료'
      ? 'text-emerald-700'
      : item.status === '조치중'
      ? 'text-amber-600'
      : 'text-red-600';

  const handleKakaoClick = () => {
    onCopyKakao(item);
    setJustCopied(true);
    window.setTimeout(() => setJustCopied(false), 1800);
  };

  return (
    <article
      className={`rounded-xl border bg-white p-4 transition-colors sm:p-6 ${
        selected ? 'border-amber-500 ring-1 ring-amber-500/30' : 'border-slate-200'
      }`}
    >
      {/* Header row: selection + unboxed metadata + risk & status controls */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <label className="mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center">
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onToggleSelect(item.id)}
                aria-label={`${item.docNumber} 보고서 출력 선택`}
                className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-amber-500"
              />
            </label>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {item.docNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{item.date}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-slate-700">{item.trade}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-600">{item.contractor}</span>
              </div>
              <h3 className="mt-1 text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
                {item.zone}
              </h3>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pl-8 lg:pl-0">
          <div className="text-right">
            <p className={`text-xs font-semibold tabular-nums ${riskTextColor}`}>
              위험등급 {risk.grade} ({risk.score}점)
            </p>
            <p className="text-[11px] text-slate-500">{risk.actionGuide}</p>
          </div>

          <div className="h-7 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {STATUS_LIST.map((st) => {
              const active = item.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onStatusChange(item.id, st)}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? `bg-white shadow-xs ${statusTextColor}`
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Body: Before/After Photos + Inspection details */}
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Before / After visual comparison */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-6">
          <InspectionPhoto
            src={item.beforeImage}
            alt={`${item.zone} 개선 전 사진`}
            badgeLabel="개선 전"
            emptyHint="클릭하여 개선 전 사진 등록"
            onEmptyClick={() => onEdit(item)}
          />
          <InspectionPhoto
            src={item.afterImage}
            alt={`${item.zone} 개선 후 사진`}
            badgeLabel="개선 후"
            emptyHint="클릭하여 개선 후 사진 등록"
            onEmptyClick={() => onEdit(item)}
          />
        </div>

        {/* Details & regulations */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-6">
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-500">지적사항</p>
              <p className="mt-1 leading-relaxed text-slate-800">{item.description}</p>
            </div>

            <div className="border-t border-slate-100 pt-2.5">
              <p className="text-xs font-semibold text-slate-500">
                산업안전보건기준 준수사항
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                {item.regulation}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">시정조치 내용</p>
                <span className="font-mono-tabular text-xs font-medium text-slate-600">
                  시정기한 {item.dueDate}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {item.actionPlan || '협력업체 조치 진행 중 (완료 후 내용 입력)'}
              </p>
              {(item.completedAt ||
                item.actionVerifier ||
                (item.beforeMarkups?.length ?? 0) + (item.afterMarkups?.length ?? 0) > 0) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                  {item.completedAt && (
                    <span className="font-mono-tabular text-emerald-700">
                      조치완료 {item.completedAt}
                    </span>
                  )}
                  {item.completedAt && item.actionVerifier && (
                    <span aria-hidden="true">·</span>
                  )}
                  {item.actionVerifier && <span>{item.actionVerifier}</span>}
                  {((item.beforeMarkups?.length ?? 0) + (item.afterMarkups?.length ?? 0)) > 0 && (
                    <>
                      {(item.completedAt || item.actionVerifier) && (
                        <span aria-hidden="true">·</span>
                      )}
                      <span className="font-mono-tabular text-slate-600">
                        마킹 레이어 {(item.beforeMarkups?.length ?? 0) + (item.afterMarkups?.length ?? 0)}건
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleKakaoClick}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
              >
                {justCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    <span>문구 복사됨</span>
                  </>
                ) : (
                  <>
                    <MessageSquareShare className="h-3.5 w-3.5 text-amber-700" />
                    <span>카톡 조치요청 복사</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenNotice(item)}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <FileText className="h-3.5 w-3.5 text-slate-500" />
                <span>시정조치 요구서</span>
              </button>

              <button
                type="button"
                onClick={() => onCompare(item)}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <Columns2 className="h-3.5 w-3.5 text-slate-500" />
                <span>개선 전/후 1:1 비교</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                <Pencil className="h-3.5 w-3.5 text-slate-500" />
                <span>수정·사진등록</span>
              </button>

              {confirmDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="inline-flex min-h-[40px] items-center whitespace-nowrap shrink-0 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    삭제 확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="inline-flex min-h-[40px] items-center whitespace-nowrap shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="점검 내역 삭제"
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-200 px-2.5 py-2 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
