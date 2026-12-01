import React from 'react';
import { X } from 'lucide-react';
import { SceneImage } from '../types/pack';

interface SceneModalProps {
  image: SceneImage | null;
  onClose: () => void;
}

export const SceneModal: React.FC<SceneModalProps> = ({ image, onClose }) => {
  if (!image) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200 animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-white/90 text-slate-700 shadow-md flex items-center justify-center hover:bg-white active:scale-95"
          aria-label="关闭大图"
        >
          <X className="w-5 h-5" />
        </button>
        <img
          src={`./${image.src}`}
          alt={image.caption}
          className="w-full max-h-[75vh] object-contain bg-slate-50"
        />
        <div className="px-6 py-4 bg-white border-t border-slate-100">
          <div className="font-bold text-blue-700 text-base">{image.caption}</div>
          {image.zhCaption && <div className="text-sm text-slate-600 mt-0.5">{image.zhCaption}</div>}
        </div>
      </div>
    </div>
  );
};
