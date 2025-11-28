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
        if (!generatedClips || generatedClips.length === 0) {
           throw new Error("No clips were generated.");
        }
        setClips(generatedClips);
      } catch (e: any) {
        console.error("Generation failed", e);
        const errorMsg = e.message || "Unknown error";
        alert(`AI Processing Failed: ${errorMsg}\n\nPlease check your internet connection and ensure your API key is correctly configured in your deployment settings.`);
        setCurrentState(AppState.UPLOAD);
      } finally {
        setIsProcessing(false);
        // We don't change state here immediately; 
        // ProcessingScreen calls onComplete when both timer AND isProcessing are done.
      }
    };

    videoElement.onerror = () => {
        setIsProcessing(false);
        alert("Failed to load video file.");
        setCurrentState(AppState.UPLOAD);
    };

    videoElement.src = URL.createObjectURL(selectedFile);
  };

  const handleProcessingScreenFinished = () => {
    if (!isProcessing && clips.length > 0) {
      setCurrentState(AppState.RESULTS);
    } else if (!isProcessing && clips.length === 0) {
        // Fallback if processing finished but no clips (error state usually handles this, but just in case)
        setCurrentState(AppState.UPLOAD);
    }
  };

  const handleReset = () => {
