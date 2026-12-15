import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Circle,
  Hash,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { getSvgSceneDataUrl } from './InspectionPhoto';

export type MarkupTool = 'circle' | 'rect' | 'arrow' | 'marker';

interface Point {
  x: number;
  y: number;
}

type Annotation =
  | { type: 'circle'; start: Point; end: Point }
  | { type: 'rect'; start: Point; end: Point }
  | { type: 'arrow'; start: Point; end: Point }
  | { type: 'marker'; point: Point; number: number };

interface PhotoMarkupModalProps {
  isOpen: boolean;
  imageSrc: string;
  title: string;
  onClose: () => void;
  onSave: (markedDataUrl: string) => void;
}

function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  ann: Annotation,
  scaleFactor: number
) {
  const lineWidth = Math.max(3, Math.round(4 * scaleFactor));
  const haloWidth = lineWidth + Math.max(2, Math.round(2 * scaleFactor));

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (ann.type === 'circle') {
    const cx = (ann.start.x + ann.end.x) / 2;
    const cy = (ann.start.y + ann.end.y) / 2;
    const rx = Math.max(Math.abs(ann.end.x - ann.start.x) / 2, 18 * scaleFactor);
    const ry = Math.max(Math.abs(ann.end.y - ann.start.y) / 2, 18 * scaleFactor);

    // Subtle white halo for contrast on dark concrete/steel
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = haloWidth;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  } else if (ann.type === 'rect') {
    const x = Math.min(ann.start.x, ann.end.x);
    const y = Math.min(ann.start.y, ann.end.y);
    const w = Math.max(Math.abs(ann.end.x - ann.start.x), 24 * scaleFactor);
    const h = Math.max(Math.abs(ann.end.y - ann.start.y), 24 * scaleFactor);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = haloWidth;
    ctx.strokeRect(x, y, w, h);

    ctx.strokeStyle = '#DC2626';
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
    const headLen = Math.max(16 * scaleFactor, Math.min(28 * scaleFactor, dist * 0.35));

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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = haloWidth;
    ctx.stroke();

    drawArrowPath();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  } else if (ann.type === 'marker') {
    const radius = Math.max(14, Math.round(16 * scaleFactor));
    ctx.beginPath();
    ctx.arc(ann.point.x, ann.point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(2.5 * scaleFactor));
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(radius * 1.15)}px "Plus Jakarta Sans", "Noto Sans KR", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(ann.number), ann.point.x, ann.point.y + 1);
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

  const [activeTool, setActiveTool] = useState<MarkupTool>('circle');
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [draftAnnotation, setDraftAnnotation] = useState<Annotation | null>(null);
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

  const getCanvasPoint = (
    e: React.PointerEvent<HTMLCanvasElement>
  ): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (loadError) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);

    if (activeTool === 'marker') {
      setAnnotations((prev) => [
        ...prev,
        { type: 'marker', point: pt, number: nextMarkerNumber },
      ]);
      return;
    }

    setIsDrawing(true);
    setDraftAnnotation({
      type: activeTool,
      start: pt,
      end: pt,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !draftAnnotation || draftAnnotation.type === 'marker') return;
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

  const handleUndo = () => {
    setAnnotations((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setAnnotations([]);
    setDraftAnnotation(null);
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
    { id: 'circle', label: '원형 표시', icon: <Circle className="h-4 w-4" /> },
    { id: 'rect', label: '사각형 박스', icon: <Square className="h-4 w-4" /> },
    { id: 'arrow', label: '화살표', icon: <ArrowUpRight className="h-4 w-4" /> },
    {
      id: 'marker',
      label: `번호 마커 (${nextMarkerNumber})`,
      icon: <Hash className="h-4 w-4" />,
    },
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
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div>
            <h2 id="markup-editor-title" className="text-sm font-semibold sm:text-base">
              위험부위 표시 에디터 · {title}
            </h2>
            <p className="text-xs text-slate-300">
              사진 위를 클릭하거나 드래그하여 위험 요인 위치에 마킹을 표시하세요.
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

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {toolItems.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTool === tool.id
                    ? 'border-red-600 bg-red-600 text-white'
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
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>실행 취소</span>
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={annotations.length === 0}
              className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>전체 지우기</span>
            </button>
          </div>
        </div>

        {/* Canvas Workspace */}
        <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-900/95 p-3 sm:p-5">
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
              className="max-h-[58vh] w-auto max-w-full cursor-crosshair touch-none rounded border border-slate-700 bg-white shadow-xl"
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5">
          <span className="font-mono-tabular text-xs text-slate-500">
            표시된 마킹 {annotations.length}건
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
