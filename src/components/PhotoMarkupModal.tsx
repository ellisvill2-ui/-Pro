import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Circle,
  Hash,
  MousePointer,
  Redo2,
  RotateCcw,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  MarkupAnnotation,
  MarkupPoint,
  MarkupTool,
} from '../types/safety';
import { getSvgSceneDataUrl } from './InspectionPhoto';

interface PhotoMarkupModalProps {
  isOpen: boolean;
  baseImageSrc: string;
  initialLayers?: MarkupAnnotation[];
  title: string;
  onClose: () => void;
  onSave: (
    markedDataUrl: string,
    layers: MarkupAnnotation[],
    baseRawSrc: string
  ) => void;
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
  '개구부 덮개 불량',
  '자재 적치',
  '보호구 미착용',
  '전선 바닥 노출',
];

const ZOOM_LEVELS = [1, 1.5, 2] as const;

function createLayerId(): string {
  return `mk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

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

function getTextBoxMetrics(
  ctx: CanvasRenderingContext2D,
  ann: Extract<MarkupAnnotation, { type: 'text' }>,
  scaleFactor: number
) {
  const fontSize = Math.round((14 + ann.strokeWidth * 1.2) * scaleFactor);
  ctx.font = `700 ${fontSize}px "Noto Sans KR", "Plus Jakarta Sans", sans-serif`;
  const metrics = ctx.measureText(ann.text);
  const padX = Math.round(10 * scaleFactor);
  const padY = Math.round(6 * scaleFactor);
  const boxW = metrics.width + padX * 2;
  const boxH = fontSize + padY * 2;
  const maxX = Math.max(8, ctx.canvas.width - boxW - 8);
  const maxY = Math.max(8, ctx.canvas.height - boxH - 8);
  const boxX = Math.min(Math.max(8, ann.point.x - boxW / 2), maxX);
  const boxY = Math.min(Math.max(8, ann.point.y - boxH / 2), maxY);
  return { fontSize, boxX, boxY, boxW, boxH };
}

function getAnnotationBounds(
  ctx: CanvasRenderingContext2D,
  ann: MarkupAnnotation,
  scaleFactor: number
): { x: number; y: number; w: number; h: number } {
  if (ann.type === 'circle' || ann.type === 'rect') {
    const minW = (ann.type === 'circle' ? 36 : 24) * scaleFactor;
    const minH = (ann.type === 'circle' ? 36 : 24) * scaleFactor;
    const cx = (ann.start.x + ann.end.x) / 2;
    const cy = (ann.start.y + ann.end.y) / 2;
    const w = Math.max(Math.abs(ann.end.x - ann.start.x), minW);
    const h = Math.max(Math.abs(ann.end.y - ann.start.y), minH);
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  if (ann.type === 'arrow') {
    const x = Math.min(ann.start.x, ann.end.x);
    const y = Math.min(ann.start.y, ann.end.y);
    const w = Math.max(Math.abs(ann.end.x - ann.start.x), 16);
    const h = Math.max(Math.abs(ann.end.y - ann.start.y), 16);
    return { x, y, w, h };
  }
  if (ann.type === 'marker') {
    const r = Math.max(13, Math.round((13 + ann.strokeWidth * 0.8) * scaleFactor));
    return { x: ann.point.x - r, y: ann.point.y - r, w: r * 2, h: r * 2 };
  }
  const box = getTextBoxMetrics(ctx, ann, scaleFactor);
  return { x: box.boxX, y: box.boxY, w: box.boxW, h: box.boxH };
}

function pointToSegmentDist(p: MarkupPoint, a: MarkupPoint, b: MarkupPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function hitTestAnnotation(
  ctx: CanvasRenderingContext2D,
  pt: MarkupPoint,
  ann: MarkupAnnotation,
  scaleFactor: number
): boolean {
  const tolerance = 14 * scaleFactor;
  if (ann.type === 'arrow') {
    return pointToSegmentDist(pt, ann.start, ann.end) <= tolerance;
  }
  if (ann.type === 'marker') {
    const r = Math.max(13, Math.round((13 + ann.strokeWidth * 0.8) * scaleFactor));
    return Math.hypot(pt.x - ann.point.x, pt.y - ann.point.y) <= r + tolerance * 0.6;
  }
  const b = getAnnotationBounds(ctx, ann, scaleFactor);
  return (
    pt.x >= b.x - tolerance &&
    pt.x <= b.x + b.w + tolerance &&
    pt.y >= b.y - tolerance &&
    pt.y <= b.y + b.h + tolerance
  );
}

function translateAnnotation(
  ann: MarkupAnnotation,
  dx: number,
  dy: number
): MarkupAnnotation {
  if (ann.type === 'marker' || ann.type === 'text') {
    return { ...ann, point: { x: ann.point.x + dx, y: ann.point.y + dy } };
  }
  return {
    ...ann,
    start: { x: ann.start.x + dx, y: ann.start.y + dy },
    end: { x: ann.end.x + dx, y: ann.end.y + dy },
  };
}

function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  ann: MarkupAnnotation,
  scaleFactor: number,
  isSelected = false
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
    if (dist >= 4) {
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
    }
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
    const { fontSize, boxX, boxY, boxW, boxH } = getTextBoxMetrics(
      ctx,
      ann,
      scaleFactor
    );
    ctx.font = `700 ${fontSize}px "Noto Sans KR", "Plus Jakarta Sans", sans-serif`;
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

  if (isSelected) {
    const b = getAnnotationBounds(ctx, ann, scaleFactor);
    const pad = 6 * scaleFactor;
    ctx.setLineDash([6 * scaleFactor, 4 * scaleFactor]);
    ctx.lineWidth = Math.max(1.5, 2 * scaleFactor);
    ctx.strokeStyle = '#0EA5E9';
    ctx.strokeRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2);

    ctx.setLineDash([]);
    const handleSize = Math.max(6, 7 * scaleFactor);
    const corners = [
      [b.x - pad, b.y - pad],
      [b.x + b.w + pad, b.y - pad],
      [b.x - pad, b.y + b.h + pad],
      [b.x + b.w + pad, b.y + b.h + pad],
    ];
    for (const [cx, cy] of corners) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
    }
  }

  ctx.restore();
}

export const PhotoMarkupModal: React.FC<PhotoMarkupModalProps> = ({
  isOpen,
  baseImageSrc,
  initialLayers = [],
  title,
  onClose,
  onSave,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const [activeTool, setActiveTool] = useState<MarkupTool>('circle');
  const [activeColor, setActiveColor] = useState<string>('#EF4444');
  const [strokeWidth, setStrokeWidth] = useState<number>(4.5);
  const [zoom, setZoom] = useState<number>(1);

  // History stack for Undo / Redo
  const [history, setHistory] = useState<MarkupAnnotation[][]>([[]]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Selection & moving state
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState<string>('');
  const [movingLayer, setMovingLayer] = useState<MarkupAnnotation | null>(null);
  const dragOriginRef = useRef<{
    startPt: MarkupPoint;
    originalLayer: MarkupAnnotation;
    moved: boolean;
  } | null>(null);

  // Drawing / Text prompt state
  const [draftAnnotation, setDraftAnnotation] = useState<MarkupAnnotation | null>(
    null
  );
  const [pendingTextPoint, setPendingTextPoint] = useState<MarkupPoint | null>(null);
  const [textInputValue, setTextInputValue] = useState<string>('');
  const [isDrawing, setIsDrawing] = useState(false);

  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({
    w: 800,
    h: 600,
  });
  const [baseFitSize, setBaseFitSize] = useState<{ w: number; h: number }>({
    w: 640,
    h: 480,
  });
  const [loadError, setLoadError] = useState(false);

  const layers = history[historyIndex] ?? [];
  const selectedLayer = layers.find((l) => l.id === selectedId) ?? null;
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const nextMarkerNumber =
    layers.filter((a) => a.type === 'marker').length + 1;

  const commitLayers = useCallback(
    (nextLayers: MarkupAnnotation[]) => {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        return [...sliced, nextLayers];
      });
      setHistoryIndex((prev) => prev + 1);
    },
    [historyIndex]
  );

  // Compute comfortable 100% display size inside workspace
  const updateBaseFitSize = useCallback((bitmapW: number, bitmapH: number) => {
    const ws = workspaceRef.current;
    const availW = ws ? Math.max(260, ws.clientWidth - 28) : 680;
    const availH = Math.max(220, Math.min(440, window.innerHeight * 0.46));
    const scale = Math.min(availW / bitmapW, availH / bitmapH, 1.25);
    setBaseFitSize({
      w: Math.round(bitmapW * scale),
      h: Math.round(bitmapH * scale),
    });
  }, []);

  // Load image & initial layers whenever modal opens
  useEffect(() => {
    if (!isOpen || !baseImageSrc) return;
    const clonedInitial = initialLayers.map((l) => ({ ...l }));
    setHistory([clonedInitial]);
    setHistoryIndex(0);
    setSelectedId(null);
    setMovingLayer(null);
    setDraftAnnotation(null);
    setPendingTextPoint(null);
    setTextInputValue('');
    setIsDrawing(false);
    setZoom(1);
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
      updateBaseFitSize(targetWidth, targetHeight);
    };
    img.onerror = () => {
      setLoadError(true);
    };

    if (baseImageSrc.startsWith('svg:')) {
      img.src = getSvgSceneDataUrl(baseImageSrc);
    } else {
      img.src = baseImageSrc;
    }
  }, [isOpen, baseImageSrc, initialLayers, updateBaseFitSize]);

  useEffect(() => {
    if (!isOpen) return;
    const onResize = () => updateBaseFitSize(canvasSize.w, canvasSize.h);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isOpen, canvasSize, updateBaseFitSize]);

  useEffect(() => {
    if (pendingTextPoint) {
      window.setTimeout(() => textInputRef.current?.focus(), 30);
    }
  }, [pendingTextPoint]);

  useEffect(() => {
    if (selectedLayer && selectedLayer.type === 'text') {
      setEditingTextValue(selectedLayer.text);
    } else {
      setEditingTextValue('');
    }
  }, [selectedLayer]);

  // Keyboard Delete shortcut for selected layer
  useEffect(() => {
    if (!isOpen || !selectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        commitLayers(layers.filter((l) => l.id !== selectedId));
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, selectedId, layers, commitLayers]);

  // Redraw canvas (showSelection determines whether dashed selection frame renders)
  const renderToCanvas = useCallback(
    (showSelection: boolean) => {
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
      for (const ann of layers) {
        const activeLayer =
          movingLayer && movingLayer.id === ann.id ? movingLayer : ann;
        drawAnnotation(
          ctx,
          activeLayer,
          scaleFactor,
          showSelection && activeLayer.id === selectedId
        );
      }
      if (draftAnnotation) {
        drawAnnotation(ctx, draftAnnotation, scaleFactor, false);
      }
    },
    [layers, movingLayer, selectedId, draftAnnotation]
  );

  useEffect(() => {
    if (isOpen) {
      renderToCanvas(true);
    }
  }, [isOpen, canvasSize, renderToCanvas]);

  if (!isOpen) return null;

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): MarkupPoint => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (loadError) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pt = getCanvasPoint(e);
    const scaleFactor = canvas.width / 800;

    if (activeTool === 'select') {
      // Topmost-first hit test
      let hit: MarkupAnnotation | null = null;
      for (let i = layers.length - 1; i >= 0; i--) {
        if (hitTestAnnotation(ctx, pt, layers[i], scaleFactor)) {
          hit = layers[i];
          break;
        }
      }
      if (hit) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setSelectedId(hit.id);
        setActiveColor(hit.color);
        setStrokeWidth(hit.strokeWidth);
        setMovingLayer(hit);
        dragOriginRef.current = {
          startPt: pt,
          originalLayer: hit,
          moved: false,
        };
      } else {
        setSelectedId(null);
      }
      return;
    }

    if (activeTool === 'text') {
      setPendingTextPoint(pt);
      setTextInputValue('');
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    if (activeTool === 'marker') {
      const newMarker: MarkupAnnotation = {
        id: createLayerId(),
        type: 'marker',
        point: pt,
        number: nextMarkerNumber,
        color: activeColor,
        strokeWidth,
      };
      commitLayers([...layers, newMarker]);
      setSelectedId(newMarker.id);
      return;
    }

    setIsDrawing(true);
    setDraftAnnotation({
      id: createLayerId(),
      type: activeTool,
      start: pt,
      end: pt,
      color: activeColor,
      strokeWidth,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activeTool === 'select' && dragOriginRef.current) {
      const pt = getCanvasPoint(e);
      const dx = pt.x - dragOriginRef.current.startPt.x;
      const dy = pt.y - dragOriginRef.current.startPt.y;
      if (Math.hypot(dx, dy) > 2) {
        dragOriginRef.current.moved = true;
      }
      setMovingLayer(translateAnnotation(dragOriginRef.current.originalLayer, dx, dy));
      return;
    }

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
    if (activeTool === 'select' && dragOriginRef.current) {
      const { moved } = dragOriginRef.current;
      const finalMoved = movingLayer;
      dragOriginRef.current = null;
      setMovingLayer(null);
      if (moved && finalMoved) {
        commitLayers(
          layers.map((l) => (l.id === finalMoved.id ? finalMoved : l))
        );
      }
      return;
    }

    if (!isDrawing || !draftAnnotation) return;
    setIsDrawing(false);

    if (draftAnnotation.type === 'arrow') {
      const dist = Math.hypot(
        draftAnnotation.end.x - draftAnnotation.start.x,
        draftAnnotation.end.y - draftAnnotation.start.y
      );
      if (dist >= 10) {
        commitLayers([...layers, draftAnnotation]);
        setSelectedId(draftAnnotation.id);
      }
    } else {
      commitLayers([...layers, draftAnnotation]);
      setSelectedId(draftAnnotation.id);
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
    const newTextLayer: MarkupAnnotation = {
      id: createLayerId(),
      type: 'text',
      point: pendingTextPoint,
      text: finalText,
      color: activeColor,
      strokeWidth,
    };
    commitLayers([...layers, newTextLayer]);
    setSelectedId(newTextLayer.id);
    setPendingTextPoint(null);
    setTextInputValue('');
  };

  const handleApplyColorChange = (hex: string) => {
    setActiveColor(hex);
    if (activeTool === 'select' && selectedLayer) {
      commitLayers(
        layers.map((l) => (l.id === selectedLayer.id ? { ...l, color: hex } : l))
      );
    }
  };

  const handleApplyThicknessChange = (val: number) => {
    setStrokeWidth(val);
    if (activeTool === 'select' && selectedLayer) {
      commitLayers(
        layers.map((l) =>
          l.id === selectedLayer.id ? { ...l, strokeWidth: val } : l
        )
      );
    }
  };

  const handleUpdateSelectedText = () => {
    if (!selectedLayer || selectedLayer.type !== 'text') return;
    const trimmed = editingTextValue.trim();
    if (!trimmed) return;
    commitLayers(
      layers.map((l) =>
        l.id === selectedLayer.id && l.type === 'text'
          ? { ...l, text: trimmed }
          : l
      )
    );
  };

  const handleDeleteSelected = () => {
    if (!selectedId) return;
    commitLayers(layers.filter((l) => l.id !== selectedId));
    setSelectedId(null);
  };

  const handleUndo = () => {
    if (!canUndo) return;
    setHistoryIndex((i) => i - 1);
    setSelectedId(null);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    setHistoryIndex((i) => i + 1);
    setSelectedId(null);
  };

  const handleClear = () => {
    if (layers.length === 0) return;
    commitLayers([]);
    setSelectedId(null);
    setDraftAnnotation(null);
    setPendingTextPoint(null);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Render clean composite WITHOUT selection box
    renderToCanvas(false);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    // Restore selection UI if modal stayed open momentarily
    onSave(dataUrl, layers, baseImageSrc);
  };

  const toolItems: {
    id: MarkupTool;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'select', label: '선택·이동', icon: <MousePointer className="h-3.5 w-3.5" /> },
    { id: 'circle', label: '원형', icon: <Circle className="h-3.5 w-3.5" /> },
    { id: 'rect', label: '사각형', icon: <Square className="h-3.5 w-3.5" /> },
    { id: 'arrow', label: '화살표', icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
    {
      id: 'marker',
      label: `번호 (${nextMarkerNumber})`,
      icon: <Hash className="h-3.5 w-3.5" />,
    },
    { id: 'text', label: '텍스트 주석', icon: <Type className="h-3.5 w-3.5" /> },
  ];

  const layerTypeLabel =
    selectedLayer?.type === 'circle'
      ? '원형 마킹'
      : selectedLayer?.type === 'rect'
      ? '사각형 박스'
      : selectedLayer?.type === 'arrow'
      ? '화살표'
      : selectedLayer?.type === 'marker'
      ? `번호 마커 (#${selectedLayer.number})`
      : '텍스트 주석';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/75 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="markup-editor-title"
    >
      <div className="flex max-h-[96vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white sm:px-5">
          <div className="min-w-0">
            <h2
              id="markup-editor-title"
              className="truncate text-sm font-semibold sm:text-base"
            >
              위험부위 마킹 에디터 · {title}
            </h2>
            <p className="truncate text-xs text-slate-300">
              {activeTool === 'select'
                ? '기존 마킹을 터치/클릭하여 위치를 이동하거나 문구 수정·개별 삭제가 가능합니다.'
                : activeTool === 'text'
                ? '사진에서 텍스트 주석을 배치할 위치를 터치/클릭하세요.'
                : '사진 위를 터치·드래그하여 마킹하세요. 저장 후에도 레이어를 다시 편집할 수 있습니다.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="마킹 에디터 닫기"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="space-y-2 border-b border-slate-200 bg-slate-50 px-3 py-2.5 sm:px-5">
          {/* Row 1: Tools + Undo/Redo/Clear */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {toolItems.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tool.id);
                    setPendingTextPoint(null);
                    if (tool.id !== 'select') {
                      setSelectedId(null);
                    }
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
                disabled={!canUndo}
                className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" />
                <span>실행 취소</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Redo2 className="h-3.5 w-3.5" />
                <span>다시 실행</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={layers.length === 0}
                className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>전체 지우기</span>
              </button>
            </div>
          </div>

          {/* Row 2: Color Presets + Thickness + Zoom */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              {/* Color */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-600">색상</span>
                {COLOR_PRESETS.map((c) => {
                  const selected = activeColor === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`색상 ${c.label}`}
                      onClick={() => handleApplyColorChange(c.hex)}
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

              {/* Thickness */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-600">두께</span>
                <div className="flex items-center gap-0.5 rounded-lg bg-slate-200/70 p-0.5">
                  {THICKNESS_PRESETS.map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => handleApplyThicknessChange(t.value)}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                        Math.abs(strokeWidth - t.value) < 0.6
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Zoom Controls */}
            <div className="flex items-center gap-1.5">
              <ZoomIn className="h-3.5 w-3.5 text-slate-500" />
              <div className="flex items-center gap-0.5 rounded-lg bg-slate-200/70 p-0.5">
                {ZOOM_LEVELS.map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`font-mono-tabular rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                      zoom === z
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {Math.round(z * 100)}%
                  </button>
                ))}
              </div>
              {zoom !== 1 && (
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>초기화</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Canvas Workspace (overscroll-contain + touch-none on canvas prevent mobile scroll interference) */}
        <div
          ref={workspaceRef}
          className="relative flex flex-1 items-center justify-center overflow-auto overscroll-contain bg-slate-900/95 p-3 sm:p-4"
        >
          {loadError ? (
            <div className="rounded-lg bg-white px-6 py-8 text-center text-sm text-red-600">
              사진을 캔버스에 불러올 수 없습니다. 다른 이미지를 선택해 주세요.
            </div>
          ) : (
            <div
              className="flex items-center justify-center"
              style={{
                minWidth: zoom > 1 ? `${Math.round(baseFitSize.w * zoom)}px` : undefined,
                minHeight: zoom > 1 ? `${Math.round(baseFitSize.h * zoom)}px` : undefined,
              }}
            >
              <canvas
                ref={canvasRef}
                width={canvasSize.w}
                height={canvasSize.h}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishDrawing}
                onPointerCancel={finishDrawing}
                style={{
                  width: `${Math.round(baseFitSize.w * zoom)}px`,
                  height: `${Math.round(baseFitSize.h * zoom)}px`,
                }}
                className={`touch-none select-none rounded border border-slate-700 bg-white shadow-xl ${
                  activeTool === 'select'
                    ? 'cursor-move'
                    : activeTool === 'text'
                    ? 'cursor-text'
                    : 'cursor-crosshair'
                }`}
              />
            </div>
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

        {/* Selected Layer Editor Bar (Move / Text Edit / Single Delete) */}
        {selectedLayer && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200 bg-sky-50 px-4 py-2 text-xs sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sky-900">
                선택됨: {layerTypeLabel}
              </span>
              {selectedLayer.type === 'text' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={24}
                    value={editingTextValue}
                    onChange={(e) => setEditingTextValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleUpdateSelectedText();
                      }
                    }}
                    className="w-44 rounded-md border border-sky-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleUpdateSelectedText}
                    className="rounded-md bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-800"
                  >
                    문구 수정
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-sky-700 sm:inline">
                선택·이동 도구로 드래그해 위치 변경 가능
              </span>
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>선택 삭제</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-5">
          <span className="font-mono-tabular text-xs text-slate-500">
            마킹 레이어 {layers.length}개 · 배율 {Math.round(zoom * 100)}%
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
