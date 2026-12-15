import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Circle,
  Hash,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { getSvgSceneDataUrl } from './InspectionPhoto';

export type MarkupTool = 'circle' | 'rect' | 'arrow' | 'marker' | 'text';

interface Point {
  x: number;
  y: number;
}

interface StyleProps {
  color: string;
  strokeWidth: number;
}

type Annotation =
  | ({ type: 'circle'; start: Point; end: Point } & StyleProps)
  | ({ type: 'rect'; start: Point; end: Point } & StyleProps)
  | ({ type: 'arrow'; start: Point; end: Point } & StyleProps)
  | ({ type: 'marker'; point: Point; number: number } & StyleProps)
  | ({ type: 'text'; point: Point; text: string } & StyleProps);

interface PhotoMarkupModalProps {
  isOpen: boolean;
  imageSrc: string;
  title: string;
  onClose: () => void;
  onSave: (markedDataUrl: string) => void;
}

const COLOR_PRESETS: { hex: string; label: string }[] = [
  { hex: '#EF4444', label: '레드' },
  { hex: '#FACC15', label: '옐로우' },
  { hex: '#22C55E', label: '형광 그린' },
  { hex: '#3B82F6', label: '블루' },
  { hex: '#FFFFFF', label: '화이트' },
];

const THICKNESS_PRESETS: { value: number; label: string }[] = [
  { value: 2.5, label: '얇게' },
  { value: 4.5, label: '보통' },
  { value: 7.5, label: '굵게' },
];

const TEXT_LABEL_PRESETS: string[] = [
  '안전 난간 미설치',
  '자재 적치',
  '개구부 덮개 불량',
  '전선 바닥 노출',
  '해지장치 파손',
];

function getContrastHalo(color: string): string {
  const brightColors = new Set(['#FACC15', '#22C55E', '#FFFFFF']);
  return brightColors.has(color)
    ? 'rgba(15, 23, 42, 0.78)'
    : 'rgba(255, 255, 255, 0.88)';
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  ann: Annotation,
  scaleFactor: number
) {
  const lineWidth = Math.max(2, ann.strokeWidth * scaleFactor);
  const haloWidth = lineWidth + Math.max(2, 2.5 * scaleFactor);
  const haloColor = getContrastHalo(ann.color);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (ann.type === 'circle') {
    const cx = (ann.start.x + ann.end.x) / 2;
    const cy = (ann.start.y + ann.end.y) / 2;
    const rx = Math.max(Math.abs(ann.end.x - ann.start.x) / 2, 18 * scaleFactor);
    const ry = Math.max(Math.abs(ann.end.y - ann.start.y) / 2, 18 * scaleFactor);

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = haloWidth;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  } else if (ann.type === 'rect') {
    const x = Math.min(ann.start.x, ann.end.x);
    const y = Math.min(ann.start.y, ann.end.y);
    const w = Math.max(Math.abs(ann.end.x - ann.start.x), 24 * scaleFactor);
    const h = Math.max(Math.abs(ann.end.y - ann.start.y), 24 * scaleFactor);

    ctx.strokeStyle = haloColor;
    ctx.lineWidth = haloWidth;
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = ann.color;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, w, h);
  } else if (ann.type === 'arrow') {
    const dx = ann.end.x - ann.start.x;
    const dy = ann.end.y - ann.start.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      ctx.restore();
      return;
    }

    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(
      14 * scaleFactor + lineWidth,
      Math.min(32 * scaleFactor, dist * 0.35)
    );

    const drawArrowPath = () => {
      ctx.beginPath();
      ctx.moveTo(ann.start.x, ann.start.y);
      ctx.lineTo(ann.end.x, ann.end.y);
      ctx.lineTo(
        ann.end.x - headLen * Math.cos(angle - Math.PI / 6),
        ann.end.y - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.moveTo(ann.end.x, ann.end.y);
      ctx.lineTo(
        ann.end.x - headLen * Math.cos(angle + Math.PI / 6),
        ann.end.y - headLen * Math.sin(angle + Math.PI / 6)
      );
    };

    drawArrowPath();
    ctx.strokeStyle = haloColor;
    ctx.lineWidth = haloWidth;
    ctx.stroke();

    drawArrowPath();
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  } else if (ann.type === 'marker') {
    const radius = Math.max(
      13,
      Math.round((13 + ann.strokeWidth * 0.8) * scaleFactor)
    );
    ctx.beginPath();
    ctx.arc(ann.point.x, ann.point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = ann.color;
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(2.5 * scaleFactor));
    ctx.strokeStyle = ann.color === '#FFFFFF' ? '#0F172A' : '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle =
      ann.color === '#FACC15' || ann.color === '#FFFFFF' ? '#0F172A' : '#FFFFFF';
    ctx.font = `700 ${Math.round(radius * 1.1)}px "Plus Jakarta Sans", "Noto Sans KR", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ann.number), ann.point.x, ann.point.y + 1);
  } else if (ann.type === 'text') {
    const fontSize = Math.round((14 + ann.strokeWidth * 1.2) * scaleFactor);
    ctx.font = `700 ${fontSize}px "Noto Sans KR", "Plus Jakarta Sans", sans-serif`;
    const metrics = ctx.measureText(ann.text);
    const padX = Math.round(10 * scaleFactor);
    const padY = Math.round(6 * scaleFactor);
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;

    // Clamp label box inside canvas bounds
    const maxX = Math.max(8, ctx.canvas.width - boxW - 8);
    const maxY = Math.max(8, ctx.canvas.height - boxH - 8);
    const boxX = Math.min(Math.max(8, ann.point.x - boxW / 2), maxX);
    const boxY = Math.min(Math.max(8, ann.point.y - boxH / 2), maxY);

    // Translucent dark backdrop with colored border for high readability
    drawRoundedRectPath(ctx, boxX, boxY, boxW, boxH, 6 * scaleFactor);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(2.2 * scaleFactor));
    ctx.strokeStyle = ann.color;
    ctx.stroke();

    ctx.fillStyle =
      ann.color === '#FACC15' || ann.color === '#22C55E' || ann.color === '#FFFFFF'
        ? ann.color
        : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ann.text, boxX + boxW / 2, boxY + boxH / 2 + 1);
  }

  ctx.restore();
}

export const PhotoMarkupModal: React.FC<PhotoMarkupModalProps> = ({
  isOpen,
  imageSrc,
  title,
  onClose,
  onSave,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const [activeTool, setActiveTool] = useState<MarkupTool>('circle');
  const [activeColor, setActiveColor] = useState<string>('#EF4444');
  const [strokeWidth, setStrokeWidth] = useState<number>(4.5);

  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [draftAnnotation, setDraftAnnotation] = useState<Annotation | null>(null);
  const [pendingTextPoint, setPendingTextPoint] = useState<Point | null>(null);
  const [textInputValue, setTextInputValue] = useState<string>('');

  const [isDrawing, setIsDrawing] = useState(false);
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({
    w: 800,
    h: 600,
  });
  const [loadError, setLoadError] = useState(false);

  const nextMarkerNumber =
    annotations.filter((a) => a.type === 'marker').length + 1;

  // Load image whenever modal opens
  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setAnnotations([]);
    setDraftAnnotation(null);
    setPendingTextPoint(null);
    setTextInputValue('');
    setIsDrawing(false);
    setLoadError(false);

    const img = new Image();
    img.onload = () => {
      const targetWidth = Math.min(1100, Math.max(800, img.naturalWidth || 800));
      const aspect =
        img.naturalWidth && img.naturalHeight
          ? img.naturalHeight / img.naturalWidth
          : 0.75;
      const targetHeight = Math.round(targetWidth * aspect);
      loadedImageRef.current = img;
      setCanvasSize({ w: targetWidth, h: targetHeight });
    };
    img.onerror = () => {
      setLoadError(true);
    };

    if (imageSrc.startsWith('svg:')) {
      img.src = getSvgSceneDataUrl(imageSrc);
    } else {
      img.src = imageSrc;
    }
  }, [isOpen, imageSrc]);

  useEffect(() => {
    if (pendingTextPoint) {
      window.setTimeout(() => textInputRef.current?.focus(), 30);
    }
  }, [pendingTextPoint]);

  // Redraw canvas on image/annotation changes
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const scaleFactor = canvas.width / 800;
    for (const ann of annotations) {
      drawAnnotation(ctx, ann, scaleFactor);
    }
    if (draftAnnotation) {
      drawAnnotation(ctx, draftAnnotation, scaleFactor);
    }
  }, [annotations, draftAnnotation]);

  useEffect(() => {
    if (isOpen) {
      redraw();
    }
  }, [isOpen, canvasSize, redraw]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (loadError) return;
    const pt = getCanvasPoint(e);

    if (activeTool === 'text') {
      setPendingTextPoint(pt);
      setTextInputValue('');
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    if (activeTool === 'marker') {
      setAnnotations((prev) => [
        ...prev,
        {
          type: 'marker',
          point: pt,
          number: nextMarkerNumber,
          color: activeColor,
          strokeWidth,
        },
      ]);
      return;
    }

    setIsDrawing(true);
    setDraftAnnotation({
      type: activeTool,
      start: pt,
      end: pt,
      color: activeColor,
      strokeWidth,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (
      !isDrawing ||
      !draftAnnotation ||
      draftAnnotation.type === 'marker' ||
      draftAnnotation.type === 'text'
    ) {
      return;
    }
    const pt = getCanvasPoint(e);
    setDraftAnnotation({
      ...draftAnnotation,
      end: pt,
    });
  };

  const finishDrawing = () => {
    if (!isDrawing || !draftAnnotation) return;
    setIsDrawing(false);

    if (draftAnnotation.type === 'arrow') {
      const dist = Math.hypot(
        draftAnnotation.end.x - draftAnnotation.start.x,
        draftAnnotation.end.y - draftAnnotation.start.y
      );
      if (dist >= 10) {
        setAnnotations((prev) => [...prev, draftAnnotation]);
      }
    } else {
      setAnnotations((prev) => [...prev, draftAnnotation]);
    }
    setDraftAnnotation(null);
  };

  const commitTextAnnotation = (labelText?: string) => {
    const finalText = (labelText ?? textInputValue).trim();
    if (!pendingTextPoint || !finalText) {
      setPendingTextPoint(null);
      setTextInputValue('');
      return;
    }
    setAnnotations((prev) => [
      ...prev,
      {
        type: 'text',
        point: pendingTextPoint,
        text: finalText,
        color: activeColor,
        strokeWidth,
      },
    ]);
    setPendingTextPoint(null);
    setTextInputValue('');
  };

  const handleUndo = () => {
    setAnnotations((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setAnnotations([]);
    setDraftAnnotation(null);
    setPendingTextPoint(null);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    onSave(dataUrl);
  };

  const toolItems: {
    id: MarkupTool;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'circle', label: '원형 표시', icon: <Circle className="h-3.5 w-3.5" /> },
    { id: 'rect', label: '사각형 박스', icon: <Square className="h-3.5 w-3.5" /> },
    { id: 'arrow', label: '화살표', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
    {
      id: 'marker',
      label: `번호 (${nextMarkerNumber})`,
      icon: <Hash className="h-3.5 w-3.5" />,
    },
    { id: 'text', label: '텍스트 주석', icon: <Type className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="markup-editor-title"
    >
      <div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3 text-white">
          <div>
            <h2 id="markup-editor-title" className="text-sm font-semibold sm:text-base">
              위험부위 표시 에디터 · {title}
            </h2>
            <p className="text-xs text-slate-300">
              {activeTool === 'text'
                ? '사진에서 텍스트 주석을 배치할 위치를 클릭하세요.'
                : '색상과 굵기를 선택한 뒤 사진 위를 클릭·드래그하여 마킹하세요.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="마킹 에디터 닫기"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toolbar Row 1: Drawing Tools + Undo/Clear */}
        <div className="space-y-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {toolItems.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tool.id);
                    setPendingTextPoint(null);
                  }}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    activeTool === tool.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tool.icon}
                  <span>{tool.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={annotations.length === 0}
                className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>실행 취소</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={annotations.length === 0}
                className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>전체 지우기</span>
              </button>
            </div>
          </div>

          {/* Toolbar Row 2: Color Presets & Stroke Width */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">색상</span>
              <div className="flex items-center gap-1.5">
                {COLOR_PRESETS.map((c) => {
                  const selected = activeColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`색상 ${c.label}`}
                      onClick={() => setActiveColor(c.hex)}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border transition-transform ${
                        selected
                          ? 'scale-110 ring-2 ring-slate-900 ring-offset-1'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {selected && (
                        <Check
                          className={`h-3.5 w-3.5 ${
                            c.hex === '#FACC15' || c.hex === '#FFFFFF'
                              ? 'text-slate-900'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">선 두께</span>
              <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5">
                {THICKNESS_PRESETS.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() => setStrokeWidth(t.value)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      Math.abs(strokeWidth - t.value) < 0.6
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={0.5}
                value={strokeWidth}
                onChange={(e) => setStrokeWidth( parseFloat(e.target.value) )}
                aria-label="마킹 선 두께 슬라이더"
                className="h-1.5 w-20 cursor-pointer accent-slate-900"
              />
              <span className="font-mono-tabular w-9 text-right text-[11px] text-slate-600">
                {strokeWidth}px
              </span>
            </div>
          </div>
        </div>

        {/* Canvas Workspace */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-slate-900/95 p-3 sm:p-5">
          {loadError ? (
            <div className="rounded-lg bg-white px-6 py-8 text-center text-sm text-red-600">
              사진을 캔버스에 불러올 수 없습니다. 다른 이미지를 선택해 주세요.
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              width={canvasSize.w}
              height={canvasSize.h}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishDrawing}
              onPointerCancel={finishDrawing}
              className={`max-h-[54vh] w-auto max-w-full touch-none rounded border border-slate-700 bg-white shadow-xl ${
                activeTool === 'text' ? 'cursor-text' : 'cursor-crosshair'
              }`}
            />
          )}

          {/* Inline Text Annotation Prompt Overlay */}
          {pendingTextPoint && (
            <div className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xl">
              <div className="flex items-center justify-between gap-2 pb-2">
                <span className="text-xs font-semibold text-slate-900">
                  사진 위 텍스트 주석 입력
                </span>
                <button
                  type="button"
                  onClick={() => setPendingTextPoint(null)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={textInputRef}
                  type="text"
                  maxLength={24}
                  value={textInputValue}
                  onChange={(e) => setTextInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitTextAnnotation();
                    } else if (e.key === 'Escape') {
                      setPendingTextPoint(null);
                    }
                  }}
                  placeholder="예: 안전 난간 미설치 (최대 24자)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-amber-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => commitTextAnnotation()}
                  className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  배치
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {TEXT_LABEL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => commitTextAnnotation(preset)}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-amber-400 hover:bg-amber-50 hover:text-slate-900"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3">
          <span className="font-mono-tabular text-xs text-slate-500">
            표시된 마킹·주석 {annotations.length}건
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="button"
              disabled={loadError}
              onClick={handleSave}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-600 px-5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              <span>마킹 저장</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
