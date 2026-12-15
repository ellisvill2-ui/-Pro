import React from 'react';
import { Columns2, Printer } from 'lucide-react';
import { evaluateRisk, SafetyInspection, SiteSettings } from '../types/safety';
import { InspectionPhoto } from './InspectionPhoto';

interface PhotoLogPrintViewProps {
  items: SafetyInspection[];
  settings: SiteSettings;
  isPreviewTab?: boolean;
  onTriggerPrint?: () => void;
  onCompareItem?: (item: SafetyInspection) => void;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size));
  }
  return chunks;
}

export const PhotoLogPrintSheets: React.FC<{
  items: SafetyInspection[];
  settings: SiteSettings;
}> = ({ items, settings }) => {
  const pages = chunkArray(items, 2);
  const printDate = new Date().toISOString().slice(0, 10);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[794px] rounded-xl border border-slate-200 bg-white p-12 text-center">
        <p className="text-sm font-semibold text-slate-800">
          사진대지에 출력할 점검 항목이 없습니다.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          필터 조건을 초기화하거나 새 지적사항을 등록해 주세요.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8 print:space-y-0">
      {pages.map((pageItems, pageIndex) => (
        <section
          key={pageIndex}
          className="print-sheet print-page-break mx-auto max-w-[794px] border border-slate-300 bg-white p-6 text-slate-900 shadow-sm sm:p-8"
        >
          {/* A4 Sheet Header */}
          <div className="flex items-end justify-between border-b-2 border-slate-900 pb-2.5">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                {settings.siteName} · {settings.departmentName}
              </p>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900">
                안전순찰 개선 전·후 사진대지
              </h2>
            </div>
            <div className="text-right text-[11px] text-slate-600 tabular-nums">
              <p>출력일: {printDate}</p>
              <p className="font-semibold text-slate-900">
                Page {pageIndex + 1} / {pages.length}
              </p>
            </div>
          </div>

          {/* 2 Records per A4 page */}
          <div className="mt-4 space-y-5">
            {pageItems.map((item) => {
              const risk = evaluateRisk(item.frequency, item.severity);
              return (
                <div
                  key={item.id}
                  className="print-avoid-break border border-slate-900"
                >
                  {/* Record Header Meta Table */}
                  <table className="w-full border-collapse text-[11px]">
                    <tbody>
                      <tr className="border-b border-slate-900 bg-slate-100">
                        <th className="w-16 border-r border-slate-900 px-2 py-1.5 text-left font-semibold">
                          관리번호
                        </th>
                        <td className="font-mono-tabular w-24 border-r border-slate-900 bg-white px-2 py-1.5 font-semibold">
                          {item.docNumber}
                        </td>
                        <th className="w-16 border-r border-slate-900 px-2 py-1.5 text-left font-semibold">
                          점검일자
                        </th>
                        <td className="font-mono-tabular w-24 border-r border-slate-900 bg-white px-2 py-1.5">
                          {item.date}
                        </td>
                        <th className="w-14 border-r border-slate-900 px-2 py-1.5 text-left font-semibold">
                          위험도
                        </th>
                        <td className="font-mono-tabular border-r border-slate-900 bg-white px-2 py-1.5 font-semibold">
                          {risk.grade} ({risk.score}점)
                        </td>
                        <th className="w-14 border-r border-slate-900 px-2 py-1.5 text-left font-semibold">
                          상태
                        </th>
                        <td className="bg-white px-2 py-1.5 font-semibold">
                          {item.status}
                        </td>
                      </tr>
                      <tr className="border-b border-slate-900">
                        <th className="border-r border-slate-900 bg-slate-100 px-2 py-1.5 text-left font-semibold">
                          점검구역
                        </th>
                        <td
                          className="border-r border-slate-900 px-2 py-1.5 font-semibold"
                          colSpan={3}
                        >
                          {item.zone}
                        </td>
                        <th className="border-r border-slate-900 bg-slate-100 px-2 py-1.5 text-left font-semibold">
                          공종/업체
                        </th>
                        <td className="px-2 py-1.5" colSpan={3}>
                          {item.trade} · {item.contractor}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Before / After Photos */}
                  <div className="grid grid-cols-2 border-b border-slate-900">
                    <div className="border-r border-slate-900 p-2.5">
                      <InspectionPhoto
                        src={item.beforeImage}
                        alt={`${item.zone} 개선 전`}
                        badgeLabel="개선 전"
                        printMode
                      />
                    </div>
                    <div className="p-2.5">
                      <InspectionPhoto
                        src={item.afterImage}
                        alt={`${item.zone} 개선 후`}
                        badgeLabel="개선 후"
                        printMode
                      />
                    </div>
                  </div>

                  {/* Description & Action Result */}
                  <table className="w-full border-collapse text-[11px]">
                    <tbody>
                      <tr className="border-b border-slate-300">
                        <th className="w-20 border-r border-slate-900 bg-slate-50 px-2 py-1.5 text-left font-semibold">
                          지적내용
                        </th>
                        <td className="px-2.5 py-1.5 leading-snug text-slate-800">
                          {item.description}
                        </td>
                      </tr>
                      <tr>
                        <th className="w-20 border-r border-slate-900 bg-slate-50 px-2 py-1.5 text-left font-semibold">
                          조치결과
                        </th>
                        <td className="px-2.5 py-1.5 leading-snug text-slate-800">
                          <div>
                            {item.actionPlan || '조치 진행 중'}
                            <span className="font-mono-tabular ml-2 text-[10px] text-slate-500">
                              (시정기한: {item.dueDate})
                            </span>
                          </div>
                          {(item.completedAt || item.actionVerifier || item.actionSignature) && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-slate-200 pt-1 text-[10px] text-slate-600">
                              {item.completedAt && (
                                <span className="font-mono-tabular font-semibold text-slate-800">
                                  조치일시: {item.completedAt}
                                </span>
                              )}
                              {item.actionVerifier && (
                                <span>확인: {item.actionVerifier}</span>
                              )}
                              {item.actionSignature && (
                                <img
                                  src={item.actionSignature}
                                  alt="확인 서명"
                                  className="h-5 border border-slate-300 bg-white px-0.5"
                                />
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};

export const PhotoLogPreviewScreen: React.FC<PhotoLogPrintViewProps> = ({
  items,
  settings,
  onTriggerPrint,
  onCompareItem,
}) => {
  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              A4 개선 전·후 사진대지 미리보기
            </h2>
            <p className="text-xs text-slate-500">
              A4 세로 용지 1매당 2건씩 표준 격자 양식으로 자동 배치되며, 인쇄 시 표 테두리가 분할되지 않습니다.
            </p>
          </div>
          {onTriggerPrint && (
            <button
              type="button"
              onClick={onTriggerPrint}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4 text-amber-400" />
              <span>A4 사진대지 인쇄 / PDF 저장 ({items.length}건)</span>
            </button>
          )}
        </div>

        {onCompareItem && items.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
              <Columns2 className="h-3.5 w-3.5 text-slate-500" />
              <span>개선 전/후 1:1 비교:</span>
            </span>
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onCompareItem(item)}
                className="whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-amber-400 hover:bg-amber-50 hover:text-slate-900"
              >
                {item.docNumber} · {item.zone}
              </button>
            ))}
          </div>
        )}
      </div>

      <PhotoLogPrintSheets items={items} settings={settings} />
    </div>
  );
};
