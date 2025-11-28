import React, { useState, useEffect, useRef } from 'react';
import { Download, Play, BarChart2, Check, X, Loader2 } from 'lucide-react';
import { ClipData, AspectRatio } from '../types';

interface ResultsGridProps {
  clips: ClipData[];
  originalFile: File | null;
  aspectRatio: AspectRatio;
  onReset: () => void;
}

// Helper to determine dimensions based on ratio
const getTargetDimensions = (ratio: AspectRatio) => {
  // Base height 1080p
  const height = 1080;
  let width = 1920;
  
  switch(ratio) {
    case AspectRatio.VERTICAL: // 9:16
      width = 608; // 1080 * (9/16)
      break;
    case AspectRatio.SQUARE: // 1:1
      width = 1080;
      break;
    case AspectRatio.HORIZONTAL: // 16:9
    default:
      width = 1920;
      break;
  }
  return { width, height };
};

const ResultsGrid: React.FC<ResultsGridProps> = ({ clips, originalFile, aspectRatio, onReset }) => {
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const [activeClip, setActiveClip] = useState<ClipData | null>(null);
  const [videoUrl, setVideoUrl] = useState<string>("");
  
  // Rendering State
  const [processingClipId, setProcessingClipId] = useState<string | null>(null);

  // Refs for rendering engine
  const renderVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);

  // --- Initialization ---

  useEffect(() => {
    if (originalFile) {
      const url = URL.createObjectURL(originalFile);
      setVideoUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [originalFile]);

  // --- Optimized Recording Logic ---

  const handleSingleDownload = async (clip: ClipData) => {
    if (processingClipId) return; // Prevent double clicks
    setProcessingClipId(clip.id);

    try {
      const blob = await recordClip(clip);
      triggerDownload(clip.title, blob, clip.id);
    } catch (e) {
      console.error("Recording failed", e);
      alert("Could not generate clip. Please try again.");
    } finally {
      setProcessingClipId(null);
    }
  };

  const triggerDownload = (title: string, blob: Blob, id: string) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/[^a-z0-9]/gi, '_').substring(0, 50)}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloaded(prev => new Set(prev).add(id));
  };

  const recordClip = (clip: ClipData): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const video = renderVideoRef.current;
      const canvas = canvasRef.current;
      
      if (!video || !canvas || !originalFile) {
        reject("Resources not ready");
        return;
      }

      const { width: targetW, height: targetH } = getTargetDimensions(aspectRatio);
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d', { alpha: false });

      // Setup Audio (Capture from video element)
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaElementSource(video);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
      source.connect(audioCtx.destination); // Optional: Let user hear it while recording? Maybe better to keep silent.

      // Capture Stream at 30 FPS (Standard, preventing lag)
      const stream = canvas.captureStream(30); 
      const audioTrack = dest.stream.getAudioTracks()[0];
      if (audioTrack) {
        stream.addTrack(audioTrack);
      }

      // Use standard browser recording (default settings are usually optimized for the hardware)
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        // Cleanup
        source.disconnect();
        audioCtx.close();
        resolve(blob);
      };

      // --- Drawing Logic ---

      // Calculate Crop (Center Crop)
      const videoAspect = (video.videoWidth || 1920) / (video.videoHeight || 1080);
      const targetAspect = targetW / targetH;
      let sX = 0, sY = 0, sW = video.videoWidth, sH = video.videoHeight;

      if (videoAspect > targetAspect) {
        const newWidth = video.videoHeight * targetAspect;
        sX = (video.videoWidth - newWidth) / 2;
        sW = newWidth;
      } else {
        const newHeight = video.videoWidth / targetAspect;
        sY = (video.videoHeight - newHeight) / 2;
        sH = newHeight;
      }

      const drawFrame = () => {
        if (video.paused || video.ended) return;

        if (ctx) {
           ctx.drawImage(video, sX, sY, sW, sH, 0, 0, targetW, targetH);
        }
        
        const elapsed = video.currentTime - clip.startTime;
        
        if (elapsed >= clip.duration) {
           video.pause();
           setTimeout(() => {
             if (recorder.state === "recording") recorder.stop();
           }, 100);
        } else {
           requestRef.current = requestAnimationFrame(drawFrame);
        }
      };

      video.onseeked = () => {
        recorder.start();
        video.play().then(() => {
           drawFrame();
        }).catch((e) => {
          console.error("Play error", e);
          reject(e);
        });
      };

      // Start
      video.currentTime = clip.startTime; 
    });
  };

  const getContainerClass = () => {
    switch (aspectRatio) {
      case AspectRatio.VERTICAL: return 'aspect-[9/16]';
      case AspectRatio.HORIZONTAL: return 'aspect-video';
      case AspectRatio.SQUARE: return 'aspect-square';
      default: return 'aspect-video';
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto animate-in fade-in duration-700 relative">
      
      {/* Hidden Recording Elements */}
      <div className="fixed top-0 left-0 opacity-0 pointer-events-none -z-50">
        <video 
           ref={renderVideoRef} 
           src={videoUrl} 
           crossOrigin="anonymous"
           playsInline
           muted // We handle audio via WebAudio graph
        />
        <canvas ref={canvasRef} />
      </div>

      {/* Header Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Your Klug Clips Are Ready!</h2>
          <p className="text-slate-400">Generated from: {originalFile?.name}</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={onReset}
            disabled={!!processingClipId}
            className="px-6 py-3 text-slate-300 hover:text-white font-medium transition-colors disabled:opacity-50"
          >
            Start Over
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {clips.map((clip) => {
          const isDownloaded = downloaded.has(clip.id);
          const isProcessing = processingClipId === clip.id;

          return (
            <div 
              key={clip.id} 
              className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 hover:border-slate-500 transition-all hover:shadow-xl group flex flex-col"
            >
              {/* Preview Area (Thumbnail) */}
              <div 
                className={`relative w-full ${getContainerClass()} bg-slate-900 group cursor-pointer overflow-hidden`}
                onClick={() => !isProcessing && setActiveClip(clip)}
              >
                {/* Gradient BG */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-700 to-slate-800" />
                </div>
                
                {/* Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform border border-white/20">
                      <Play className="w-8 h-8 text-white fill-white ml-1" />
                   </div>
                </div>

                {/* Score Badge */}
                <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-md px-2 py-1 rounded-md flex items-center gap-1 border border-white/10">
                  <BarChart2 className="w-3 h-3 text-green-400" />
                  <span className="text-xs font-bold text-green-400">{clip.viralityScore}</span>
                </div>

                {/* Duration Badge */}
                <div className="absolute bottom-3 right-3 bg-black/80 px-2 py-0.5 rounded text-xs font-mono text-white">
                  0:{clip.duration}
                </div>
              </div>

              {/* Content */}
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="text-white font-bold text-lg leading-tight mb-3 line-clamp-2 min-h-[3.5rem]" title={clip.title}>
                  {clip.title}
                </h3>
                
                <div className="mt-auto pt-4 space-y-3">
                   <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                      <span>Start: {Math.floor(clip.startTime)}s</span>
                      <span>Dur: {clip.duration}s</span>
                   </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleSingleDownload(clip); }}
                    disabled={isProcessing}
                    className={`
                      w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm transition-all
                      ${isDownloaded 
                        ? 'bg-slate-700 text-slate-400'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 active:translate-y-0.5'
                      }
                      ${isProcessing ? 'opacity-75 cursor-not-allowed' : ''}
                    `}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Preparing Clip...
                      </>
                    ) : isDownloaded ? (
                      <>
                        <Check className="w-4 h-4" /> Downloaded
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" /> Download Clip
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Preview Modal */}
      {activeClip && !processingClipId && (
        <PreviewModal 
          clip={activeClip} 
          videoUrl={videoUrl} 
          ratioClass={getContainerClass()} 
          onClose={() => setActiveClip(null)}
          onDownload={() => {
            setActiveClip(null);
            handleSingleDownload(activeClip);
          }}
        />
      )}
    </div>
  );
};

// Subcomponent for Preview Modal
const PreviewModal = ({ clip, videoUrl, ratioClass, onClose, onDownload }: any) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.currentTime = clip.startTime;
      videoRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(console.error);
    }
  }, [clip]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && videoRef.current.currentTime >= clip.startTime + clip.duration) {
      videoRef.current.currentTime = clip.startTime;
      videoRef.current.play();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl flex flex-col md:flex-row bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 max-h-[90vh]">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        <div className="flex-1 bg-black flex items-center justify-center p-4 md:p-8 relative">
            <div className={`relative ${ratioClass} max-h-[70vh] w-auto overflow-hidden rounded-lg shadow-lg border border-slate-800`}>
                <video
                  ref={videoRef}
                  src={videoUrl}
                  className="w-full h-full object-cover" 
                  playsInline
                  onClick={togglePlay}
                  onTimeUpdate={handleTimeUpdate}
                />
               {!isPlaying && (
                <div 
                  className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
                  onClick={togglePlay}
                >
                   <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                      <Play className="w-8 h-8 text-white fill-white ml-1" />
                   </div>
                </div>
              )}
            </div>
        </div>

        <div className="w-full md:w-80 bg-slate-800 p-6 flex flex-col justify-between border-l border-slate-700">
          <div>
            <h3 className="text-xl font-bold text-white mb-2">{clip.title}</h3>
            <div className="flex items-center gap-2 mb-6">
               <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs font-bold rounded">Score: {clip.viralityScore}</span>
               <span className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded">{clip.duration}s</span>
            </div>
            <p className="text-slate-400 text-sm">Previewing crop and timing.</p>
          </div>
          <button
            onClick={onDownload}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            <Download className="w-4 h-4" /> Download Clip
          </button>
        </div>
      </div>
    </div>
  );
}

export default ResultsGrid;