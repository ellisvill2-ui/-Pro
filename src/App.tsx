import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Database,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import { BeforeAfterCompareModal } from './components/BeforeAfterCompareModal';
import {
  CorrectiveNoticeDocument,
  CorrectiveNoticeModal,
} from './components/CorrectiveNoticeModal';
import { InspectionCard } from './components/InspectionCard';
import { InspectionFormModal } from './components/InspectionFormModal';
import {
  PhotoLogPreviewScreen,
  PhotoLogPrintSheets,
} from './components/PhotoLogPrintView';
import { SummaryCards } from './components/SummaryCards';
import {
  DEFAULT_SITE_SETTINGS,
  INITIAL_SAMPLE_INSPECTIONS,
} from './data/sampleData';
import {
  ActionStatus,
  evaluateRisk,
  RiskGrade,
  SafetyInspection,
  SiteSettings,
  STATUS_LIST,
  TRADE_LIST,
  TradeType,
} from './types/safety';
import {
  buildKakaoActionMessage,
  copyTextToClipboard,
  exportInspectionsToCsv,
  generateNextDocNumber,
} from './utils/exportUtils';

const STORAGE_INSPECTIONS_KEY = 'safety_patrol_inspections_v1';
const STORAGE_SETTINGS_KEY = 'safety_patrol_settings_v1';

type ActiveTab = 'list' | 'photolog';

function loadInitialInspections(): SafetyInspection[] {
  try {
    const raw = localStorage.getItem(STORAGE_INSPECTIONS_KEY);
    if (!raw) return INITIAL_SAMPLE_INSPECTIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed as SafetyInspection[];
    }
  } catch {
    // Ignore corrupted storage and fall back to sample data
  }
  return INITIAL_SAMPLE_INSPECTIONS;
}

function loadInitialSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SITE_SETTINGS;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.siteName) {
      return { ...DEFAULT_SITE_SETTINGS, ...parsed };
    }
  } catch {
    // Ignore corrupted storage
  }
  return DEFAULT_SITE_SETTINGS;
}

export function App() {
  const [inspections, setInspections] = useState<SafetyInspection[]>(loadInitialInspections);
  const [settings, setSettings] = useState<SiteSettings>(loadInitialSettings);

  // Navigation & Modals
  const [activeTab, setActiveTab] = useState<ActiveTab>('list');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SafetyInspection | null>(null);
  const [noticeItem, setNoticeItem] = useState<SafetyInspection | null>(null);
  const [compareItem, setCompareItem] = useState<SafetyInspection | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  // Filters & Selection
  const [tradeFilter, setTradeFilter] = useState<'전체' | TradeType>('전체');
  const [statusFilter, setStatusFilter] = useState<'전체' | ActionStatus>('전체');
  const [riskFilter, setRiskFilter] = useState<'전체' | RiskGrade>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Feedback & Confirmations
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [kakaoPreviewText, setKakaoPreviewText] = useState<string | null>(null);
  const [confirmResetToolbar, setConfirmResetToolbar] = useState(false);
  const [printMode, setPrintMode] = useState<'photolog' | 'notice'>('photolog');

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INSPECTIONS_KEY, JSON.stringify(inspections));
    } catch {
      showToast('브라우저 저장 용량이 가득 차 일부 변경사항을 저장하지 못했습니다.');
    }
  }, [inspections]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage error
    }
  }, [settings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const filteredInspections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return inspections.filter((item) => {
      if (tradeFilter !== '전체' && item.trade !== tradeFilter) return false;
      if (statusFilter !== '전체' && item.status !== statusFilter) return false;
      if (riskFilter !== '전체') {
        const grade = evaluateRisk(item.frequency, item.severity).grade;
        if (grade !== riskFilter) return false;
      }
      if (q) {
        const haystack = [
          item.docNumber,
          item.zone,
          item.trade,
          item.contractor,
          item.description,
          item.actionPlan,
          item.regulation,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [inspections, tradeFilter, statusFilter, riskFilter, searchQuery]);

  const targetExportItems = useMemo(() => {
    if (selectedIds.length > 0) {
      const idSet = new Set(selectedIds);
      return inspections.filter((i) => idSet.has(i.id));
    }
    return filteredInspections;
  }, [selectedIds, inspections, filteredInspections]);

  const nextDocNumber = useMemo(
    () => generateNextDocNumber(inspections, settings.docPrefix),
    [inspections, settings.docPrefix]
  );

  // Handlers
  const handleSaveInspection = (
    data: Omit<SafetyInspection, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = new Date().toISOString();
    if (existingId) {
      setInspections((prev) =>
        prev.map((item) =>
          item.id === existingId ? { ...item, ...data, updatedAt: now } : item
        )
      );
      showToast(`${data.docNumber} 점검 내역이 수정되었습니다.`);
    } else {
      const newItem: SafetyInspection = {
        ...data,
        id: `insp-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      setInspections((prev) => [newItem, ...prev]);
      showToast(`${data.docNumber} 현장 지적사항이 등록되었습니다.`);
    }
    setEditingItem(null);
  };

  const handleStatusChange = (id: string, status: ActionStatus) => {
    const now = new Date().toISOString();
    setInspections((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status, updatedAt: now } : item))
    );
    showToast(`조치 상태가 '${status}'(으)로 변경되었습니다.`);
  };

  const handleDeleteInspection = (id: string) => {
    setInspections((prev) => prev.filter((item) => item.id !== id));
    setSelectedIds((prev) => prev.filter((sid) => sid !== id));
    showToast('점검 내역이 삭제되었습니다.');
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredInspections.map((i) => i.id);
    const allSelected =
      filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredIds);
    }
  };

  const handleCopyKakao = async (item: SafetyInspection) => {
    const text = buildKakaoActionMessage(item, settings);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      showToast('카카오톡 시정조치 요청 문구가 클립보드에 복사되었습니다.');
    } else {
      setKakaoPreviewText(text);
    }
  };

  const triggerPrint = (mode: 'photolog' | 'notice') => {
    setPrintMode(mode);
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  const handleResetSampleData = () => {
    setInspections(INITIAL_SAMPLE_INSPECTIONS);
    setSelectedIds([]);
    setTradeFilter('전체');
    setStatusFilter('전체');
    setRiskFilter('전체');
    setSearchQuery('');
    setConfirmResetToolbar(false);
    showToast('건설현장 실무 샘플 데이터 5건으로 초기화되었습니다.');
  };

  const handleResetFilters = () => {
    setTradeFilter('전체');
    setStatusFilter('전체');
    setRiskFilter('전체');
    setSearchQuery('');
  };

  const hasActiveFilters =
    tradeFilter !== '전체' ||
    statusFilter !== '전체' ||
    riskFilter !== '전체' ||
    searchQuery.trim() !== '';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar: 3-Zone Contract (Hidden on print) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className="whitespace-nowrap shrink-0 text-left text-base font-bold tracking-tight text-slate-900 sm:text-lg"
          >
            안전순찰 Pro
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="주요 메뉴"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`whitespace-nowrap shrink-0 border-b-2 py-4 transition-colors ${
                activeTab === 'list'
                  ? 'border-amber-600 font-semibold text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              순찰 대장
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('photolog')}
              className={`whitespace-nowrap shrink-0 border-b-2 py-4 transition-colors ${
                activeTab === 'photolog'
                  ? 'border-amber-600 font-semibold text-slate-900'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              사진대지 미리보기
            </button>
            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="whitespace-nowrap shrink-0 border-b-2 border-transparent py-4 transition-colors hover:text-slate-900"
            >
              현장설정·백업
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setIsFormOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-700 sm:px-4 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>지적사항 등록</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport (Hidden on print) */}
      <main className="no-print mx-auto max-w-7xl space-y-6 px-4 py-5 sm:px-6 sm:py-7">
        {/* Mobile Tab Switcher (compact, non-sticky so <= 15% sticky cap on mobile) */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`flex-1 whitespace-nowrap rounded-lg border py-2.5 text-xs font-semibold ${
              activeTab === 'list'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            순찰 대장
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('photolog')}
            className={`flex-1 whitespace-nowrap rounded-lg border py-2.5 text-xs font-semibold ${
              activeTab === 'photolog'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            사진대지 미리보기
          </button>
          <button
            type="button"
            onClick={() => setIsBackupOpen(true)}
            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700"
          >
            백업·설정
          </button>
        </div>

        {/* Workspace Context Header & Output Actions */}
        <section className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {settings.siteName} · {settings.departmentName}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              건설현장 안전순찰 및 시정조치 현황
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerPrint('photolog')}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <Printer className="h-3.5 w-3.5 text-amber-400" />
              <span>
                사진대지 A4 인쇄 / PDF 저장
                {selectedIds.length > 0 ? ` (${selectedIds.length}건)` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportInspectionsToCsv(targetExportItems, settings);
                showToast(`${targetExportItems.length}건의 엑셀(CSV) 대장을 다운로드했습니다.`);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
              <span>엑셀(CSV) 다운로드</span>
            </button>

            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Database className="h-3.5 w-3.5 text-slate-500" />
              <span>JSON 백업</span>
            </button>

            {confirmResetToolbar ? (
              <div className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 p-1">
                <button
                  type="button"
                  onClick={handleResetSampleData}
                  className="whitespace-nowrap rounded-md bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  초기화 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetToolbar(false)}
                  className="whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-white"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetToolbar(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
                <span>샘플 데이터 초기화</span>
              </button>
            )}
          </div>
        </section>

        {/* Summary KPI Cards */}
        <SummaryCards inspections={inspections} />

        {activeTab === 'list' ? (
          <>
            {/* Filters & Search Toolbar */}
            <section
              aria-label="점검 내역 필터 및 검색"
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
            >
              {/* Trade Segmented Filter */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0">
                  <button
                    type="button"
                    onClick={() => setTradeFilter('전체')}
                    className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tradeFilter === '전체'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                    }`}
                  >
                    전체 공종
                  </button>
                  {TRADE_LIST.map((trade) => (
                    <button
                      key={trade}
                      type="button"
                      onClick={() => setTradeFilter(trade)}
                      className={`min-h-[36px] whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        tradeFilter === trade
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                      }`}
                    >
                      {trade}
                    </button>
                  ))}
                </div>

                {/* Search Input */}
                <div className="relative w-full lg:w-72">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="구역, 협력업체, 지적내용 검색"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>
              </div>

              {/* Status + Risk Grade + Selection Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Status Filter */}
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    {(['전체', ...STATUS_LIST] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          statusFilter === st
                            ? 'bg-white font-semibold text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === '전체' ? '상태 전체' : st}
                      </button>
                    ))}
                  </div>

                  {/* Risk Grade Filter */}
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    {(['전체', '상', '중', '하'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setRiskFilter(g)}
                        className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          riskFilter === g
                            ? 'bg-white font-semibold text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {g === '전체' ? '위험등급 전체' : `${g}등급`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-600">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="font-semibold text-amber-700 hover:underline"
                    >
                      필터 초기화
                    </button>
                  )}
                  <span className="font-mono-tabular">
                    검색결과 {filteredInspections.length}건
                  </span>
                  {filteredInspections.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="font-semibold text-slate-800 hover:underline"
                    >
                      {selectedIds.length > 0 ? `선택 해제 (${selectedIds.length})` : '전체 선택'}
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Inspection Cards List */}
            {filteredInspections.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
                <p className="text-base font-semibold text-slate-900">
                  조건에 해당하는 안전순찰 내역이 없습니다.
                </p>
                <p className="mt-1.5 text-sm text-slate-500">
                  필터 조건을 초기화하거나 새로운 현장 지적사항을 등록해 보세요.
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      필터 초기화
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setIsFormOpen(true);
                    }}
                    className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    + 첫 지적사항 등록
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredInspections.map((item) => (
                  <InspectionCard
                    key={item.id}
                    item={item}
                    selected={selectedIds.includes(item.id)}
                    onToggleSelect={handleToggleSelect}
                    onStatusChange={handleStatusChange}
                    onCopyKakao={handleCopyKakao}
                    onOpenNotice={(target) => setNoticeItem(target)}
                    onCompare={(target) => setCompareItem(target)}
                    onEdit={(target) => {
                      setEditingItem(target);
                      setIsFormOpen(true);
                    }}
                    onDelete={handleDeleteInspection}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <PhotoLogPreviewScreen
            items={targetExportItems}
            settings={settings}
            isPreviewTab
            onTriggerPrint={() => triggerPrint('photolog')}
            onCompareItem={(target) => setCompareItem(target)}
          />
        )}
      </main>

      {/* Modals (Hidden on print) */}
      <div className="no-print">
        <InspectionFormModal
          isOpen={isFormOpen}
          editingItem={editingItem}
          nextDocNumber={nextDocNumber}
          onClose={() => {
            setIsFormOpen(false);
            setEditingItem(null);
          }}
          onSave={handleSaveInspection}
        />

        <CorrectiveNoticeModal
          item={noticeItem}
          settings={settings}
          onClose={() => setNoticeItem(null)}
          onCopyKakao={handleCopyKakao}
          onPrintNotice={() => triggerPrint('notice')}
        />

        <BeforeAfterCompareModal
          item={compareItem}
          onClose={() => setCompareItem(null)}
          onEditItem={(target) => {
            setEditingItem(target);
            setIsFormOpen(true);
          }}
          onUpdateCompletion={(id, payload) => {
            const now = new Date().toISOString();
            setInspections((prev) =>
              prev.map((it) =>
                it.id === id ? { ...it, ...payload, updatedAt: now } : it
              )
            );
            setCompareItem((prev) =>
              prev && prev.id === id ? { ...prev, ...payload, updatedAt: now } : prev
            );
            showToast('조치 완료 일시 및 확인 표기가 저장되었습니다.');
          }}
        />

        <BackupRestoreModal
          isOpen={isBackupOpen}
          inspections={inspections}
          settings={settings}
          onClose={() => setIsBackupOpen(false)}
          onUpdateSettings={(next) => setSettings(next)}
          onImportInspections={(items, importedSettings) => {
            setInspections(items);
            if (importedSettings) {
              setSettings({ ...DEFAULT_SITE_SETTINGS, ...importedSettings });
            }
          }}
          onResetSampleData={handleResetSampleData}
        />
      </div>

      {/* Fallback Copy Modal if clipboard permission is blocked */}
      {kakaoPreviewText && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                카카오톡 전달 문구 (직접 복사)
              </h3>
              <button
                type="button"
                onClick={() => setKakaoPreviewText(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              readOnly
              rows={10}
              value={kakaoPreviewText}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setKakaoPreviewText(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-blocking Toast */}
      {toastMessage && (
        <div
          role="status"
          className="no-print fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="whitespace-nowrap">{toastMessage}</span>
        </div>
      )}

      {/* A4 Print-Only Container */}
      <div className="print-only">
        {printMode === 'notice' && noticeItem ? (
          <CorrectiveNoticeDocument
            item={noticeItem}
            settings={settings}
            risk={evaluateRisk(noticeItem.frequency, noticeItem.severity)}
          />
        ) : (
          <PhotoLogPrintSheets items={targetExportItems} settings={settings} />
        )}
      </div>
    </div>
  );
}

export default App;
