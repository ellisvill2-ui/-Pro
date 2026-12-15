import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { SafetyInspection, SiteSettings } from '../types/safety';
import { exportBackupJson } from '../utils/exportUtils';

interface BackupRestoreModalProps {
  isOpen: boolean;
  inspections: SafetyInspection[];
  settings: SiteSettings;
  onClose: () => void;
  onUpdateSettings: (settings: SiteSettings) => void;
  onImportInspections: (items: SafetyInspection[], importedSettings?: SiteSettings) => void;
  onResetSampleData: () => void;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  isOpen,
  inspections,
  settings,
  onClose,
  onUpdateSettings,
  onImportInspections,
  onResetSampleData,
}) => {
  const [siteName, setSiteName] = useState(settings.siteName);
  const [docPrefix, setDocPrefix] = useState(settings.docPrefix);
  const [departmentName, setDepartmentName] = useState(settings.departmentName);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      siteName: siteName.trim() || settings.siteName,
      docPrefix: docPrefix.trim() || settings.docPrefix,
      departmentName: departmentName.trim() || settings.departmentName,
    });
    setMessage({ type: 'ok', text: '현장 기본 정보가 저장되었습니다.' });
  };

  const handleJsonImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const items: unknown = Array.isArray(parsed) ? parsed : parsed?.inspections;
        if (!Array.isArray(items)) {
          throw new Error('올바른 안전순찰 백업 JSON 파일이 아닙니다.');
        }
        onImportInspections(
          items as SafetyInspection[],
          parsed?.settings && typeof parsed.settings === 'object'
            ? (parsed.settings as SiteSettings)
            : undefined
        );
        setMessage({
          type: 'ok',
          text: `${items.length}건의 안전순찰 데이터를 복원했습니다.`,
        });
      } catch (err) {
        setMessage({
          type: 'err',
          text: err instanceof Error ? err.message : 'JSON 파일 복원에 실패했습니다.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
          <div>
            <h2 id="backup-modal-title" className="text-base font-semibold">
              현장 설정 및 데이터 백업·복원
            </h2>
            <p className="text-xs text-slate-300">
              모든 데이터는 브라우저 로컬 저장소(localStorage)에 자동 보관됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {message && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                message.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {message.text}
            </div>
          )}

          {/* Site Header Configuration */}
          <form onSubmit={handleSaveSettings} className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              보고서·카톡 통보 현장 기본정보
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600">현장명</label>
              <input
                type="text"
                value={siteName}
                onChange={(e) => setSiteName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  관리번호 접두어
                </label>
                <input
                  type="text"
                  value={docPrefix}
                  onChange={(e) => setDocPrefix(e.target.value)}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  주관 부서명
                </label>
                <input
                  type="text"
                  value={departmentName}
                  onChange={(e) => setDepartmentName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                현장정보 저장
              </button>
            </div>
          </form>

          <hr className="border-slate-200" />

          {/* JSON Backup & Restore */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              JSON 백업 파일 내보내기 / 불러오기
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => exportBackupJson(inspections, settings)}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="h-4 w-4 text-slate-600" />
                <span>JSON 백업 다운로드 ({inspections.length}건)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleJsonImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Upload className="h-4 w-4 text-slate-600" />
                <span>JSON 백업 파일 불러오기</span>
              </button>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Reset sample data */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3.5">
            <div>
              <p className="text-xs font-semibold text-slate-800">
                실무 샘플 데이터(5건) 초기화
              </p>
              <p className="text-[11px] text-slate-500">
                체험용 건설현장 기본 5건 데이터 상태로 되돌립니다.
              </p>
            </div>
            {confirmReset ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetSampleData();
                    setConfirmReset(false);
                    setMessage({ type: 'ok', text: '샘플 데이터 5건으로 초기화되었습니다.' });
                  }}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  초기화 실행
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>샘플 초기화</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
