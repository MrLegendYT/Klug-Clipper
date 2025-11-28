import React from 'react';
import { Smartphone, Monitor, Square } from 'lucide-react';
import { AspectRatio } from '../types';

interface AspectRatioSelectorProps {
  selected: AspectRatio | null;
  onSelect: (ratio: AspectRatio) => void;
  onGenerate: () => void;
  disabled: boolean;
}

const AspectRatioSelector: React.FC<AspectRatioSelectorProps> = ({ 
  selected, 
  onSelect, 
  onGenerate,
  disabled 
}) => {
  const options = [
    {
      id: AspectRatio.VERTICAL,
      label: 'Vertical (9:16)',
      sub: 'TikTok, Reels, Shorts',
      icon: Smartphone,
      aspect: 'aspect-[9/16]'
    },
    {
      id: AspectRatio.HORIZONTAL,
      label: 'Horizontal (16:9)',
      sub: 'YouTube Standard',
      icon: Monitor,
      aspect: 'aspect-video'
    },
    {
      id: AspectRatio.SQUARE,
      label: 'Square (1:1)',
      sub: 'Instagram, Facebook',
      icon: Square,
      aspect: 'aspect-square'
    }
  ];

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Select Output Format</h2>
        <p className="text-slate-400">Choose the aspect ratio for your generated clips.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {options.map((option) => {
          const isSelected = selected === option.id;
          const Icon = option.icon;
          
          return (
            <button
              key={option.id}
              onClick={() => onSelect(option.id)}
              className={`
                relative group p-6 rounded-xl border-2 text-left transition-all duration-300
                hover:scale-105
                ${isSelected 
                  ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20' 
                  : 'border-slate-700 bg-slate-800/50 hover:border-slate-500'
                }
              `}
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`p-3 rounded-lg ${isSelected ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-300'}`}>
                  <Icon className="w-6 h-6" />
                </div>
                {isSelected && (
                  <span className="px-2 py-1 bg-blue-500 text-white text-xs font-bold rounded-full">
                    Selected
                  </span>
                )}
              </div>
              <h3 className={`text-lg font-bold mb-1 ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                {option.label}
              </h3>
              <p className="text-sm text-slate-400">{option.sub}</p>
            </button>
          );
        })}
      </div>

      <div className="flex justify-center pt-8">
        <button
          onClick={onGenerate}
          disabled={!selected || disabled}
          className={`
            px-8 py-4 rounded-full text-lg font-bold shadow-lg transition-all duration-300
            ${(!selected || disabled)
              ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-blue-500/25 hover:scale-105 active:scale-95'
            }
          `}
        >
          {disabled ? 'Wait...' : 'Generate 3 Klug Clips'}
        </button>
      </div>
    </div>
  );
};

export default AspectRatioSelector;