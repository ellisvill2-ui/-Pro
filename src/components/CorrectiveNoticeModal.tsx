import React from 'react';
import { MessageSquareShare, Printer, X } from 'lucide-react';
import { evaluateRisk, SafetyInspection, SiteSettings } from '../types/safety';
import { InspectionPhoto } from './InspectionPhoto';

interface CorrectiveNoticeModalProps {
  item: SafetyInspection | null;
  settings: SiteSettings;
  onClose: () => void;
  onCopyKakao: (item: SafetyInspection) => void;
  onPrintNotice: () => void;
}

export const CorrectiveNoticeModal: React.FC<CorrectiveNoticeModalProps> = ({
  item,
  settings,
  onClose,
  onCopyKakao,
  onPrintNotice,
}) => {
  if (!item) return null;
  const risk = evaluateRisk(item.frequency, item.severity);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-modal-title"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Modal Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div>
            <h2 id="notice-modal-title" className="text-sm font-semibold sm:text-base">
              안전점검 시정조치 요구서 ({item.docNumber})
            </h2>
            <p className="text-xs text-slate-300">
              협력업체 공식 통보 및 감리·발주처 제출용 표준 양식
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCopyKakao(item)}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              <MessageSquareShare className="h-3.5 w-3.5" />
              <span>카톡 전달문구 복사</span>
            </button>
            <button
              type="button"
              onClick={onPrintNotice}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>요구서 인쇄 / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Formal Document Preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-8">
          <CorrectiveNoticeDocument item={item} settings={settings} risk={risk} />
        </div>
      </div>
    </div>
  );
};

export const CorrectiveNoticeDocument: React.FC<{
  item: SafetyInspection;
  settings: SiteSettings;
  risk: ReturnType<typeof evaluateRisk>;
}> = ({ item, settings, risk }) => {
  return (
    <div className="mx-auto max-w-[794px] border border-slate-300 bg-white p-6 text-slate-900 shadow-sm sm:p-10 print:border-0 print:p-0 print:shadow-none">
      {/* Document Header */}
      <div className="flex flex-col justify-between gap-4 border-b-2 border-slate-900 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {settings.siteName} · {settings.departmentName}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            안전점검 시정조치 요구서
          </h1>
        </div>
        <div className="grid grid-cols-3 border border-slate-900 text-center text-[11px]">
          <div className="border-r border-slate-900 bg-slate-50 px-3 py-1 font-semibold">
            담당자
          </div>
          <div className="border-r border-slate-900 bg-slate-50 px-3 py-1 font-semibold">
            안전팀장
          </div>
          <div className="bg-slate-50 px-3 py-1 font-semibold">현장소장</div>
          <div className="h-10 border-t border-r border-slate-900" />
          <div className="h-10 border-t border-r border-slate-900" />
          <div className="h-10 border-t border-slate-900" />
        </div>
      </div>

      {/* Metadata Table */}
      <table className="mt-5 w-full border-collapse border border-slate-900 text-xs">
        <tbody>
          <tr>
            <th className="w-24 border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              문서번호
            </th>
            <td className="font-mono-tabular border border-slate-900 px-3 py-2">
              {item.docNumber}
            </td>
            <th className="w-24 border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              점검일자
            </th>
            <td className="font-mono-tabular border border-slate-900 px-3 py-2">
              {item.date}
            </td>
          </tr>
          <tr>
            <th className="border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              수신(업체)
            </th>
            <td className="border border-slate-900 px-3 py-2 font-semibold">
              {item.contractor}
            </td>
            <th className="border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              해당공종
            </th>
            <td className="border border-slate-900 px-3 py-2">{item.trade}</td>
          </tr>
          <tr>
            <th className="border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              점검구역
            </th>
            <td className="border border-slate-900 px-3 py-2 font-medium">
              {item.zone}
            </td>
            <th className="border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              시정기한
            </th>
            <td className="font-mono-tabular border border-slate-900 px-3 py-2 font-bold text-red-700">
              {item.dueDate} 까지
            </td>
          </tr>
          <tr>
            <th className="border border-slate-900 bg-slate-100 px-3 py-2 text-left font-semibold">
              위험성평가
            </th>
            <td className="border border-slate-900 px-3 py-2" colSpan={3}>
              <span className="font-mono-tabular font-semibold">
                빈도 {item.frequency} × 강도 {item.severity} = {risk.score}점 ({risk.grade}등급)
              </span>
              <span className="mx-2 text-slate-400">|</span>
              <span className="font-semibold text-slate-800">{risk.actionGuide}</span>
              <span className="mx-2 text-slate-400">|</span>
              <span>현재상태: {item.status}</span>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Findings & Legal Basis */}
      <table className="mt-4 w-full border-collapse border border-slate-900 text-xs">
        <tbody>
          <tr>
            <th className="w-28 border border-slate-900 bg-slate-100 px-3 py-3 text-left font-semibold">
              지적사항
            </th>
            <td className="border border-slate-900 px-3 py-3 leading-relaxed">
              {item.description}
            </td>
          </tr>
          <tr>
            <th className="border border-slate-900 bg-slate-100 px-3 py-3 text-left font-semibold">
              관련 법규 및<br />조치기준
            </th>
            <td className="border border-slate-900 px-3 py-3 leading-relaxed text-slate-700">
              {item.regulation}
            </td>
          </tr>
          <tr>
            <th className="border border-slate-900 bg-slate-100 px-3 py-3 text-left font-semibold">
              시정조치<br />요구·결과
            </th>
            <td className="border border-slate-900 px-3 py-3 leading-relaxed">
              {item.actionPlan || '기한 내 지적사항 시정조치 후 개선 전·후 비교사진을 첨부하여 제출 바랍니다.'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Evidence Photos */}
      <div className="mt-4 border border-slate-900">
        <div className="grid grid-cols-2 border-b border-slate-900 bg-slate-100 text-center text-xs font-semibold">
          <div className="border-r border-slate-900 py-2">개선 전 현장 사진 (지적 시점)</div>
          <div className="py-2">개선 후 현장 사진 (조치 결과)</div>
        </div>
        <div className="grid grid-cols-2">
          <div className="border-r border-slate-900 p-3">
            <InspectionPhoto
              src={item.beforeImage}
              alt={`${item.zone} 개선 전`}
              badgeLabel="개선 전"
              printMode
            />
          </div>
          <div className="p-3">
            <InspectionPhoto
              src={item.afterImage}
              alt={`${item.zone} 개선 후`}
              badgeLabel="개선 후"
              printMode
            />
          </div>
        </div>
      </div>

      {/* Footer confirmation */}
      <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-300 pt-4 text-xs text-slate-600 sm:flex-row sm:items-center">
        <p>
          위 지적사항에 대하여 기한 내 시정조치를 완료하고 결과를 보고합니다.
        </p>
        <p className="font-semibold text-slate-900">
          협력업체 확인: {item.contractor} 소장 (인)
        </p>
      </div>
    </div>
  );
};
