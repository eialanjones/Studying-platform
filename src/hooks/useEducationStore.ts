import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useEffect, useState, useCallback } from 'react';
import {
  AgentState,
  Subject,
  LearningSession,
  StudyMaterial,
  ChatMessage,
  UserProgress,
  DifficultyLevel,
  SubjectProgress,
  Achievement
} from '@/types';

interface EducationStore extends AgentState {
  // Core state
  currentSession?: LearningSession;
  subjects: Subject[];
  materials: StudyMaterial[];
  messages: ChatMessage[];
  userProgress: UserProgress;
  isTyping: boolean;

  // Actions
  updateAgentState: (updates: Partial<AgentState>) => void;
  setCurrentSession: (session: LearningSession | undefined) => void;
  addMaterial: (material: StudyMaterial) => void;
  addMessage: (message: ChatMessage) => void;
  setTyping: (typing: boolean) => void;
  updateProgress: (updates: Partial<UserProgress>) => void;
  addSubject: (subject: Subject) => void;
  updateSubjectProgress: (subjectId: string, progress: Partial<SubjectProgress>) => void;
  addAchievement: (achievement: Achievement) => void;

  // Session management
  startNewSession: (subjectId: string, topics: string[]) => LearningSession;
  endCurrentSession: () => void;

  // Utility actions
  clearMessages: () => void;
  resetAgentState: () => void;
  clearAllData: () => void;
  clearSessionData: () => void;
}

const defaultSubjects: Subject[] = [
  {
    id: 'math',
    name: 'Mathematics',
    category: 'mathematics',
    description: 'Mathematical concepts and problem-solving',
    difficulty: 'middle-school',
    icon: '📐',
    color: '#3B82F6'
  },
  {
    id: 'science',
    name: 'Science',
    category: 'science',
    description: 'Scientific principles and discoveries',
    difficulty: 'middle-school',
    icon: '🔬',
    color: '#10B981'
  },
  {
    id: 'history',
    name: 'History',
    category: 'history',
    description: 'Historical events and civilizations',
    difficulty: 'middle-school',
    icon: '📚',
    color: '#F59E0B'
  },
  {
    id: 'literature',
    name: 'Literature',
    category: 'literature',
    description: 'Literary works and analysis',
    difficulty: 'middle-school',
    icon: '📖',
    color: '#8B5CF6'
  }
];

const initialUserProgress: UserProgress = {
  userId: 'default_user',
  subjects: [],
  totalStudyTime: 0,
  sessionsCompleted: 0,
  materialsGenerated: 0,
  achievements: [],
  currentStreak: 0,
  lastActivityDate: new Date()
};

const initialAgentState: AgentState = {
  currentSubject: undefined,
  studentLevel: 'middle-school',
  learningObjectives: [],
  teachingStyle: 'interactive',
  previousTopics: [],
  proverbs: []
};

export const useEducationStore = create<EducationStore>()(
  persist(
    (set, get) => ({
      // Initial state
      ...initialAgentState,
      currentSession: undefined,
      subjects: defaultSubjects,
      materials: [],
      messages: [],
      userProgress: initialUserProgress,
      isTyping: false,

      // Core actions
      updateAgentState: (updates) =>
        set((state) => ({
          ...state,
          ...updates
        })),

      setCurrentSession: (session) =>
        set({ currentSession: session }),

      addMaterial: (material) =>
        set((state) => ({
          materials: [...state.materials, material],
          userProgress: {
            ...state.userProgress,
            materialsGenerated: state.userProgress.materialsGenerated + 1
          }
        })),

      addMessage: (message) =>
        set((state) => ({
          messages: [...state.messages, message]
        })),

      setTyping: (typing) =>
        set({ isTyping: typing }),

      updateProgress: (updates) =>
        set((state) => ({
          userProgress: { ...state.userProgress, ...updates }
        })),

      addSubject: (subject) =>
        set((state) => ({
          subjects: [...state.subjects, subject]
        })),

      updateSubjectProgress: (subjectId, progress) =>
        set((state) => {
          const existingProgressIndex = state.userProgress.subjects.findIndex(
            (p) => p.subjectId === subjectId
          );

          let updatedSubjects;
          if (existingProgressIndex >= 0) {
            updatedSubjects = [...state.userProgress.subjects];
            updatedSubjects[existingProgressIndex] = {
              ...updatedSubjects[existingProgressIndex],
              ...progress
            };
          } else {
            updatedSubjects = [
              ...state.userProgress.subjects,
              {
                subjectId,
                totalTimeSpent: 0,
                sessionsCompleted: 0,
                materialsGenerated: 0,
                topicsCovered: [],
                averageSessionDuration: 0,
                difficulty: 'middle-school' as DifficultyLevel,
                masteryLevel: 0,
                ...progress
              }
            ];
          }

          return {
            userProgress: {
              ...state.userProgress,
              subjects: updatedSubjects
            }
          };
        }),

      addAchievement: (achievement) =>
        set((state) => ({
          userProgress: {
            ...state.userProgress,
            achievements: [...state.userProgress.achievements, achievement]
          }
        })),

      // Session management
      startNewSession: (subjectId, topics) => {
        const sessionId = `session_${Date.now()}`;
        const session: LearningSession = {
          id: sessionId,
          subjectId,
          startTime: new Date(),
          topics,
          objectives: [],
          messages: [],
          materialsGenerated: [],
          progress: 0
        };

        set((state) => ({
          currentSession: session,
          messages: []
        }));

        return session;
      },

      endCurrentSession: () => {
        const { currentSession } = get();
        if (!currentSession) return;

        const endTime = new Date();
        const duration = endTime.getTime() - currentSession.startTime.getTime();
        const durationInMinutes = Math.floor(duration / (1000 * 60));

        set((state) => {
          const updatedSessions = state.userProgress.sessionsCompleted + 1;
          const updatedStudyTime = state.userProgress.totalStudyTime + durationInMinutes;

          // Update subject progress
          const subjectProgressUpdate = {
            totalTimeSpent: durationInMinutes,
            sessionsCompleted: 1,
            topicsCovered: currentSession.topics
          };

          const newState = {
            currentSession: undefined,
            userProgress: {
              ...state.userProgress,
              sessionsCompleted: updatedSessions,
              totalStudyTime: updatedStudyTime,
              lastActivityDate: endTime
            }
          };

          // Update subject progress if applicable
          const subjectIdx = state.userProgress.subjects.findIndex(
            (p) => p.subjectId === currentSession.subjectId
          );
          if (subjectIdx >= 0) {
            newState.userProgress.subjects[subjectIdx] = {
              ...state.userProgress.subjects[subjectIdx],
              totalTimeSpent: state.userProgress.subjects[subjectIdx].totalTimeSpent + durationInMinutes,
              sessionsCompleted: state.userProgress.subjects[subjectIdx].sessionsCompleted + 1,
              topicsCovered: [
                ...state.userProgress.subjects[subjectIdx].topicsCovered,
                ...currentSession.topics
              ].filter((v, i, a) => a.indexOf(v) === i) // remove duplicates
            };
          }

          return newState;
        });
      },

      // Utility actions
      clearMessages: () =>
        set({ messages: [] }),

      resetAgentState: () =>
        set({ ...initialAgentState }),

      // Comprehensive storage cleanup
      clearAllData: () =>
        set({
          ...initialAgentState,
          currentSession: undefined,
          subjects: defaultSubjects,
          materials: [],
          messages: [],
          userProgress: initialUserProgress,
          isTyping: false
        }),

      // Clear session-specific data but keep long-term progress
      clearSessionData: () =>
        set((state) => ({
          ...state,
          ...initialAgentState,
          currentSession: undefined,
          messages: [],
          isTyping: false
        }))
    }),
    {
      name: 'education-store',
      partialize: (state) => ({
        subjects: state.subjects,
        materials: state.materials,
        userProgress: state.userProgress,
        // Don't persist current messages or session state
      })
    }
  )
);

// Selectors for easier access
export const useAgentState = () => useEducationStore((state) => ({
  currentSubject: state.currentSubject,
  studentLevel: state.studentLevel,
  learningObjectives: state.learningObjectives,
  teachingStyle: state.teachingStyle,
  previousTopics: state.previousTopics,
  proverbs: state.proverbs
}));

export const useCurrentSubject = () => useEducationStore((state) =>
  state.subjects.find(s => s.id === state.currentSubject)
);

export const useEducationActions = () => useEducationStore((state) => ({
  updateAgentState: state.updateAgentState,
  setCurrentSession: state.setCurrentSession,
  addMaterial: state.addMaterial,
  addMessage: state.addMessage,
  setTyping: state.setTyping,
  updateProgress: state.updateProgress,
  addSubject: state.addSubject,
  updateSubjectProgress: state.updateSubjectProgress,
  addAchievement: state.addAchievement,
  startNewSession: state.startNewSession,
  endCurrentSession: state.endCurrentSession,
  clearMessages: state.clearMessages,
  resetAgentState: state.resetAgentState,
  clearAllData: state.clearAllData,
  clearSessionData: state.clearSessionData
}));

export const useCurrentSession = () => useEducationStore((state) => state.currentSession);
export const useStudyMaterials = () => useEducationStore((state) => state.materials);
export const useChatMessages = () => useEducationStore((state) => state.messages);
export const useUserProgress = () => useEducationStore((state) => state.userProgress);
export const useIsTyping = () => useEducationStore((state) => state.isTyping);
export const useSubjects = () => useEducationStore((state) => state.subjects);

// Hook to check if store has hydrated
export const useHasHydrated = () => {
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    // Note: This is a workaround for SSR hydration issues
    // The hasHydrated state will be true on the client side after mount
    setHasHydrated(true);
  }, []);

  return hasHydrated;
};