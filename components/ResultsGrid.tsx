import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Download, Play, BarChart2, Check, Archive, X, Pause } from 'lucide-react';
import { ClipData, AspectRatio } from '../types';

interface ResultsGridProps {
  clips: ClipData[];
  originalFile: File | null;
  aspectRatio: AspectRatio;
  onReset: () => void;
}

const ResultsGrid: React.FC<ResultsGridProps> = ({ clips, originalFile, aspectRatio, onReset }) => {
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  const [activeClip, setActiveClip] = useState<ClipData | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Create a Blob URL for the uploaded file so we can play it
  const videoObjectUrl = useMemo(() => {
    if (originalFile) {
      return URL.createObjectURL(originalFile);
    }
    return '';
  }, [originalFile]);

  // Clean up URL on unmount
  useEffect(() => {
    return () => {
      if (videoObjectUrl) {
        URL.revokeObjectURL(videoObjectUrl);
      }
    };
  }, [videoObjectUrl]);

  // Handle Video Playback Logic for Preview
  useEffect(() => {
    if (activeClip && videoRef.current) {
      const video = videoRef.current;
      video.currentTime = activeClip.startTime;
      video.play().then(() => setIsPlaying(true)).catch(e => console.error("Auto-play failed:", e));

      const handleTimeUpdate = () => {
        if (video.currentTime >= activeClip.startTime + activeClip.duration) {
          video.pause();
          setIsPlaying(false);
          video.currentTime = activeClip.startTime; // Reset to start
        }
      };

      video.addEventListener('timeupdate', handleTimeUpdate);
      return () => {
        video.removeEventListener('timeupdate', handleTimeUpdate);
        video.pause();
      };
    }
  }, [activeClip]);

  const handleCloseModal = () => {
    setActiveClip(null);
    setIsPlaying(false);
  };

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // Simulate download
  const handleDownload = (id: string, title: string) => {
    setDownloaded(prev => new Set(prev).add(id));
    
    // Create a dummy download link to simulate functionality
    const element = document.createElement("a");
    const file = new Blob(["Simulated Video Content: " + title], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.mp4`;
    document.body.appendChild(element); 
    element.click();
    document.body.removeChild(element);
  };

  const handleBatchDownload = () => {
     alert("Simulated: Starting ZIP download of 3 files...");
     clips.forEach(clip => setDownloaded(prev => new Set(prev).add(clip.id)));
  };

  // Determine container aspect ratio class
  const ratioClass = 
    aspectRatio === AspectRatio.VERTICAL ? 'aspect-[9/16]' :
    aspectRatio === AspectRatio.HORIZONTAL ? 'aspect-video' : 
    'aspect-square';

  return (
    <div className="w-full max-w-6xl mx-auto animate-in fade-in duration-700">
      
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Your Klug Clips Are Ready!</h2>
          <p className="text-slate-400">Generated from: {originalFile?.name}</p>
        </div>
        <div className="flex gap-4">
          <button 
            onClick={onReset}
            className="px-6 py-3 text-slate-300 hover:text-white font-medium transition-colors"
          >
            Start Over
          </button>
          <button 
            onClick={handleBatchDownload}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-6 py-3 rounded-full font-bold shadow-lg shadow-green-900/20 transition-all hover:scale-105 active:scale-95"
          >
            <Archive className="w-5 h-5" />
            Download All (ZIP)
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {clips.map((clip) => {
          const isDownloaded = downloaded.has(clip.id);

          return (
            <div 
              key={clip.id} 
              className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 hover:border-slate-500 transition-all hover:shadow-xl group flex flex-col"
            >
              {/* Preview Area (Thumbnail) */}
              <div 
                className={`relative w-full ${ratioClass} bg-slate-900 group cursor-pointer overflow-hidden`}
                onClick={() => setActiveClip(clip)}
              >
                {/* Simulated Center Crop Thumbnail using the actual video (if possible) or gradient */}
                <div className="absolute inset-0 flex items-center justify-center">
                   {/* We can use the video itself as a thumbnail if we want, but let's stick to the gradient/play button for the grid view 
                       to avoid loading too many video instances. */}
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
                    onClick={(e) => { e.stopPropagation(); handleDownload(clip.id, clip.title); }}
                    className={`
                      w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold text-sm transition-all
                      ${isDownloaded 
                        ? 'bg-slate-700 text-slate-400 cursor-default'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-900/20 active:translate-y-0.5'
                      }
                    `}
                  >
                    {isDownloaded ? (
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

      {/* Video Preview Modal */}
      {activeClip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="relative w-full max-w-5xl flex flex-col md:flex-row bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 max-h-[90vh]">
            
            {/* Close Button */}
            <button 
              onClick={handleCloseModal}
              className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/80 text-white rounded-full transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Video Player Section */}
            <div className="flex-1 bg-black flex items-center justify-center p-4 md:p-8 relative">
                {/* 
                    The container handles the Aspect Ratio. 
                    The Video element uses object-cover to simulate the 'crop'.
                */}
                <div className={`relative ${ratioClass} max-h-[70vh] w-auto overflow-hidden rounded-lg shadow-lg border border-slate-800`}>
                  {videoObjectUrl && (
                    <video
                      ref={videoRef}
                      src={videoObjectUrl}
                      className="w-full h-full object-cover" // This is the magic class that simulates the AI cropping
                      playsInline
                      onClick={togglePlayPause}
                    />
                  )}
                  {/* Overlay Play/Pause Control if needed */}
                   {!isPlaying && (
                    <div 
                      className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
                      onClick={togglePlayPause}
                    >
                       <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center hover:scale-110 transition-transform">
                          <Play className="w-8 h-8 text-white fill-white ml-1" />
                       </div>
                    </div>
                  )}
                </div>
            </div>

            {/* Sidebar / Info Section */}
            <div className="w-full md:w-80 bg-slate-800 p-6 flex flex-col justify-between border-l border-slate-700">
              <div>
                <h3 className="text-xl font-bold text-white mb-2">{activeClip.title}</h3>
                <div className="flex items-center gap-2 mb-6">
                   <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs font-bold rounded">
                     Score: {activeClip.viralityScore}
                   </span>
                   <span className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded">
                     {activeClip.duration}s
                   </span>
                </div>
                <p className="text-slate-400 text-sm">
                  This clip simulates an auto-cropped vertical segment from your original video.
                  <br/><br/>
                  In a production environment, this would be physically cropped and exported by FFmpeg on the server.
                </p>
              </div>

              <div className="mt-8 space-y-3">
                 <button
                    onClick={togglePlayPause}
                    className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
                  >
                    {isPlaying ? <><Pause className="w-4 h-4"/> Pause Preview</> : <><Play className="w-4 h-4"/> Play Preview</>}
                  </button>

                  <button
                    onClick={() => handleDownload(activeClip.id, activeClip.title)}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20 transition-all active:scale-95"
                  >
                    <Download className="w-4 h-4" /> Download Clip
                  </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultsGrid;