import { useCopilotAction } from '@copilotkit/react-core';
import { useEducationActions, useAgentState, useCurrentSubject } from './useEducationStore';
import { z } from 'zod';

export const useEducationCopilotActions = () => {
  const { updateAgentState, addMaterial, addMessage, setTyping } = useEducationActions();
  const agentState = useAgentState();
  const currentSubject = useCurrentSubject();

  // Frontend action to update learning objectives
  useCopilotAction({
    name: "updateLearningObjectives",
    description: "Update the learning objectives for the current session.",
    parameters: [{
      name: "objectives",
      description: "Array of learning objectives",
      type: "array",
      required: true,
    }],
    handler: async ({ objectives }) => {
      updateAgentState({ learningObjectives: objectives });
    },
  });

  // Frontend action to set current subject and level
  useCopilotAction({
    name: "setLearningContext",
    description: "Set the learning context including subject and difficulty level.",
    parameters: [{
      name: "subject",
      description: "The subject being studied",
      type: "string",
      required: true,
    }, {
      name: "level",
      description: "The difficulty level",
      type: "string",
      required: true,
    }, {
      name: "topics",
      description: "Array of topics to cover",
      type: "array",
      required: false,
    }],
    handler: async ({ subject, level, topics = [] }) => {
      updateAgentState({
        currentSubject: subject,
        studentLevel: level,
        previousTopics: topics
      });
    },
  });

  // Frontend action to create and save study materials
  useCopilotAction({
    name: "saveStudyMaterial",
    description: "Save generated study materials to the material library.",
    parameters: [{
      name: "material",
      description: "The study material to save",
      type: "object",
      required: true,
    }],
    handler: async ({ material }) => {
      const studyMaterial = {
        id: `material_${Date.now()}`,
        ...material,
        createdAt: new Date(),
        sessionId: agentState.currentSubject ? `session_${Date.now()}` : undefined,
      };
      addMaterial(studyMaterial);
    },
  });

  // Frontend action to track topics covered
  useCopilotAction({
    name: "markTopicCovered",
    description: "Mark a topic as covered in the learning session.",
    parameters: [{
      name: "topic",
      description: "The topic that was covered",
      type: "string",
      required: true,
    }],
    handler: async ({ topic }) => {
      const previousTopics = agentState.previousTopics || [];
      if (!previousTopics.includes(topic)) {
        updateAgentState({
          previousTopics: [...previousTopics, topic]
        });
      }
    },
  });

  // Frontend action to add a message to the chat history
  useCopilotAction({
    name: "addChatMessage",
    description: "Add a message to the chat history.",
    parameters: [{
      name: "message",
      description: "The message content",
      type: "string",
      required: true,
    }, {
      name: "role",
      description: "The role of the message sender",
      type: "string",
      required: true,
    }, {
      name: "metadata",
      description: "Additional metadata for the message",
      type: "object",
      required: false,
    }],
    handler: async ({ message, role, metadata }) => {
      const chatMessage = {
        id: `msg_${Date.now()}`,
        role: role as 'user' | 'assistant' | 'system',
        content: message,
        timestamp: new Date(),
        metadata: {
          subject: currentSubject?.name,
          ...metadata
        }
      };
      addMessage(chatMessage);
    },
  });

  // Frontend action to update teaching style
  useCopilotAction({
    name: "setTeachingStyle",
    description: "Update the teaching style for the session.",
    parameters: [{
      name: "style",
      description: "The teaching style to use",
      type: "string",
      required: true,
    }],
    handler: async ({ style }) => {
      updateAgentState({ teachingStyle: style });
    },
  });

  // Frontend action to show typing indicator
  useCopilotAction({
    name: "setTypingIndicator",
    description: "Show or hide the typing indicator.",
    parameters: [{
      name: "typing",
      description: "Whether the assistant is typing",
      type: "boolean",
      required: true,
    }],
    handler: async ({ typing }) => {
      setTyping(typing);
    },
  });
};