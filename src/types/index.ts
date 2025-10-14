// Core educational platform types

export interface Subject {
  id: string;
  name: string;
  category: SubjectCategory;
  description: string;
  difficulty: DifficultyLevel;
  icon?: string;
  color?: string;
}

export type SubjectCategory =
  | 'mathematics'
  | 'science'
  | 'history'
  | 'literature'
  | 'languages'
  | 'arts'
  | 'technology'
  | 'other';

export type DifficultyLevel =
  | 'elementary'
  | 'middle-school'
  | 'high-school'
  | 'college'
  | 'adult'
  | 'advanced';

export interface LearningObjective {
  id: string;
  description: string;
  completed: boolean;
  completedAt?: Date;
}

export interface LearningSession {
  id: string;
  subjectId: string;
  startTime: Date;
  endTime?: Date;
  topics: string[];
  objectives: LearningObjective[];
  messages: ChatMessage[];
  materialsGenerated: StudyMaterial[];
  progress: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
  metadata?: {
    subject?: string;
    topic?: string;
    toolUsed?: string;
    [key: string]: any;
  };
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
  result?: any;
  status: 'pending' | 'completed' | 'error';
  error?: string;
}

export interface StudyMaterial {
  id: string;
  type: MaterialType;
  title: string;
  content: string;
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  estimatedStudyTime: number; // in minutes
  createdAt: Date;
  sessionId?: string;
  tags: string[];
  metadata?: Record<string, any>;
}

export type MaterialType =
  | 'lesson-plan'
  | 'summary'
  | 'flashcards'
  | 'study-guide'
  | 'presentation'
  | 'worksheet'
  | 'quiz'
  | 'explanation';

export interface UserProgress {
  userId: string;
  subjects: SubjectProgress[];
  totalStudyTime: number;
  sessionsCompleted: number;
  materialsGenerated: number;
  achievements: Achievement[];
  currentStreak: number;
  lastActivityDate: Date;
}

export interface SubjectProgress {
  subjectId: string;
  totalTimeSpent: number;
  sessionsCompleted: number;
  materialsGenerated: number;
  topicsCovered: string[];
  averageSessionDuration: number;
  difficulty: DifficultyLevel;
  masteryLevel: number; // 0-100
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: Date;
  category: 'time' | 'sessions' | 'materials' | 'subjects' | 'streaks';
}

export interface AgentState {
  currentSubject?: string;
  studentLevel?: DifficultyLevel;
  learningObjectives?: string[];
  teachingStyle?: string;
  previousTopics?: string[];
  proverbs?: string[];
}

export interface ToolParameters {
  [key: string]: any;
}

export interface CopilotAction {
  name: string;
  description: string;
  parameters: ToolParameters[];
  handler: (args: ToolParameters) => void | Promise<void>;
  available?: string;
  render?: (args: { args: ToolParameters }) => React.ReactNode;
}

// UI Component Props
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  icon?: string;
  badge?: number;
  active?: boolean;
}

// Filter and Search Types
export interface MaterialFilter {
  type?: MaterialType;
  subject?: string;
  difficulty?: DifficultyLevel;
  dateRange?: {
    start: Date;
    end: Date;
  };
  tags?: string[];
}

export interface SearchOptions {
  query: string;
  filters?: MaterialFilter;
  sortBy?: 'relevance' | 'date' | 'title' | 'duration';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface SearchResult<T> {
  items: T[];
  total: number;
  hasMore: boolean;
  nextOffset?: number;
}

export interface SessionMetrics {
  sessionId: string;
  duration: number; // in seconds
  topicsCovered: number;
  materialsGenerated: number;
  messagesCount: number;
  averageTimePerTopic: number;
  sessionEfficiency: number; // 0-100
}