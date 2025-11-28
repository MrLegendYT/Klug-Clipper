export enum AspectRatio {
  VERTICAL = '9:16',
  HORIZONTAL = '16:9',
  SQUARE = '1:1',
}

export interface ClipData {
  id: string;
  title: string;
  startTime: number; // in seconds
  duration: number; // in seconds
  viralityScore: number; // 1-100
  thumbnailUrl?: string; // Placeholder or generated
}

export enum AppState {
  UPLOAD = 'UPLOAD',
  CONFIG = 'CONFIG',
  PROCESSING = 'PROCESSING',
  RESULTS = 'RESULTS',
}

export interface ProcessingStep {
  label: string;
  status: 'pending' | 'active' | 'completed';
}
