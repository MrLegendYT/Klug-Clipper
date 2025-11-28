import React, { useState } from 'react';
import { Scissors, Video, Github } from 'lucide-react';
import UploadArea from './components/UploadArea';
import AspectRatioSelector from './components/AspectRatioSelector';
import ProcessingScreen from './components/ProcessingScreen';
import ResultsGrid from './components/ResultsGrid';
import { AppState, AspectRatio, ClipData } from './types';
import { generateClipMetadata } from './services/geminiService';

const App: React.FC = () => {
  const [currentState, setCurrentState] = useState<AppState>(AppState.UPLOAD);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio | null>(null);
  const [clips, setClips] = useState<ClipData[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Handlers
  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setCurrentState(AppState.CONFIG);
  };

  const handleRatioSelect = (ratio: AspectRatio) => {
    setAspectRatio(ratio);
  };

  const handleGenerate = () => {
    if (!selectedFile) return;

    setCurrentState(AppState.PROCESSING);
    setIsProcessing(true);
    
    // Attempt to detect actual duration, otherwise default to 600s
    const videoElement = document.createElement('video');
    videoElement.preload = 'metadata';
    
    videoElement.onloadedmetadata = async () => {
      URL.revokeObjectURL(videoElement.src);
      const duration = videoElement.duration || 600;
      
      try {
        const generatedClips = await generateClipMetadata(selectedFile, duration);
        setClips(generatedClips);
      } catch (e) {
        console.error("Generation failed", e);
        // Fallback or error handling could go here
      } finally {
        setIsProcessing(false);
        // We don't change state here immediately; 
        // ProcessingScreen calls onComplete when both timer AND isProcessing are done.
      }
    };

    videoElement.src = URL.createObjectURL(selectedFile);
  };

  const handleProcessingScreenFinished = () => {
    if (!isProcessing) {
      setCurrentState(AppState.RESULTS);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setAspectRatio(null);
    setClips([]);
    setCurrentState(AppState.UPLOAD);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-50 selection:bg-blue-500/30">
      
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={handleReset}>
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
              Klug Clipper
            </span>
          </div>
          
          <div className="hidden sm:flex items-center gap-4 text-sm text-slate-400">
            <span className="flex items-center gap-1">
               <Video className="w-4 h-4" /> MP4/MOV Support
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-8">
        
        {/* State: Upload */}
        {currentState === AppState.UPLOAD && (
          <div className="w-full max-w-4xl mx-auto animate-in fade-in zoom-in duration-500">
            <div className="text-center mb-12">
              <h1 className="text-4xl sm:text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400">
                Repurpose Long Video into<br /> Viral Shorts Instantly
              </h1>
              <p className="text-lg text-slate-400 max-w-2xl mx-auto">
                AI-powered editing that finds your best moments, crops them for social media, and generates catchy titles.
              </p>
            </div>
            <UploadArea onFileSelect={handleFileSelect} />
          </div>
        )}

        {/* State: Config (Select Ratio) */}
        {currentState === AppState.CONFIG && (
          <div className="w-full">
            <div className="max-w-4xl mx-auto mb-8">
                <div className="flex items-center gap-2 text-slate-400 text-sm mb-4">
                    <button onClick={handleReset} className="hover:text-white transition-colors">Home</button>
                    <span>/</span>
                    <span className="text-white">{selectedFile?.name}</span>
                </div>
            </div>
            <AspectRatioSelector 
              selected={aspectRatio} 
              onSelect={handleRatioSelect}
              onGenerate={handleGenerate}
              disabled={false}
            />
          </div>
        )}

        {/* State: Processing */}
        {currentState === AppState.PROCESSING && (
          <ProcessingScreen 
            isLoading={isProcessing} 
            onComplete={handleProcessingScreenFinished} 
          />
        )}

        {/* State: Results */}
        {currentState === AppState.RESULTS && (
          <ResultsGrid 
            clips={clips} 
            originalFile={selectedFile}
            aspectRatio={aspectRatio || AspectRatio.VERTICAL}
            onReset={handleReset}
          />
        )}

      </main>

    </div>
  );
};

export default App;