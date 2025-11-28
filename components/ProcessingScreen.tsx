import React, { useEffect, useState } from 'react';
import { Loader2, BrainCircuit, Scissors, Sparkles, CheckCircle2 } from 'lucide-react';

interface ProcessingScreenProps {
  isLoading: boolean;
  onComplete: () => void;
}

const ProcessingScreen: React.FC<ProcessingScreenProps> = ({ isLoading, onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  const steps = [
    { label: 'Scanning video for viral segments...', icon: BrainCircuit },
    { label: 'Extracting keyframes from clips...', icon: Scissors },
    { label: 'Analyzing visual content...', icon: Sparkles },
    { label: 'Generating context-aware titles...', icon: Loader2 },
  ];

  useEffect(() => {
    // We want the progress bar to move fast initially, then hang at 90% until `isLoading` becomes false.
    let timer: ReturnType<typeof setInterval>;
    
    const updateProgress = () => {
      setProgress(prev => {
        // If we are still loading, cap at 90%
        if (isLoading) {
          if (prev >= 90) return 90;
          // Logarithmic slowdown
          const increment = Math.max(0.5, (90 - prev) / 20);
          return prev + increment;
        } 
        // If loading is done, quickly go to 100
        else {
          if (prev >= 100) return 100;
          return prev + 5;
        }
      });
    };

    timer = setInterval(updateProgress, 100);

    return () => clearInterval(timer);
  }, [isLoading]);

  // Handle step updates based on progress
  useEffect(() => {
    const stepsCount = steps.length;
    // Map 0-90% to the first 3 steps, use the last step for the final polish
    const currentStep = Math.min(
      Math.floor((progress / 95) * stepsCount), 
      stepsCount - 1
    );
    setStepIndex(currentStep);

    if (progress >= 100 && !isLoading) {
      setTimeout(onComplete, 800);
    }
  }, [progress, isLoading, onComplete, steps.length]);

  return (
    <div className="w-full max-w-2xl mx-auto text-center py-12">
      <div className="relative w-32 h-32 mx-auto mb-8">
        <div className="absolute inset-0 border-4 border-slate-700 rounded-full"></div>
        <div 
          className="absolute inset-0 border-4 border-blue-500 rounded-full border-t-transparent animate-spin"
          style={{ animationDuration: '1.5s' }}
        ></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-white">{Math.round(progress)}%</span>
        </div>
      </div>

      <h2 className="text-3xl font-bold text-white mb-8">Klug Clipper is Thinking</h2>

      <div className="space-y-4 max-w-md mx-auto text-left">
        {steps.map((step, idx) => {
          const StepIcon = step.icon;
          const isActive = idx === stepIndex;
          const isCompleted = idx < stepIndex;

          return (
            <div 
              key={idx}
              className={`
                flex items-center space-x-4 p-3 rounded-lg transition-all duration-300
                ${isActive ? 'bg-slate-800 border border-slate-700 scale-105' : 'opacity-50'}
                ${isCompleted ? 'text-green-400' : ''}
              `}
            >
              <div className={`
                p-2 rounded-full 
                ${isCompleted ? 'bg-green-500/20' : isActive ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700'}
              `}>
                {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <StepIcon className={`w-5 h-5 ${isActive ? 'animate-pulse' : ''}`} />}
              </div>
              <span className={`font-medium ${isActive ? 'text-white' : 'text-slate-400'}`}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProcessingScreen;