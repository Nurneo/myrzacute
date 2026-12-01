export interface DailyMessage {
  date: string; // Format: YYYY-MM-DD
  title: string;
  message: string;
  hideSecondLine?: boolean;
}

export type PickupLine = string;
export type Roast = string;

export interface Memory {
  id: string;
  date: string;
  title: string;
  description: string;
  imageUrl: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  language: string;
  audioEnabled: boolean;
  animationsEnabled: boolean;
}