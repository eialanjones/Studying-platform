"use client";

import { useCoAgent, useCopilotAction } from "@copilotkit/react-core";
import { CopilotKitCSSProperties, CopilotSidebar } from "@copilotkit/react-ui";
import { useState } from "react";
import { useStudyCopilotActions } from "@/hooks/useStudyCopilotActions";
import { useStudySession } from "@/hooks/useStudySession";
import { useUserProgress, useCurrentSubject, useStudyMaterials, useSubjects } from "@/hooks/useEducationStore";
import { useStorageCleanup } from "@/hooks/useStorageCleanup";
import { useEducationActions } from "@/hooks/useEducationStore";

export default function CopilotKitPage() {
  const [themeColor, setThemeColor] = useState("#6366f1");

  // Clear session data on page entry to start fresh
  useStorageCleanup({ clearAll: false, delay: 100 });

  // Initialize study functionality
  //useStudyCopilotActions();
  const {
    session,
    isSessionActive,
    formattedDuration,
    sessionProgress,
    topicsCovered,
    materialsGenerated,
    messagesCount
  } = useStudySession();

  const userProgress = useUserProgress();
  const currentSubject = useCurrentSubject();
  const studyMaterials = useStudyMaterials();
  const subjects = useSubjects();
  const { clearAllData, clearSessionData } = useEducationActions();

  // 🪁 Frontend Actions: https://docs.copilotkit.ai/guides/frontend-actions
  useCopilotAction({
    name: "setThemeColor",
    description: "Set the theme color of the page.",
    parameters: [{
      name: "themeColor",
      description: "The theme color to set. Make sure to pick nice colors.",
      required: true,
    }],
    handler({ themeColor }) {
      setThemeColor(themeColor);
    },
  });

  // Enhanced sidebar labels with study features
  const getSidebarLabels = () => {
    let initialMessage = "👋 Hi, there! You're chatting with your AI study assistant. I can help you with:\n\n";

    initialMessage += "**Study Features**:\n";
    initialMessage += "- \"Start a math study session on algebra\"\n";
    initialMessage += "- \"Generate flashcards for Spanish vocabulary\"\n";
    initialMessage += "- \"Create a quiz about photosynthesis\"\n";
    initialMessage += "- \"Explain the concept of gravity\"\n\n";

    initialMessage += "**General Features**:\n";
    initialMessage += "- \"Set the theme to blue\"\n";
    initialMessage += "- \"Write a proverb about learning\"\n";
    initialMessage += "- \"Get the weather in your city\"\n\n";

    if (isSessionActive) {
      initialMessage += `**Current Session**: ${currentSubject?.name} - ${formattedDuration} elapsed`;
    }

    initialMessage += "\nAs you interact with me, you'll see your study progress and materials update in real-time!";

    return {
      title: currentSubject ? `Study Assistant - ${currentSubject.name}` : "Study Assistant",
      initial: initialMessage
    };
  };

  return (
    <main style={{ "--copilot-kit-primary-color": themeColor } as CopilotKitCSSProperties}>
      <YourMainContent
        themeColor={themeColor}
        session={session}
        isSessionActive={isSessionActive}
        userProgress={userProgress}
        currentSubject={currentSubject}
        studyMaterials={studyMaterials}
        subjects={subjects}
        formattedDuration={formattedDuration}
        sessionProgress={sessionProgress}
        topicsCovered={topicsCovered}
        materialsGenerated={materialsGenerated}
        messagesCount={messagesCount}
        clearAllData={clearAllData}
        clearSessionData={clearSessionData}
      />
      <CopilotSidebar
        clickOutsideToClose={false}
        defaultOpen={true}
        labels={getSidebarLabels()}
      />
    </main>
  );
}

// State of the agent, make sure this aligns with your agent's state.
type AgentState = {
  proverbs: string[];
}

interface YourMainContentProps {
  themeColor: string;
  session?: any;
  isSessionActive: boolean;
  userProgress: any;
  currentSubject?: any;
  studyMaterials: any[];
  subjects: any[];
  formattedDuration: string;
  sessionProgress: number;
  topicsCovered: string[];
  materialsGenerated: number;
  messagesCount: number;
  clearAllData: () => void;
  clearSessionData: () => void;
}

function YourMainContent({
  themeColor,
  session,
  isSessionActive,
  userProgress,
  currentSubject,
  studyMaterials,
  subjects,
  formattedDuration,
  sessionProgress,
  topicsCovered,
  materialsGenerated,
  messagesCount,
  clearAllData,
  clearSessionData
}: YourMainContentProps) {
  // 🪁 Shared State: https://docs.copilotkit.ai/coagents/shared-state
  const {state, setState} = useCoAgent<AgentState>({
    name: "starterAgent",
    initialState: {
      proverbs: [
        "CopilotKit may be new, but its the best thing since sliced bread.",
      ],
    },
  })

  // 🪁 Frontend Actions: https://docs.copilotkit.ai/coagents/frontend-actions
  useCopilotAction({
    name: "addProverb",
    description: "Add a proverb to the list.",
    parameters: [{
      name: "proverb",
      description: "The proverb to add. Make it witty, short and concise.",
      required: true,
    }],
    handler: ({ proverb }) => {
      setState({
        ...state,
        proverbs: [...state.proverbs, proverb],
      });
    },
  });

  //🪁 Generative UI: https://docs.copilotkit.ai/coagents/generative-ui
  useCopilotAction({
    name: "getWeather",
    description: "Get the weather for a given location.",
    available: "disabled",
    parameters: [
      { name: "location", type: "string", required: true },
    ],
    render: ({ args }) => {
      return <WeatherCard location={args.location} themeColor={themeColor} />
    },
  });

  return (
    <div
      style={{ backgroundColor: themeColor }}
      className="h-screen w-screen flex justify-center items-center flex-col transition-colors duration-300"
    >
      <div className="bg-white/20 backdrop-blur-md p-8 rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-white mb-2">AI Study Platform</h1>
          <p className="text-gray-200 text-center italic mb-4">Your intelligent learning companion</p>

          {/* Cleanup Controls */}
          <div className="flex justify-center gap-3">
            <button
              onClick={clearSessionData}
              className="bg-white/20 hover:bg-white/30 text-white text-sm px-4 py-2 rounded-lg transition-all flex items-center gap-2"
              title="Clear current session data and start fresh"
            >
              <span>🔄</span>
              Clear Session
            </button>
            <button
              onClick={clearAllData}
              className="bg-red-500/20 hover:bg-red-500/30 text-white text-sm px-4 py-2 rounded-lg transition-all flex items-center gap-2"
              title="Reset everything including progress (use with care)"
            >
              <span>🗑️</span>
              Reset All
            </button>
          </div>
        </div>

        {/* Study Status Section */}
        {(isSessionActive || currentSubject) && (
          <div className="bg-white/15 p-6 rounded-xl mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {currentSubject?.icon && <span className="text-2xl">{currentSubject.icon}</span>}
                <div>
                  <h2 className="text-xl font-semibold text-white">
                    {isSessionActive ? `Active Study Session` : 'Ready to Study'}
                  </h2>
                  <p className="text-white/80">
                    {currentSubject?.name || 'Select a subject to begin'}
                  </p>
                </div>
              </div>
              {isSessionActive && (
                <div className="text-white text-sm">
                  <div className="text-lg font-semibold">{formattedDuration}</div>
                  <div className="text-white/70">elapsed</div>
                </div>
              )}
            </div>

            {isSessionActive && (
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="text-lg font-semibold text-white">{topicsCovered.length}</div>
                  <div className="text-white/70 text-sm">Topics Covered</div>
                </div>
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="text-lg font-semibold text-white">{materialsGenerated}</div>
                  <div className="text-white/70 text-sm">Materials</div>
                </div>
                <div className="bg-white/10 rounded-lg p-3">
                  <div className="text-lg font-semibold text-white">{sessionProgress}%</div>
                  <div className="text-white/70 text-sm">Progress</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Content Tabs */}
        <div className="flex gap-2 mb-6">
          <button className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg transition-all">
            Overview
          </button>
          <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all">
            Materials ({studyMaterials.length})
          </button>
          <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all">
            Progress
          </button>
          <button className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg transition-all">
            Subjects
          </button>
        </div>

        {/* Content Area */}
        <div className="space-y-6">
          {/* Study Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/15 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-white">{userProgress.totalStudyTime || 0}</div>
              <div className="text-white/80 text-sm">Total Minutes</div>
            </div>
            <div className="bg-white/15 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-white">{userProgress.sessionsCompleted || 0}</div>
              <div className="text-white/80 text-sm">Sessions</div>
            </div>
            <div className="bg-white/15 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-white">{studyMaterials.length}</div>
              <div className="text-white/80 text-sm">Materials</div>
            </div>
            <div className="bg-white/15 p-4 rounded-lg text-center">
              <div className="text-2xl font-bold text-white">{userProgress.currentStreak || 0}</div>
              <div className="text-white/80 text-sm">Day Streak</div>
            </div>
          </div>

          {/* Available Subjects */}
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">Available Subjects</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  className="bg-white/15 hover:bg-white/20 p-4 rounded-lg text-center transition-all cursor-pointer"
                  style={{
                    border: currentSubject?.id === subject.id ? '2px solid white' : 'none'
                  }}
                >
                  <div className="text-2xl mb-2">{subject.icon}</div>
                  <div className="text-white font-medium">{subject.name}</div>
                  <div className="text-white/70 text-sm">{subject.difficulty}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Materials */}
          {studyMaterials.length > 0 && (
            <div>
              <h3 className="text-xl font-semibold text-white mb-3">Recent Materials</h3>
              <div className="space-y-2">
                {studyMaterials.slice(-3).reverse().map((material) => (
                  <div
                    key={material.id}
                    className="bg-white/15 p-3 rounded-lg flex items-center justify-between"
                  >
                    <div>
                      <div className="text-white font-medium">{material.title}</div>
                      <div className="text-white/70 text-sm">{material.type} • {material.estimatedStudyTime} min</div>
                    </div>
                    <div className="text-white/50 text-sm">
                      {new Date(material.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Original Proverbs Section (Preserved) */}
          <div>
            <h3 className="text-xl font-semibold text-white mb-3">AI Wisdom</h3>
            <div className="flex flex-col gap-3">
              {state.proverbs?.map((proverb, index) => (
                <div
                  key={index}
                  className="bg-white/15 p-4 rounded-xl text-white relative group hover:bg-white/20 transition-all"
                >
                  <p className="pr-8">{proverb}</p>
                  <button
                    onClick={() => setState({
                      ...state,
                      proverbs: state.proverbs?.filter((_, i) => i !== index),
                    })}
                    className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 transition-opacity
                      bg-red-500 hover:bg-red-600 text-white rounded-full h-6 w-6 flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
            {state.proverbs?.length === 0 && (
              <p className="text-center text-white/80 italic my-8">
                No proverbs yet. Ask the assistant to add some!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Simple sun icon for the weather card
function SunIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-14 h-14 text-yellow-200">
      <circle cx="12" cy="12" r="5" />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" strokeWidth="2" stroke="currentColor" />
    </svg>
  );
}

// Weather card component where the location and themeColor are based on what the agent
// sets via tool calls.
function WeatherCard({ location, themeColor }: { location?: string, themeColor: string }) {
  return (
    <div
    style={{ backgroundColor: themeColor }}
    className="rounded-xl shadow-xl mt-6 mb-4 max-w-md w-full"
  >
    <div className="bg-white/20 p-4 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-white capitalize">{location}</h3>
          <p className="text-white">Current Weather</p>
        </div>
        <SunIcon />
      </div>
      
      <div className="mt-4 flex items-end justify-between">
        <div className="text-3xl font-bold text-white">70°</div>
        <div className="text-sm text-white">Clear skies</div>
      </div>
      
      <div className="mt-4 pt-4 border-t border-white">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-white text-xs">Humidity</p>
            <p className="text-white font-medium">45%</p>
          </div>
          <div>
            <p className="text-white text-xs">Wind</p>
            <p className="text-white font-medium">5 mph</p>
          </div>
          <div>
            <p className="text-white text-xs">Feels Like</p>
            <p className="text-white font-medium">72°</p>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
}
