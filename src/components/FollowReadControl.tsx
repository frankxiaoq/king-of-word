import React, { useEffect, useRef, useState } from 'react';
import { Mic, Play, Square, Volume2 } from 'lucide-react';
import { audioPlayer } from '../services/audioPlayer';
import { RecorderError, voiceRecorder } from '../services/voiceRecorder';
import { useApp } from '../store/AppContext';

interface FollowReadControlProps {
  audioKey: string;
  wordText: string;
}

export const FollowReadControl: React.FC<FollowReadControlProps> = ({ audioKey, wordText }) => {
  const { settings } = useApp();
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [playingMine, setPlayingMine] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const myAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Clear previous recording when switching to a new word card
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }
    setErrorMsg(null);
    setRecording(false);
    setPlayingMine(false);
    voiceRecorder.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioKey]);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      voiceRecorder.cancel();
    };
  }, [recordedUrl]);

  const handleToggleRecord = async () => {
    setErrorMsg(null);
    if (recording) {
      try {
        const url = await voiceRecorder.stop();
        if (recordedUrl) URL.revokeObjectURL(recordedUrl);
        setRecordedUrl(url);
      } catch (err) {
        setErrorMsg(err instanceof RecorderError ? err.message : '录音失败，请再试一次');
      } finally {
        setRecording(false);
      }
      return;
    }

    audioPlayer.stop();
    try {
      await voiceRecorder.start();
      setRecording(true);
    } catch (err) {
      setErrorMsg(err instanceof RecorderError ? err.message : '无法开启麦克风');
      setRecording(false);
    }
  };

  const handlePlayMine = () => {
    if (!recordedUrl) return;
    audioPlayer.stop();
    if (!myAudioRef.current) {
      myAudioRef.current = new Audio();
    }
    const el = myAudioRef.current;
    el.pause();
    el.src = recordedUrl;
    setPlayingMine(true);
    el.onended = () => setPlayingMine(false);
    el.onerror = () => setPlayingMine(false);
    el.play().catch(() => setPlayingMine(false));
  };

  const handleCompare = async () => {
    audioPlayer.unlock();
    await audioPlayer.playKey(audioKey, settings.accent, 1.0, wordText);
    if (recordedUrl) {
      setTimeout(() => handlePlayMine(), 220);
    }
  };

  return (
    <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">跟读开口练 · 录下自己的声音对比原音</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRecord}
            className={`inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-bold transition-all active:scale-95 ${
              recording
                ? 'bg-rose-500 text-white animate-pulse shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-rose-300 hover:text-rose-600'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>停止录音</span>
              </>
            ) : (
              <>
                <Mic className="w-4 h-4 text-rose-500" />
                <span>{recordedUrl ? '重录跟读' : '开始跟读'}</span>
              </>
            )}
          </button>

          {recordedUrl && (
            <>
              <button
                type="button"
                onClick={handlePlayMine}
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 active:scale-95"
              >
                <Play className={`w-3.5 h-3.5 ${playingMine ? 'animate-pulse' : ''}`} />
                <span>听我的</span>
              </button>
              <button
                type="button"
                onClick={handleCompare}
                className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 active:scale-95"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>原音+我对比</span>
              </button>
            </>
          )}
        </div>
      </div>

      {errorMsg && <div className="text-xs text-rose-600 font-medium">{errorMsg}</div>}
    </div>
  );
};
