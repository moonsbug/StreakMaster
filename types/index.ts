export type TaskTimeframe = 'daily' | 'weekly' | 'monthly';

export type ImportanceLevel = 'low' | 'medium' | 'high' | 'critical';

export interface TaskCategory {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  importance: ImportanceLevel;
  timeframe: TaskTimeframe;
  streak: number;
  completionCount: number;
  totalRating: number;
  lastCompleted?: string;
  createdAt: string;
}

export interface OneTimeTask {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  importance: ImportanceLevel;
  deadline: string;
  isCompleted: boolean;
  rating?: number;
  completedAt?: string;
  createdAt: string;
}

export const DEFAULT_CATEGORIES: TaskCategory[] = [
  { id: 'fitness', name: 'Fitness', icon: 'fitness-center', color: '#FF6B6B' },
  { id: 'work', name: 'Work', icon: 'work', color: '#4ECDC4' },
  { id: 'study', name: 'Study', icon: 'school', color: '#45B7D1' },
  { id: 'health', name: 'Health', icon: 'favorite', color: '#96CEB4' },
  { id: 'creative', name: 'Creative', icon: 'palette', color: '#FFEAA7' },
  { id: 'social', name: 'Social', icon: 'people', color: '#DDA0DD' },
  { id: 'personal', name: 'Personal', icon: 'person', color: '#98D8C8' },
  { id: 'other', name: 'Other', icon: 'category', color: '#F7DC6F' },
];

export const IMPORTANCE_LEVELS: { level: ImportanceLevel; label: string; color: string; }[] = [
  { level: 'low', label: 'Low', color: '#95A5A6' },
  { level: 'medium', label: 'Medium', color: '#3498DB' },
  { level: 'high', label: 'High', color: '#E67E22' },
  { level: 'critical', label: 'Critical', color: '#E74C3C' },
];