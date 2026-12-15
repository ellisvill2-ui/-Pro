import React from 'react';
import { evaluateRisk, SafetyInspection } from '../types/safety';

interface SummaryCardsProps {
  inspections: SafetyInspection[];
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ inspections }) => {
  const totalCount = inspections.length;
  const completedCount = inspections.filter((i) => i.status === '조치완료').length;
  const requestedCount = inspections.filter((i) => i.status === '시정요청').length;
  const inProgressCount = inspections.filter((i) => i.status === '조치중').length;
  const pendingCount = requestedCount + inProgressCount;

  const completionRate =
    totalCount > 0 ? ((completedCount / totalCount) * 100).toFixed(1) : '0.0';

  const highRiskItems = inspections.filter(
    (i) => evaluateRisk(i.frequency, i.severity).grade === '상'
  );
  const highRiskOpenCount = highRiskItems.filter(
    (i) => i.status !== '조치완료'
  ).length;

  return (
    <section aria-label="안전순찰 현황 요약" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">총 점검 건수</p>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <p className="font-mono-tabular text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {totalCount}
            <span className="ml-1 text-sm font-semibold text-slate-500">건</span>
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            전체 누적
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">조치 완료율</p>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <p className="font-mono-tabular text-2xl font-bold tracking-tight text-emerald-700 sm:text-3xl">
            {completionRate}
            <span className="ml-0.5 text-sm font-semibold">%</span>
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            완료 {completedCount} / {totalCount}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">미조치(시정중)</p>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <p className="font-mono-tabular text-2xl font-bold tracking-tight text-amber-600 sm:text-3xl">
            {pendingCount}
            <span className="ml-1 text-sm font-semibold text-slate-500">건</span>
          </p>
          <span className="text-xs text-slate-500 tabular-nums">
            요청 {requestedCount} · 조치중 {inProgressCount}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <p className="text-xs font-medium text-slate-500">고위험(상등급) 관리</p>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <p className="font-mono-tabular text-2xl font-bold tracking-tight text-red-600 sm:text-3xl">
            {highRiskItems.length}
            <span className="ml-1 text-sm font-semibold text-slate-500">건</span>
          </p>
          <span className="text-xs text-slate-600 tabular-nums">
            미조치 {highRiskOpenCount}건
          </span>
        </div>
      </div>
    </section>
  );
};
