import { UserProgress, SubjectProgress, Achievement, LearningSession, DifficultyLevel } from '@/types';

export interface ProgressMetrics {
  totalStudyTime: number;
  sessionsCompleted: number;
  averageSessionLength: number;
  currentStreak: number;
  longestStreak: number;
  favoriteSubject: string;
  masteryLevel: number;
  weeklyGoalProgress: number;
  monthlyGoalProgress: number;
}

export interface AchievementRule {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'time' | 'sessions' | 'materials' | 'subjects' | 'streaks' | 'special';
  condition: (progress: UserProgress) => boolean;
}

export class ProgressTracker {
  private static achievementRules: AchievementRule[] = [
    // Time-based achievements
    {
      id: 'first_hour',
      title: 'First Hour',
      description: 'Study for a total of 1 hour',
      icon: '⏰',
      category: 'time',
      condition: (progress) => progress.totalStudyTime >= 60
    },
    {
      id: 'time_champion_5h',
      title: 'Time Champion (5h)',
      description: 'Study for a total of 5 hours',
      icon: '🏆',
      category: 'time',
      condition: (progress) => progress.totalStudyTime >= 300
    },
    {
      id: 'time_master_20h',
      title: 'Time Master (20h)',
      description: 'Study for a total of 20 hours',
      icon: '👑',
      category: 'time',
      condition: (progress) => progress.totalStudyTime >= 1200
    },

    // Session-based achievements
    {
      id: 'first_session',
      title: 'Getting Started',
      description: 'Complete your first study session',
      icon: '🎯',
      category: 'sessions',
      condition: (progress) => progress.sessionsCompleted >= 1
    },
    {
      id: 'regular_learner_10',
      title: 'Regular Learner',
      description: 'Complete 10 study sessions',
      icon: '📚',
      category: 'sessions',
      condition: (progress) => progress.sessionsCompleted >= 10
    },
    {
      id: 'dedicated_student_50',
      title: 'Dedicated Student',
      description: 'Complete 50 study sessions',
      icon: '🎓',
      category: 'sessions',
      condition: (progress) => progress.sessionsCompleted >= 50
    },

    // Material generation achievements
    {
      id: 'first_material',
      title: 'Content Creator',
      description: 'Generate your first study material',
      icon: '📝',
      category: 'materials',
      condition: (progress) => progress.materialsGenerated >= 1
    },
    {
      id: 'prolific_creator_25',
      title: 'Prolific Creator',
      description: 'Generate 25 study materials',
      icon: '✍️',
      category: 'materials',
      condition: (progress) => progress.materialsGenerated >= 25
    },

    // Subject diversity achievements
    {
      id: 'explorer',
      title: 'Subject Explorer',
      description: 'Study in 3 different subjects',
      icon: '🌍',
      category: 'subjects',
      condition: (progress) => progress.subjects.length >= 3
    },
    {
      id: 'polymath',
      title: 'Polymath',
      description: 'Study in all available subjects',
      icon: '🧠',
      category: 'subjects',
      condition: (progress) => progress.subjects.length >= 4
    },

    // Streak achievements
    {
      id: 'streak_3',
      title: 'On a Roll',
      description: 'Maintain a 3-day study streak',
      icon: '🔥',
      category: 'streaks',
      condition: (progress) => progress.currentStreak >= 3
    },
    {
      id: 'streak_7',
      title: 'Week Warrior',
      description: 'Maintain a 7-day study streak',
      icon: '💪',
      category: 'streaks',
      condition: (progress) => progress.currentStreak >= 7
    },
    {
      id: 'streak_30',
      title: 'Monthly Master',
      description: 'Maintain a 30-day study streak',
      icon: '🌟',
      category: 'streaks',
      condition: (progress) => progress.currentStreak >= 30
    },

    // Special achievements
    {
      id: 'perfect_session',
      title: 'Perfect Session',
      description: 'Complete a session with 100% efficiency',
      icon: '💯',
      category: 'special',
      condition: (progress) => false // This would need additional session data
    },
    {
      id: 'night_owl',
      title: 'Night Owl',
      description: 'Study after 10 PM for 5 days',
      icon: '🦉',
      category: 'special',
      condition: (progress) => false // This would need time-based session data
    }
  ];

  static calculateMetrics(progress: UserProgress): ProgressMetrics {
    const metrics: ProgressMetrics = {
      totalStudyTime: progress.totalStudyTime,
      sessionsCompleted: progress.sessionsCompleted,
      averageSessionLength: progress.sessionsCompleted > 0
        ? progress.totalStudyTime / progress.sessionsCompleted
        : 0,
      currentStreak: progress.currentStreak,
      longestStreak: this.calculateLongestStreak(progress),
      favoriteSubject: this.findFavoriteSubject(progress),
      masteryLevel: this.calculateOverallMasteryLevel(progress),
      weeklyGoalProgress: this.calculateWeeklyProgress(progress),
      monthlyGoalProgress: this.calculateMonthlyProgress(progress)
    };

    return metrics;
  }

  private static calculateLongestStreak(progress: UserProgress): number {
    // This would typically use historical data
    // For now, we'll return the current streak as a placeholder
    return progress.currentStreak;
  }

  private static findFavoriteSubject(progress: UserProgress): string {
    if (progress.subjects.length === 0) return '';

    const favoriteSubject = progress.subjects.reduce((prev, current) =>
      prev.totalTimeSpent > current.totalTimeSpent ? prev : current
    );

    return favoriteSubject.subjectId;
  }

  private static calculateOverallMasteryLevel(progress: UserProgress): number {
    if (progress.subjects.length === 0) return 0;

    const totalMastery = progress.subjects.reduce(
      (sum, subject) => sum + subject.masteryLevel,
      0
    );

    return Math.round(totalMastery / progress.subjects.length);
  }

  private static calculateWeeklyProgress(progress: UserProgress): number {
    // This would typically compare against weekly goals
    // For now, we'll calculate based on recent activity
    const weeklyGoalMinutes = 300; // 5 hours per week
    const weeklyProgress = Math.min(100, (progress.totalStudyTime % weeklyGoalMinutes) / weeklyGoalMinutes * 100);
    return Math.round(weeklyProgress);
  }

  private static calculateMonthlyProgress(progress: UserProgress): number {
    // This would typically compare against monthly goals
    const monthlyGoalMinutes = 1200; // 20 hours per month
    const monthlyProgress = Math.min(100, (progress.totalStudyTime % monthlyGoalMinutes) / monthlyGoalMinutes * 100);
    return Math.round(monthlyProgress);
  }

  static checkForNewAchievements(progress: UserProgress): AchievementRule[] {
    const existingAchievementIds = new Set(progress.achievements.map(a => a.id));

    return this.achievementRules.filter(rule => {
      // Skip if already earned
      if (existingAchievementIds.has(rule.id)) return false;

      // Check if condition is met
      return rule.condition(progress);
    });
  }

  static generateAchievement(rule: AchievementRule): Achievement {
    return {
      id: rule.id,
      title: rule.title,
      description: rule.description,
      icon: rule.icon,
      unlockedAt: new Date(),
      category: rule.category
    };
  }

  static getAchievementsByCategory(progress: UserProgress): Record<string, Achievement[]> {
    const achievementsByCategory: Record<string, Achievement[]> = {
      time: [],
      sessions: [],
      materials: [],
      subjects: [],
      streaks: [],
      special: []
    };

    progress.achievements.forEach(achievement => {
      if (achievementsByCategory[achievement.category]) {
        achievementsByCategory[achievement.category].push(achievement);
      }
    });

    return achievementsByCategory;
  }

  static getProgressTrends(progress: UserProgress): {
    dailyTrend: number;
    weeklyTrend: number;
    monthlyTrend: number;
  } {
    // This would typically use historical data
    // For now, we'll return placeholder values
    return {
      dailyTrend: 0.15, // 15% increase from yesterday
      weeklyTrend: 0.23, // 23% increase from last week
      monthlyTrend: 0.45  // 45% increase from last month
    };
  }

  static getSubjectInsights(subjectProgress: SubjectProgress[]): {
    strongestSubject: string;
    weakestSubject: string;
    mostImproved: string;
    needsAttention: string[];
  } {
    if (subjectProgress.length === 0) {
      return {
        strongestSubject: '',
        weakestSubject: '',
        mostImproved: '',
        needsAttention: []
      };
    }

    const sortedByMastery = [...subjectProgress].sort((a, b) => b.masteryLevel - a.masteryLevel);
    const sortedByTime = [...subjectProgress].sort((a, b) => b.totalTimeSpent - a.totalTimeSpent);

    return {
      strongestSubject: sortedByMastery[0].subjectId,
      weakestSubject: sortedByMastery[sortedByMastery.length - 1].subjectId,
      mostImproved: sortedByTime[0].subjectId, // Most time spent suggests improvement
      needsAttention: subjectProgress
        .filter(subject => subject.masteryLevel < 50)
        .map(subject => subject.subjectId)
    };
  }

  static generateStudyRecommendations(progress: UserProgress): string[] {
    const recommendations: string[] = [];
    const metrics = this.calculateMetrics(progress);

    // Time-based recommendations
    if (metrics.averageSessionLength < 15) {
      recommendations.push('Try to extend your study sessions to at least 15-20 minutes for better retention.');
    }

    // Subject diversity recommendations
    if (progress.subjects.length < 3) {
      recommendations.push('Consider exploring new subjects to broaden your learning experience.');
    }

    // Streak recommendations
    if (metrics.currentStreak === 0) {
      recommendations.push('Start building a daily study habit - even 15 minutes a day makes a difference!');
    } else if (metrics.currentStreak >= 3 && metrics.currentStreak < 7) {
      recommendations.push(`Great ${metrics.currentStreak}-day streak! Keep it going to reach a full week.`);
    }

    // Mastery-based recommendations
    const lowMasterySubjects = progress.subjects.filter(s => s.masteryLevel < 30);
    if (lowMasterySubjects.length > 0) {
      recommendations.push(`Focus on ${lowMasterySubjects.map(s => s.subjectId).join(' and ')} to improve your overall mastery.`);
    }

    // Goal-based recommendations
    if (metrics.weeklyProgress < 50) {
      recommendations.push('You\'re below 50% of your weekly study goal. Consider adding an extra session today.');
    }

    return recommendations;
  }

  static updateSubjectProgress(
    currentProgress: SubjectProgress,
    sessionData: {
      timeSpent: number;
      topicsCovered: string[];
      materialsGenerated: number;
      masteryImprovement: number;
    }
  ): SubjectProgress {
    const totalTimeSpent = currentProgress.totalTimeSpent + sessionData.timeSpent;
    const newTopicsCovered = [
      ...currentProgress.topicsCovered,
      ...sessionData.topicsCovered
    ].filter((topic, index, arr) => arr.indexOf(topic) === index); // Remove duplicates

    return {
      ...currentProgress,
      totalTimeSpent,
      sessionsCompleted: currentProgress.sessionsCompleted + 1,
      materialsGenerated: currentProgress.materialsGenerated + sessionData.materialsGenerated,
      topicsCovered: newTopicsCovered,
      averageSessionDuration: totalTimeSpent / (currentProgress.sessionsCompleted + 1),
      masteryLevel: Math.min(100, currentProgress.masteryLevel + sessionData.masteryImprovement)
    };
  }

  static exportProgressData(progress: UserProgress): string {
    const exportData = {
      exportDate: new Date().toISOString(),
      userId: progress.userId,
      summary: {
        totalStudyTime: progress.totalStudyTime,
        sessionsCompleted: progress.sessionsCompleted,
        materialsGenerated: progress.materialsGenerated,
        currentStreak: progress.currentStreak,
        subjectsStudied: progress.subjects.length,
        achievementsEarned: progress.achievements.length
      },
      subjects: progress.subjects,
      achievements: progress.achievements,
      lastActivityDate: progress.lastActivityDate
    };

    return JSON.stringify(exportData, null, 2);
  }
}

// Export convenience functions
export const calculateProgressMetrics = (progress: UserProgress) =>
  ProgressTracker.calculateMetrics(progress);

export const checkNewAchievements = (progress: UserProgress) =>
  ProgressTracker.checkForNewAchievements(progress);

export const getStudyRecommendations = (progress: UserProgress) =>
  ProgressTracker.generateStudyRecommendations(progress);

export const exportProgress = (progress: UserProgress) =>
  ProgressTracker.exportProgressData(progress);