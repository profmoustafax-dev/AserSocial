import React, {useState} from 'react';
import {Maximize2, X, ZoomIn, ZoomOut} from 'lucide-react';
import type {WhiteboardVisualId} from '../../types/curriculum';
import {MapWhiteboards, type MapVisualId} from './MapWhiteboards';
import {DiagramWhiteboards} from './DiagramWhiteboards';

export type AnyVisualId = WhiteboardVisualId | 'MIRROR_11_WORLD' | 'MIRROR_12_AMERICAS' | 'MIRROR_13_AMERICAS';

const MAP_IDS = new Set<string>([
  'G01_NA_MAP',
  'G02_SA_MAP',
  'G03_AU_MAP',
  'R01_WORLD_MAP_QUICK',
  'MIRROR_11_WORLD',
  'MIRROR_12_AMERICAS',
  'MIRROR_13_AMERICAS',
]);

interface ZoomableWhiteboardProps {
  visualId: AnyVisualId;
  captionAr?: string;
  activePin?: number | null;
  pinStatuses?: Record<number, 'answered' | 'correct' | 'wrong'>;
  onPinClick?: (pinNumber: number) => void;
  hideLabelsForExam?: boolean;
  compact?: boolean;
}

export const ZoomableWhiteboard: React.FC<ZoomableWhiteboardProps> = ({
  visualId,
  captionAr,
  activePin,
  pinStatuses,
  onPinClick,
  hideLabelsForExam = false,
  compact = false,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [scale, setScale] = useState<number>(1.35);

  const renderGraphic = () => {
    if (MAP_IDS.has(visualId)) {
      return (
        <MapWhiteboards
          visualId={visualId as MapVisualId}
          activePin={activePin}
          pinStatuses={pinStatuses}
          onPinClick={onPinClick}
          hideLabelsForExam={hideLabelsForExam}
        />
      );
    }
    return (
      <DiagramWhiteboards
        visualId={
          visualId as Exclude<
            WhiteboardVisualId,
            'G01_NA_MAP' | 'G02_SA_MAP' | 'G03_AU_MAP' | 'R01_WORLD_MAP_QUICK'
          >
        }
      />
    );
  };

  return (
    <>
      <div className="rounded-xl bg-[#0B1220] border border-slate-700/70 overflow-hidden">
        {/* Dedicated non-overlapping header row so Zoom never collides with map pins or Arabic labels */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 border-b border-slate-800">
          <span className="text-xs text-slate-300 font-medium truncate" dir="rtl">
            {captionAr || 'السبورة البصرية التفاعلية'}
          </span>
          <button
            type="button"
            onClick={() => {
              setScale(1.35);
              setModalOpen(true);
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-semibold transition-colors min-h-[34px]"
            aria-label="Zoom whiteboard"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Zoom</span>
          </button>
        </div>

        <div className={compact ? 'p-1.5 max-w-[440px] mx-auto' : 'p-2 max-w-[560px] mx-auto'}>
          {renderGraphic()}
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="تكبير السبورة البصرية"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800 max-w-4xl w-full mx-auto">
            <span className="text-sm font-bold text-slate-100 truncate" dir="rtl">
              {captionAr || 'تكبير السبورة'}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(1, Number((s - 0.25).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-num text-sky-300 w-11 text-center">
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(2.25, Number((s + 0.25).toFixed(2))))}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 inline-flex items-center gap-1 text-xs font-semibold min-h-[40px]"
              >
                <X className="w-4 h-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto mt-3 flex items-center justify-center">
            <div
              style={{
                width: `${Math.round(scale * 100)}%`,
                maxWidth: `${Math.round(scale * 560)}px`,
                minWidth: '320px',
              }}
              className="mx-auto transition-all duration-150"
            >
              {renderGraphic()}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
