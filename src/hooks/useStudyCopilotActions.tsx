import React from 'react';
import { useCopilotAction } from '@copilotkit/react-core';
import { useEducationStore, useEducationActions, useCurrentSession, useCurrentSubject, useAgentState } from './useEducationStore';
import { DifficultyLevel, MaterialType, Subject } from '@/types';

export const useStudyCopilotActions = () => {
  const {
    updateAgentState,
    addMaterial,
    addMessage,
    startNewSession,
    endCurrentSession,
    setCurrentSession,
    updateSubjectProgress,
    addAchievement
  } = useEducationActions();

  const currentSession = useCurrentSession();
  const currentSubject = useCurrentSubject();
  const agentState = useAgentState();

  // Start a new study session
  useCopilotAction({
    name: "startStudySession",
    description: "Start a new study session for a specific subject and topics.",
    parameters: [{
      name: "subject",
      description: "The subject to study (e.g., 'math', 'science', 'history', 'literature')",
      type: "string",
      required: true,
    }, {
      name: "topics",
      description: "Array of topics to cover in this session",
      type: "string[]",
      required: true,
    }, {
      name: "objectives",
      description: "Learning objectives for this session",
      type: "string[]",
      required: false,
    }, {
      name: "difficulty",
      description: "Difficulty level for this session",
      type: "string",
      required: false,
    }],
    handler: async ({ subject, topics, objectives = [], difficulty }: {
      subject: string;
      topics: string[];
      objectives?: string[];
      difficulty?: string;
    }) => {
      // Update agent state
      updateAgentState({
        currentSubject: subject,
        studentLevel: (difficulty || 'middle-school') as DifficultyLevel,
        learningObjectives: objectives,
        previousTopics: topics
      });

      // Start new session
      const session = startNewSession(subject, topics);
      setCurrentSession(session);

      // Add system message
      addMessage({
        id: `msg_${Date.now()}`,
        role: 'system',
        content: `Started new study session for ${subject} covering topics: ${topics.join(', ')}`,
        timestamp: new Date(),
        metadata: { subject, toolUsed: 'startStudySession' }
      });
    },
  });

  // End current study session
  useCopilotAction({
    name: "endStudySession",
    description: "End the current study session and summarize progress.",
    parameters: [{
      name: "summary",
      description: "Summary of what was accomplished in the session",
      type: "string",
      required: false,
    }, {
      name: "nextSteps",
      description: "Suggested next steps for future study sessions",
      type: "string[]",
      required: false,
    }],
    handler: async ({ summary, nextSteps = [] }: {
      summary?: string;
      nextSteps?: string[];
    }) => {
      if (currentSession) {
        // Update session progress
        setCurrentSession({
          ...currentSession,
          endTime: new Date(),
          progress: 100 // Mark as complete
        });

        // Update subject progress
        updateSubjectProgress(currentSession.subjectId, {
          topicsCovered: currentSession.topics,
          masteryLevel: Math.min(100, (currentSession.topics.length * 10)) // Simple calculation
        });

        // Add summary message
        addMessage({
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: `Session completed! ${summary || ''}${nextSteps && nextSteps.length > 0 ? '\n\nNext steps: ' + nextSteps.join('\n• ') : ''}`,
          timestamp: new Date(),
          metadata: {
            subject: currentSubject?.name,
            toolUsed: 'endStudySession',
            summary
          }
        });

        // End the session
        endCurrentSession();

        // Check for achievements
        const progress = useEducationStore.getState().userProgress;
        if (progress.sessionsCompleted === 1) {
          addAchievement({
            id: 'first_session',
            title: 'First Study Session',
            description: 'Completed your first study session',
            icon: '🎯',
            unlockedAt: new Date(),
            category: 'sessions'
          });
        }
      }
    },
  });

  // Generate study materials
  useCopilotAction({
    name: "generateStudyMaterial",
    description: "Generate different types of study materials for a given topic.",
    parameters: [{
      name: "type",
      description: "Type of material to generate (lesson-plan, summary, flashcards, study-guide, presentation, worksheet, quiz, explanation)",
      type: "string",
      required: true,
    }, {
      name: "topic",
      description: "The topic the material should cover",
      type: "string",
      required: true,
    }, {
      name: "content",
      description: "The actual content of the study material",
      type: "string",
      required: true,
    }, {
      name: "difficulty",
      description: "Difficulty level of the material",
      type: "string",
      required: false,
    }, {
      name: "estimatedTime",
      description: "Estimated study time in minutes",
      type: "number",
      required: false,
    }],
    handler: async ({ type, topic, content, difficulty, estimatedTime }: {
      type: string;
      topic: string;
      content: string;
      difficulty?: string;
      estimatedTime?: number;
    }) => {
      const material = {
        id: `material_${Date.now()}`,
        type: type as MaterialType,
        title: `${type.charAt(0).toUpperCase() + type.slice(1)}: ${topic}`,
        content,
        subject: currentSubject?.name || agentState.currentSubject || 'General',
        topic,
        difficulty: (difficulty || agentState.studentLevel) as DifficultyLevel,
        estimatedStudyTime: estimatedTime || 15,
        createdAt: new Date(),
        sessionId: currentSession?.id,
        tags: [topic, type, currentSubject?.name || ''],
        metadata: {
          generatedIn: 'chat',
          sessionId: currentSession?.id
        }
      };

      addMaterial(material);

      // Add confirmation message
      addMessage({
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: `Generated ${type} for "${topic}". You can find it in your materials library.`,
        timestamp: new Date(),
        metadata: {
          subject: currentSubject?.name,
          topic,
          toolUsed: 'generateStudyMaterial',
          materialId: material.id
        }
      });
    },
  });

  // Explain a concept
  useCopilotAction({
    name: "explainConcept",
    description: "Provide a detailed explanation of a concept, adapted to the student's level.",
    available: "disabled", // This will be a generative UI action
    parameters: [{
      name: "concept",
      description: "The concept to explain",
      type: "string",
      required: true,
    }, {
      name: "explanation",
      description: "The explanation of the concept",
      type: "string",
      required: true,
    }, {
      name: "examples",
      description: "Examples to help understand the concept",
      type: "string[]",
      required: false,
    }],
    render: (props: any) => {
      const { args } = props;
      return <ConceptExplanationCard {...args} subject={currentSubject} />;
    },
  });

  // Create quiz
  useCopilotAction({
    name: "createQuiz",
    description: "Create a quiz with multiple choice questions on specified topics.",
    available: "disabled", // This will be a generative UI action
    parameters: [{
      name: "questions",
      description: "Array of quiz questions with options and correct answers",
      type: "object[]",
      required: true,
    }, {
      name: "title",
      description: "Title of the quiz",
      type: "string",
      required: true,
    }, {
      name: "topic",
      description: "Topic the quiz covers",
      type: "string",
      required: true,
    }],
    render: (props: any) => {
      const { args } = props;
      return <QuizComponent {...args} subject={currentSubject} />;
    },
  });

  // Track progress and suggest next steps
  useCopilotAction({
    name: "suggestNextSteps",
    description: "Analyze current progress and suggest next learning steps.",
    parameters: [{
      name: "suggestions",
      description: "Array of suggested next steps",
      type: "string[]",
      required: true,
    }, {
      name: "reasoning",
      description: "Explanation of why these steps are recommended",
      type: "string",
      required: true,
    }],
    handler: async ({ suggestions, reasoning }: {
      suggestions: string[];
      reasoning: string;
    }) => {
      addMessage({
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: `Based on your progress, here are my recommendations:\n\n${reasoning}\n\nNext steps:\n${suggestions.map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}`,
        timestamp: new Date(),
        metadata: {
          subject: currentSubject?.name,
          toolUsed: 'suggestNextSteps'
        }
      });
    },
  });

  // Update teaching style dynamically
  useCopilotAction({
    name: "adaptTeachingStyle",
    description: "Adapt teaching style based on student responses and progress.",
    parameters: [{
      name: "newStyle",
      description: "The new teaching style to use",
      type: "string",
      required: true,
    }, {
      name: "reason",
      description: "Why the style is being changed",
      type: "string",
      required: true,
    }],
    handler: async ({ newStyle, reason }: {
      newStyle: string;
      reason: string;
    }) => {
      updateAgentState({ teachingStyle: newStyle });

      addMessage({
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: `I'm adjusting my teaching approach to ${newStyle}. ${reason}`,
        timestamp: new Date(),
        metadata: {
          subject: currentSubject?.name,
          toolUsed: 'adaptTeachingStyle',
          newStyle
        }
      });
    },
  });
};

// Component interfaces
interface ConceptExplanationCardProps {
  concept: string;
  explanation: string;
  examples?: string[];
  subject?: Subject;
}

interface QuizComponentProps {
  questions: Array<{
    question: string;
    options: string[];
    correctAnswer: number;
    explanation?: string;
  }>;
  title: string;
  topic: string;
  subject?: Subject;
}

function ConceptExplanationCard({ concept, explanation, examples = [], subject }: ConceptExplanationCardProps) {
  return (
    <div
      className="rounded-xl shadow-xl mt-6 mb-4 max-w-2xl w-full"
      style={{ backgroundColor: subject?.color || '#6366f1' }}
    >
      <div className="bg-white/20 backdrop-blur-md p-6 w-full">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-white/30 rounded-full p-3">
            <span className="text-2xl">💡</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">{concept}</h3>
            <p className="text-white/80 text-sm">Concept Explanation</p>
          </div>
        </div>

        <div className="bg-white/10 rounded-lg p-4 mb-4">
          <p className="text-white leading-relaxed">{explanation}</p>
        </div>

        {examples.length > 0 && (
          <div>
            <h4 className="text-white font-semibold mb-2">Examples:</h4>
            <div className="space-y-2">
              {examples.map((example, index) => (
                <div key={index} className="bg-white/10 rounded-lg p-3">
                  <p className="text-white/90 text-sm">• {example}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


function QuizComponent({ questions, title, topic, subject }: QuizComponentProps) {
  const [selectedAnswers, setSelectedAnswers] = React.useState<Record<number, number>>({});
  const [showResults, setShowResults] = React.useState(false);

  const handleSelectAnswer = (questionIndex: number, optionIndex: number) => {
    setSelectedAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const calculateScore = () => {
    return questions.reduce((score, question, index) => {
      return score + (selectedAnswers[index] === question.correctAnswer ? 1 : 0);
    }, 0);
  };

  const handleSubmit = () => {
    setShowResults(true);
  };

  const resetQuiz = () => {
    setSelectedAnswers({});
    setShowResults(false);
  };

  return (
    <div
      className="rounded-xl shadow-xl mt-6 mb-4 max-w-3xl w-full"
      style={{ backgroundColor: subject?.color || '#6366f1' }}
    >
      <div className="bg-white/20 backdrop-blur-md p-6 w-full">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-white/30 rounded-full p-3">
            <span className="text-2xl">📝</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">{title}</h3>
            <p className="text-white/80 text-sm">Quiz: {topic}</p>
          </div>
        </div>

        <div className="space-y-4">
          {questions.map((question, qIndex) => (
            <div key={qIndex} className="bg-white/10 rounded-lg p-4">
              <p className="text-white font-medium mb-3">{qIndex + 1}. {question.question}</p>
              <div className="space-y-2">
                {question.options.map((option, oIndex) => (
                  <button
                    key={oIndex}
                    onClick={() => !showResults && handleSelectAnswer(qIndex, oIndex)}
                    disabled={showResults}
                    className={`w-full text-left p-3 rounded-lg transition-all ${
                      showResults
                        ? oIndex === question.correctAnswer
                          ? 'bg-green-500 text-white'
                          : selectedAnswers[qIndex] === oIndex
                          ? 'bg-red-500 text-white'
                          : 'bg-white/10 text-white/70'
                        : selectedAnswers[qIndex] === oIndex
                        ? 'bg-white/30 text-white'
                        : 'bg-white/10 text-white/90 hover:bg-white/20'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
              {showResults && question.explanation && (
                <div className="mt-3 p-3 bg-white/10 rounded-lg">
                  <p className="text-white/90 text-sm">{question.explanation}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between">
          {!showResults ? (
            <button
              onClick={handleSubmit}
              disabled={Object.keys(selectedAnswers).length !== questions.length}
              className="bg-white/30 hover:bg-white/40 disabled:bg-white/10 disabled:text-white/50 text-white font-medium px-6 py-2 rounded-lg transition-all"
            >
              Submit Quiz ({Object.keys(selectedAnswers).length}/{questions.length} answered)
            </button>
          ) : (
            <div className="flex items-center gap-4">
              <div className="text-white">
                <span className="font-bold">Score: {calculateScore()}/{questions.length}</span>
              </div>
              <button
                onClick={resetQuiz}
                className="bg-white/30 hover:bg-white/40 text-white font-medium px-6 py-2 rounded-lg transition-all"
              >
                Retake Quiz
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}