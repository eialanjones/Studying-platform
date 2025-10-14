import { useEffect, useRef, useState } from 'react';
import { useEducationActions, useCurrentSession, useAgentState, useCurrentSubject } from './useEducationStore';
import { LearningSession, SessionMetrics } from '@/types';

interface UseStudySessionOptions {
  autoSave?: boolean;
  onSessionStart?: (session: LearningSession) => void;
  onSessionEnd?: (session: LearningSession, metrics: SessionMetrics) => void;
  onProgressUpdate?: (progress: number) => void;
}

interface UseStudySessionReturn {
  session: LearningSession | undefined;
  isSessionActive: boolean;
  sessionDuration: number;
  sessionProgress: number;
  topicsCovered: string[];
  materialsGenerated: number;
  messagesCount: number;

  // Actions
  startSession: (subjectId: string, topics: string[], objectives?: string[]) => LearningSession;
  endSession: (summary?: string) => void;
  pauseSession: () => void;
  resumeSession: () => void;
  updateProgress: (progress: number) => void;
  markTopicCovered: (topic: string) => void;

  // Computed values
  formattedDuration: string;
  averageTimePerTopic: number;
  sessionEfficiency: number;
}

export const useStudySession = (options: UseStudySessionOptions = {}): UseStudySessionReturn => {
  const {
    autoSave = true,
    onSessionStart,
    onSessionEnd,
    onProgressUpdate
  } = options;

  const {
    startNewSession,
    endCurrentSession,
    setCurrentSession,
    updateAgentState,
    addMessage,
    addMaterial
  } = useEducationActions();

  const currentSession = useCurrentSession();
  const agentState = useAgentState();
  const currentSubject = useCurrentSubject();

  const [isPaused, setIsPaused] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
  const [totalPausedTime, setTotalPausedTime] = useState(0);
  const [pauseStartTime, setPauseStartTime] = useState<Date | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Calculate session duration in real-time
  const getSessionDuration = (): number => {
    if (!sessionStartTime) return 0;

    const now = new Date();
    let duration = now.getTime() - sessionStartTime.getTime();

    // Subtract paused time
    if (isPaused && pauseStartTime) {
      duration -= (now.getTime() - pauseStartTime.getTime());
    } else {
      duration -= totalPausedTime;
    }

    return Math.max(0, Math.floor(duration / 1000)); // Return seconds
  };

  const [sessionDuration, setSessionDuration] = useState(0);

  // Update duration every second when session is active
  useEffect(() => {
    if (currentSession && !isPaused) {
      intervalRef.current = setInterval(() => {
        setSessionDuration(getSessionDuration());
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [currentSession, isPaused, sessionStartTime, totalPausedTime]);

  // Format duration as readable string
  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}h ${minutes}m ${secs}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${secs}s`;
    } else {
      return `${secs}s`;
    }
  };

  const startSession = (subjectId: string, topics: string[], objectives: string[] = []): LearningSession => {
    // End any existing session first
    if (currentSession) {
      endSession();
    }

    // Update agent state
    updateAgentState({
      currentSubject: subjectId,
      learningObjectives: objectives,
      previousTopics: topics
    });

    // Create new session
    const session = startNewSession(subjectId, topics);
    session.objectives = objectives.map((obj, index) => ({
      id: `obj_${index}`,
      description: obj,
      completed: false
    }));

    setCurrentSession(session);
    setSessionStartTime(new Date());
    setSessionDuration(0);
    setIsPaused(false);
    setTotalPausedTime(0);

    // Add system message
    addMessage({
      id: `msg_${Date.now()}`,
      role: 'system',
      content: `Study session started for ${currentSubject?.name || subjectId}`,
      timestamp: new Date(),
      metadata: {
        subject: currentSubject?.name,
        toolUsed: 'startSession'
      }
    });

    onSessionStart?.(session);
    return session;
  };

  const endSession = (summary?: string) => {
    if (!currentSession) return;

    const endTime = new Date();
    const finalDuration = getSessionDuration();

    // Update session with final data
    const updatedSession: LearningSession = {
      ...currentSession,
      endTime,
      progress: 100 // Mark as complete
    };

    // Add summary message if provided
    if (summary) {
      addMessage({
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: `Session summary: ${summary}`,
        timestamp: endTime,
        metadata: {
          subject: currentSubject?.name,
          toolUsed: 'endSession',
          summary
        }
      });
    }

    // Calculate session metrics
    const metrics: SessionMetrics = {
      sessionId: currentSession.id,
      duration: finalDuration,
      topicsCovered: currentSession.topics.length,
      materialsGenerated: currentSession.materialsGenerated.length,
      messagesCount: currentSession.messages.length,
      averageTimePerTopic: currentSession.topics.length > 0 ? finalDuration / currentSession.topics.length : 0,
      sessionEfficiency: calculateSessionEfficiency(updatedSession)
    };

    setCurrentSession(updatedSession);
    endCurrentSession();

    // Clean up state
    setSessionStartTime(null);
    setSessionDuration(0);
    setIsPaused(false);
    setTotalPausedTime(0);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    onSessionEnd?.(updatedSession, metrics);
  };

  const pauseSession = () => {
    if (!currentSession || isPaused) return;

    setIsPaused(true);
    setPauseStartTime(new Date());

    addMessage({
      id: `msg_${Date.now()}`,
      role: 'system',
      content: 'Study session paused',
      timestamp: new Date(),
      metadata: {
        subject: currentSubject?.name,
        toolUsed: 'pauseSession'
      }
    });
  };

  const resumeSession = () => {
    if (!currentSession || !isPaused) return;

    if (pauseStartTime) {
      const pauseDuration = new Date().getTime() - pauseStartTime.getTime();
      setTotalPausedTime(prev => prev + pauseDuration);
      setPauseStartTime(null);
    }

    setIsPaused(false);

    addMessage({
      id: `msg_${Date.now()}`,
      role: 'system',
      content: 'Study session resumed',
      timestamp: new Date(),
      metadata: {
        subject: currentSubject?.name,
        toolUsed: 'resumeSession'
      }
    });
  };

  const updateProgress = (progress: number) => {
    if (!currentSession) return;

    const updatedSession = {
      ...currentSession,
      progress: Math.max(0, Math.min(100, progress))
    };

    setCurrentSession(updatedSession);
    onProgressUpdate?.(progress);
  };

  const markTopicCovered = (topic: string) => {
    if (!currentSession) return;

    const updatedTopics = currentSession.topics.includes(topic)
      ? currentSession.topics
      : [...currentSession.topics, topic];

    const updatedSession = {
      ...currentSession,
      topics: updatedTopics
    };

    setCurrentSession(updatedSession);

    // Update agent state
    const previousTopics = agentState.previousTopics || [];
    if (!previousTopics.includes(topic)) {
      updateAgentState({
        previousTopics: [...previousTopics, topic]
      });
    }
  };

  // Calculate session efficiency
  const calculateSessionEfficiency = (session: LearningSession): number => {
    if (!session.topics.length) return 0;

    const completedObjectives = session.objectives.filter(obj => obj.completed).length;
    const totalObjectives = session.objectives.length;

    const objectiveCompletionRate = totalObjectives > 0 ? (completedObjectives / totalObjectives) * 100 : 0;
    const materialGenerationRate = Math.min(100, session.materialsGenerated.length * 20); // 20% per material
    const topicCoverageRate = 100; // All topics are considered covered if they're in the array

    return Math.round((objectiveCompletionRate + materialGenerationRate + topicCoverageRate) / 3);
  };

  // Computed values
  const formattedDuration = formatDuration(sessionDuration);
  const averageTimePerTopic = currentSession?.topics.length
    ? Math.floor(sessionDuration / currentSession.topics.length)
    : 0;
  const sessionEfficiency = currentSession
    ? calculateSessionEfficiency(currentSession)
    : 0;

  return {
    session: currentSession,
    isSessionActive: !!currentSession && !isPaused,
    sessionDuration,
    sessionProgress: currentSession?.progress || 0,
    topicsCovered: currentSession?.topics || [],
    materialsGenerated: currentSession?.materialsGenerated.length || 0,
    messagesCount: currentSession?.messages.length || 0,

    // Actions
    startSession,
    endSession,
    pauseSession,
    resumeSession,
    updateProgress,
    markTopicCovered,

    // Computed values
    formattedDuration,
    averageTimePerTopic,
    sessionEfficiency
  };
};

// Additional hook for session history and analytics
export const useSessionHistory = () => {
  const { userProgress, materials, subjects } = useEducationActions();

  // This would typically fetch from a database, but for now we'll use what's in memory
  const getRecentSessions = (limit: number = 10) => {
    // This is a placeholder - in a real app, you'd fetch from your backend
    return [];
  };

  const getSubjectStats = (subjectId: string) => {
    // Placeholder implementation
    return {
      totalSessions: 0,
      totalTime: 0,
      averageSessionLength: 0,
      materialsGenerated: 0,
      lastSessionDate: null
    };
  };

  const getOverallStats = () => {
    return {
      totalStudyTime: 0,
      totalSessions: 0,
      favoriteSubject: '',
      averageSessionLength: 0,
      streakDays: 0
    };
  };

  return {
    getRecentSessions,
    getSubjectStats,
    getOverallStats
  };
};