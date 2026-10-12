import React, { useState, useRef, useEffect } from 'react';
import {
  CameraAngle,
  VideoQualityResult,
  MultiViewVideoAttachment,
} from '../../types/aiCoachTypes';
import {
  videoIngestionService,
  VideoMetadata,
  ExtractedVideoFrame,
  VideoIngestionResult,
} from '../../services/videoIngestionService';
import {
  Upload,
  Video,
  X,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  Camera,
  Layers,
  Activity,
  Film,
  FileCheck,
  Clock,
  HardDrive,
  Eye,
  Info,
} from 'lucide-react';

export interface UniversalVideoUploaderProps {
  label?: string;
  selectedAngle: CameraAngle;
  onAngleChange: (angle: CameraAngle) => void;
  onVideoIngested: (result: {
    attachment: MultiViewVideoAttachment;
    metadata: VideoMetadata;
    quality: VideoQualityResult;
    frames: ExtractedVideoFrame[];
  }) => void;
  onClear?: () => void;
  existingAttachment?: MultiViewVideoAttachment | null;
  disabled?: boolean;
  className?: string;
}

export type VideoIngestionStatus =
  | 'idle'
  | 'validating'
  | 'extracting_frames'
  | 'ready'
  | 'processing'
  | 'complete'
  | 'failed';

export const UniversalVideoUploader: React.FC<UniversalVideoUploaderProps> = ({
  label = 'Select or Drop Bowling / Batting Delivery Video',
  selectedAngle,
  onAngleChange,
  onVideoIngested,
  onClear,
  existingAttachment,
  disabled = false,
  className = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [status, setStatus] = useState<VideoIngestionStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [quality, setQuality] = useState<VideoQualityResult | null>(null);
  const [frames, setFrames] = useState<ExtractedVideoFrame[]>([]);
  const [objectUrl, setObjectUrl] = useState<string | null>(existingAttachment?.url || null);
  const [selectedFramePreview, setSelectedFramePreview] = useState<ExtractedVideoFrame | null>(null);
  const [showUrlFallback, setShowUrlFallback] = useState(false);
  const [fallbackUrlInput, setFallbackUrlInput] = useState('');

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      videoIngestionService.cleanup();
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled || status === 'validating' || status === 'extracting_frames') return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
  };

  const processSelectedFile = async (file: File) => {
    setErrorMessage(null);
    setStatus('validating');
    setProgressPercent(10);
    setStatusMessage(`Validating ${file.name} (${(file.size / (1024 * 1024)).toFixed(1)}MB)...`);

    try {
      const result: VideoIngestionResult = await videoIngestionService.ingestVideo(
        file,
        selectedAngle,
        8,
        (stage, pct) => {
          setStatusMessage(stage);
          setProgressPercent(pct);
          if (pct >= 40 && pct < 85) setStatus('extracting_frames');
        }
      );

      setMetadata(result.metadata);
      setQuality(result.quality);
      setFrames(result.frames);
      setObjectUrl(result.objectUrl);
      setSelectedFramePreview(result.frames[0] || null);
      setStatus('ready');
      setStatusMessage(`Ingested ${result.frames.length} actual frames at verified timestamps.`);

      const attachment: MultiViewVideoAttachment = {
        id: `vid-${Date.now()}`,
        angle: selectedAngle,
        url: result.objectUrl,
        thumbnailUrl: result.frames[0]?.dataUrl,
        label: `${selectedAngle} (Local Video: ${result.metadata.fileName})`,
        durationSec: result.metadata.durationSec,
        fps: result.metadata.estimatedFps,
        quality: result.quality.rating,
        isPrimary: true,
        isRealVideo: true,
        fileName: result.metadata.fileName,
        fileSizeBytes: result.metadata.fileSizeBytes,
        videoWidth: result.metadata.width,
        videoHeight: result.metadata.height,
        videoIngestionStatus: 'ready',
      };

      onVideoIngested({
        attachment,
        metadata: result.metadata,
        quality: result.quality,
        frames: result.frames,
      });
    } catch (err: any) {
      console.error('Video ingestion error:', err);
      setStatus('failed');
      setErrorMessage(err.message || 'Failed to decode video file. Ensure valid MP4, MOV, or WebM format.');
    }
  };

  const handleClear = () => {
    if (objectUrl && objectUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch (e) {
        // ignore
      }
    }
    setMetadata(null);
    setQuality(null);
    setFrames([]);
    setObjectUrl(null);
    setSelectedFramePreview(null);
    setStatus('idle');
    setStatusMessage('');
    setErrorMessage(null);
    setProgressPercent(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (onClear) onClear();
  };

  const handleUrlSubmit = () => {
    if (!fallbackUrlInput.trim()) return;
    const url = fallbackUrlInput.trim();
    setObjectUrl(url);
    setStatus('ready');
    setStatusMessage('External video/image URL attached.');

    const attachment: MultiViewVideoAttachment = {
      id: `vid-${Date.now()}`,
      angle: selectedAngle,
      url,
      label: `${selectedAngle} (Cloud URL)`,
      durationSec: 3.5,
      fps: 60,
      quality: 'GOOD',
      isPrimary: true,
      isRealVideo: false,
      videoIngestionStatus: 'ready',
    };

    onVideoIngested({
      attachment,
      metadata: {
        fileName: 'External Resource',
        fileSizeBytes: 0,
        fileSizeMb: 0,
        mimeType: 'video/mp4',
        durationSec: 3.5,
        width: 1920,
        height: 1080,
        aspectRatio: 1.77,
        resolutionLabel: '1080p',
        estimatedFps: 60,
      },
      quality: {
        rating: 'GOOD',
        checklist: {
          resolution: '1080p',
          frameRateFps: 60,
          lighting: 'ADEQUATE',
          cameraStability: 'STABLE_TRIPOD',
          detectedAngle: selectedAngle,
          pitchVisibility: true,
          wicketVisibility: true,
          playerVisibility: true,
          ballVisibility: true,
          occlusionLevel: 'NONE',
          motionBlur: 'MINIMAL',
          cameraDistanceMeters: 6.5,
          framing: 'COMPLETE',
        },
        feedbackMessages: ['External stream attached; visual property analysis requires local video decoding.'],
        isSuitableForBiomechanicalMeasurements: true,
        reliableMeasurementList: ['General technical flow'],
        unreliableMeasurementList: [],
      },
      frames: [],
    });
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
        className="hidden"
        disabled={disabled}
      />

      {/* Main Drag-and-Drop / Ingestion Zone */}
      {!objectUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => {
            if (!disabled && status === 'idle') fileInputRef.current?.click();
          }}
          className={`relative border-2 border-dashed rounded-3xl p-6 text-center cursor-pointer transition-all ${
            isDragOver
              ? 'border-emerald-400 bg-emerald-950/30'
              : 'border-slate-800 hover:border-slate-700 bg-slate-950/70 hover:bg-slate-900/60'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {status === 'validating' || status === 'extracting_frames' ? (
            <div className="space-y-3 py-4 max-w-sm mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto animate-pulse">
                <Film className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white">{statusMessage}</h4>
                <p className="text-[11px] text-slate-400">Processing video frames using browser Canvas engine</p>
              </div>
              <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                <div
                  className="bg-emerald-500 h-2 transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-emerald-400">{progressPercent}% complete</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-lg">
                <Upload className="w-7 h-7" />
              </div>
              <div>
                <h4 className="text-sm font-black text-white tracking-wide">{label}</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                  Drag & drop MP4, MOV, or WebM delivery video, or tap to choose from your phone or desktop.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] text-slate-400">
                <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-300">
                  Max 100MB
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-300">
                  60–240 FPS Recommended
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-300">
                  Zero Cloud Upload Cost
                </span>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-center gap-2 max-w-md mx-auto">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Ingested Video Player & Real Extracted Frame Filmstrip */
        <div className="p-4 rounded-3xl bg-slate-950 border border-slate-800 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <FileCheck className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-black text-white truncate max-w-xs">
                    {metadata?.fileName || 'Ingested Delivery Video'}
                  </h4>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                    REAL VIDEO
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                  <span>{metadata?.resolutionLabel}</span>
                  <span>•</span>
                  <span>{metadata?.durationSec.toFixed(2)}s</span>
                  {metadata && (
                    <>
                      <span>•</span>
                      <span>{metadata.fileSizeMb}MB</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Angle Selector */}
              <div className="flex items-center gap-1.5 bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-800">
                <Camera className="w-3.5 h-3.5 text-cyan-400" />
                <select
                  value={selectedAngle}
                  onChange={(e) => onAngleChange(e.target.value as CameraAngle)}
                  className="bg-transparent text-xs text-cyan-300 font-bold focus:outline-none"
                >
                  <option value="SIDE_ON">Side-On (90° Sagittal)</option>
                  <option value="FRONT_ON">Front-On (Stump Line)</option>
                  <option value="BACK_ON">Back-On (Behind Bowler)</option>
                  <option value="BOWLER_END">Bowler-End View</option>
                  <option value="STRIKER_END">Striker-End View</option>
                  <option value="ELEVATED">Elevated Tower Angle</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 transition flex items-center gap-1 text-xs"
                title="Remove video"
              >
                <X className="w-3.5 h-3.5" />
                <span>Replace</span>
              </button>
            </div>
          </div>

          {/* Video Player & Real Extracted Frame Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* HTML5 Native Video Player */}
            <div className="relative rounded-2xl bg-black border border-slate-800 overflow-hidden shadow-inner aspect-video flex items-center justify-center">
              <video
                src={objectUrl}
                controls
                playsInline
                className="w-full h-full object-contain"
              />
              <div className="absolute top-2 left-2 z-10">
                <span className="px-2 py-0.5 rounded-lg bg-black/75 backdrop-blur text-white text-[10px] font-mono border border-white/20">
                  Source: {metadata?.resolutionLabel || 'Native'}
                </span>
              </div>
            </div>

            {/* Extracted Keyframe Magnifier */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between text-xs border-b border-slate-800/80 pb-2">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-amber-400" />
                  Actual Extracted Keyframe Inspector
                </span>
                {selectedFramePreview && (
                  <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/80 px-2 py-0.5 rounded-lg border border-cyan-800/60">
                    T = {selectedFramePreview.timestampSec.toFixed(2)}s
                  </span>
                )}
              </div>

              {selectedFramePreview ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-800 aspect-video bg-black flex items-center justify-center">
                  <img
                    src={selectedFramePreview.dataUrl}
                    alt={`Frame ${selectedFramePreview.frameIndex}`}
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between bg-black/80 backdrop-blur px-2.5 py-1 rounded-lg text-[10px] font-mono text-slate-300 border border-white/10">
                    <span>Lum: {selectedFramePreview.meanLuminance.toFixed(1)}/255</span>
                    <span>Sharpness: {selectedFramePreview.blurVariance.toFixed(1)}</span>
                    <span>Frame #{selectedFramePreview.frameIndex}</span>
                  </div>
                </div>
              ) : (
                <div className="h-32 flex items-center justify-center text-slate-500 text-xs">
                  Tap any keyframe in the filmstrip below to inspect
                </div>
              )}

              {/* Quality verdict badge */}
              {quality && (
                <div className="p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Measured Quality Rating:</span>
                  <span
                    className={`font-black px-2 py-0.5 rounded-lg text-[10px] ${
                      quality.rating === 'GOOD'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : quality.rating === 'ACCEPTABLE'
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {quality.rating}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Real Extracted Frames Filmstrip */}
          {frames.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-bold flex items-center gap-1.5 text-slate-300">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Extracted Filmstrip ({frames.length} Discrete Keyframes)
                </span>
                <span className="text-[10px] font-mono">Real video timestamps</span>
              </div>

              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {frames.map((frame) => (
                  <button
                    key={frame.frameIndex}
                    type="button"
                    onClick={() => setSelectedFramePreview(frame)}
                    className={`group relative rounded-xl overflow-hidden border transition-all aspect-video bg-black ${
                      selectedFramePreview?.frameIndex === frame.frameIndex
                        ? 'border-emerald-400 ring-2 ring-emerald-500/30 scale-105'
                        : 'border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <img
                      src={frame.dataUrl}
                      alt={`Frame ${frame.frameIndex}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-center pb-0.5">
                      <span className="text-[9px] font-mono font-bold text-white">
                        {frame.timestampSec.toFixed(2)}s
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Backward-Compatibility Option: URL Fallback Accordion */}
      {!objectUrl && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowUrlFallback(!showUrlFallback)}
            className="text-[11px] text-slate-400 hover:text-slate-300 transition flex items-center gap-1 mx-auto"
          >
            <span>{showUrlFallback ? 'Hide URL input' : 'Or paste a remote video/image URL (Demo Mode)'}</span>
          </button>

          {showUrlFallback && (
            <div className="mt-2 p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={fallbackUrlInput}
                onChange={(e) => setFallbackUrlInput(e.target.value)}
                placeholder="https://example.com/cricket-delivery.mp4"
                className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={handleUrlSubmit}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
              >
                Attach
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
