import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioPlayer } from '../services/audioPlayer';
import { useApp } from '../store/AppContext';

interface PronounceButtonProps {
  audioKey: string;
  fallbackText?: string;
  rate?: number;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'soft' | 'amber';
  className?: string;
}

export const PronounceButton: React.FC<PronounceButtonProps> = ({
  audioKey,
  fallbackText,
  rate = 1.0,
  label,
  size = 'md',
  variant = 'primary',
  className = '',
}) => {
  const { settings } = useApp();
  const [playing, setPlaying] = useState(false);

  const handlePlay = async (e: React.MouseEvent) => {
    e.stopPropagation();
    audioPlayer.unlock();
    setPlaying(true);
    try {
      await audioPlayer.playKey(audioKey, settings.accent, rate, fallbackText);
    } finally {
      setPlaying(false);
    }
  };

  const sizeCls =
    size === 'sm'
      ? 'h-9 px-3 text-xs gap-1.5 rounded-xl'
      : size === 'lg'
        ? 'h-13 px-5 text-base gap-2 rounded-2xl'
        : 'h-11 px-4 text-sm gap-2 rounded-xl';

  const variantCls =
    variant === 'primary'
      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
      : variant === 'amber'
        ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-200'
        : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200';

  return (
    <button
      type="button"
      onClick={handlePlay}
      className={`inline-flex items-center justify-center font-bold active:scale-95 transition-all ${sizeCls} ${variantCls} ${className}`}
    >
      <Volume2 className={`w-4 h-4 ${playing ? 'animate-pulse scale-110' : ''}`} />
      {label && <span>{label}</span>}
    </button>
  );
};
