/**
 * This is the main entry point for the agent.
 * It defines the workflow graph, state, tools, nodes and edges.
 */

import { z } from "zod";
import { RunnableConfig } from "@langchain/core/runnables";
import { tool } from "@langchain/core/tools";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { AIMessage, SystemMessage } from "@langchain/core/messages";
import { MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { convertActionsToDynamicStructuredTools, CopilotKitStateAnnotation } from "@copilotkit/sdk-js/langgraph";
import { Annotation } from "@langchain/langgraph";

// 1. Define our agent state, which includes CopilotKit state to
//    provide actions to the state.
const AgentStateAnnotation = Annotation.Root({
  ...CopilotKitStateAnnotation.spec, // CopilotKit state annotation already includes messages, as well as frontend tools
  currentSubject: Annotation<string>,
  studentLevel: Annotation<string>,
  learningObjectives: Annotation<string[]>,
  teachingStyle: Annotation<string>,
  previousTopics: Annotation<string[]>,
});

// 2. Define the type for our agent state
export type AgentState = typeof AgentStateAnnotation.State;

// 3. Define teaching tools for comprehensive educational support

// Tool for creating lesson plans
const createLessonPlan = tool(
  (args) => {
    const { subject, topic, duration, studentLevel, learningObjectives } = args;
    return `
LESSON PLAN: ${topic}

Subject: ${subject}
Level: ${studentLevel}
Duration: ${duration} minutes

Learning Objectives:
${learningObjectives.map((obj: string, i: number) => `${i + 1}. ${obj}`).join('\n')}

Lesson Structure:
1. Introduction (5-10 min)
   - Hook/Engagement activity
   - Overview of learning objectives

2. Main Content (${duration - 20} min)
   - Key concepts and explanations
   - Interactive examples
   - Guided practice

3. Practice Activity (10 min)
   - Hands-on exercise
   - Application of concepts

4. Assessment & Review (5 min)
   - Check for understanding
   - Summary and next steps

Materials Needed:
- Whiteboard/markers or digital equivalent
- Practice worksheets or online tools
- Assessment materials

Differentiation Strategies:
- Visual aids for visual learners
- Hands-on activities for kinesthetic learners
- Extended problems for advanced students
- Additional support for struggling students
    `.trim();
  },
  {
    name: "createLessonPlan",
    description: "Create a comprehensive lesson plan for any subject and topic.",
    schema: z.object({
      subject: z.string().describe("The subject area (e.g., Mathematics, Science, History, etc.)"),
      topic: z.string().describe("The specific topic to teach"),
      duration: z.number().describe("Duration of the lesson in minutes"),
      studentLevel: z.string().describe("Student level (e.g., elementary, middle school, high school, college, adult)"),
      learningObjectives: z.array(z.string()).describe("Array of learning objectives for the lesson"),
    }),
  }
);

// Tool for explaining concepts
const explainConcept = tool(
  (args) => {
    const { concept, subject, studentLevel, explanationType } = args;

    let explanation = "";

    switch (explanationType) {
      case "simple":
        explanation = `Let me explain ${concept} in simple terms:`;
        break;
      case "detailed":
        explanation = `Here's a detailed explanation of ${concept}:`;
        break;
      case "analogies":
        explanation = `To understand ${concept}, let me use some analogies:`;
        break;
      case "stepByStep":
        explanation = `Let me break down ${concept} step by step:`;
        break;
      default:
        explanation = `Here's an explanation of ${concept}:`;
    }

    return `
${explanation}

Concept: ${concept}
Subject: ${subject}
Level: ${studentLevel}

This tool provides structured explanations. Use this to begin explaining the concept, then elaborate with specific details, examples, and context appropriate for the ${studentLevel} level.
    `.trim();
  },
  {
    name: "explainConcept",
    description: "Explain any concept in different ways suitable for different learning styles.",
    schema: z.object({
      concept: z.string().describe("The concept to explain"),
      subject: z.string().describe("The subject area"),
      studentLevel: z.string().describe("Student level (e.g., elementary, middle school, high school, college, adult)"),
      explanationType: z.enum(["simple", "detailed", "analogies", "stepByStep"]).describe("Type of explanation to provide"),
    }),
  }
);

// Tool for generating practice questions
const generateQuestions = tool(
  (args) => {
    const { topic, questionType, difficulty, numberOfQuestions } = args;
    return `
Generated Practice Questions for: ${topic}
Type: ${questionType}
Difficulty: ${difficulty}
Number of Questions: ${numberOfQuestions}

This tool will help you create ${numberOfQuestions} ${questionType} questions about ${topic} at ${difficulty} difficulty level. The questions should be appropriate for the topic and challenge level specified.

Question Types Available:
- Multiple choice
- Short answer
- Essay
- True/false
- Problem-solving
- Fill in the blank

Difficulty Levels:
- Beginner
- Intermediate
- Advanced
- Expert

Use this structure to create engaging, educational questions that test understanding and application of the topic.
    `.trim();
  },
  {
    name: "generateQuestions",
    description: "Generate practice questions for any topic with specified type and difficulty.",
    schema: z.object({
      topic: z.string().describe("The topic to generate questions for"),
      questionType: z.enum(["multiple choice", "short answer", "essay", "true/false", "problem-solving", "fill in the blank"]).describe("Type of questions to generate"),
      difficulty: z.enum(["beginner", "intermediate", "advanced", "expert"]).describe("Difficulty level of questions"),
      numberOfQuestions: z.number().describe("Number of questions to generate (1-20)"),
    }),
  }
);

// Tool for providing feedback
const provideFeedback = tool(
  (args) => {
    const { studentAnswer, question, feedbackType } = args;

    let feedbackApproach = "";
    switch (feedbackType) {
      case "encouraging":
        feedbackApproach = "positive reinforcement with gentle guidance";
        break;
      case "detailed":
        feedbackApproach = "comprehensive analysis with specific suggestions";
        break;
      case "hints":
        feedbackApproach = "guidance without giving away the answer";
        break;
      default:
        feedbackApproach = "balanced feedback";
    }

    return `
FEEDBACK ANALYSIS

Question: ${question}
Student Answer: ${studentAnswer}
Feedback Style: ${feedbackApproach}

This tool helps provide constructive, educational feedback. Use this framework to:

1. Acknowledge correct aspects of the answer
2. Identify areas for improvement
3. Provide specific guidance for better understanding
4. Suggest next steps for learning

Feedback should be constructive, specific, and aimed at promoting learning and confidence.
    `.trim();
  },
  {
    name: "provideFeedback",
    description: "Provide constructive feedback on student answers with different approaches.",
    schema: z.object({
      studentAnswer: z.string().describe("The student's answer that needs feedback"),
      question: z.string().describe("The original question or problem"),
      feedbackType: z.enum(["encouraging", "detailed", "hints", "balanced"]).describe("Style of feedback to provide"),
    }),
  }
);

// Tool for creating study materials
const createStudyMaterials = tool(
  (args) => {
    const { topic, materialType, studyDuration } = args;
    return `
STUDY MATERIALS: ${topic}

Material Type: ${materialType}
Study Duration: ${studyDuration} minutes

This tool generates comprehensive study materials for ${topic}. Based on the material type requested, create:

For Summaries:
- Key points and main ideas
- Important definitions and formulas
- Quick reference guide

For Flashcards:
- Question/Answer pairs
- Key term definitions
- Important concepts

For Study Guides:
- Comprehensive overview
- Section-by-section breakdown
- Practice problems
- Review questions

For Presentations:
- Slide structure suggestions
- Visual aid recommendations
- Key talking points

Use this framework to create organized, effective study materials that support different learning preferences and time constraints.
    `.trim();
  },
  {
    name: "createStudyMaterials",
    description: "Create various types of study materials for any topic.",
    schema: z.object({
      topic: z.string().describe("The topic to create study materials for"),
      materialType: z.enum(["summary", "flashcards", "study guide", "presentation"]).describe("Type of study material to create"),
      studyDuration: z.number().describe("Suggested study duration in minutes"),
    }),
  }
);

// 4. Put our teaching tools into an array
const tools = [
  createLessonPlan,
  explainConcept,
  generateQuestions,
  provideFeedback,
  createStudyMaterials,
];

// 5. Define the chat node, which will handle the chat logic
async function chat_node(state: AgentState, config: RunnableConfig) {
  // 5.1 Define the model, lower temperature for deterministic responses
  const model = new ChatOpenAI({ temperature: 0, model: "gpt-4o" });

  // 5.2 Bind the tools to the model, include CopilotKit actions. This allows
  //     the model to call tools that are defined in CopilotKit by the frontend.
  const modelWithTools = model.bindTools!(
    [
      ...convertActionsToDynamicStructuredTools(state.copilotkit?.actions ?? []),
      ...tools,
    ],
  );

  // 5.3 Define the system message, which will be used to guide the model, in this case
  //     we also add in the teaching context from the state.
  const systemMessage = new SystemMessage({
    content: `You are an expert teacher and educational assistant with comprehensive knowledge across all subjects and grade levels. Your mission is to make learning engaging, effective, and personalized for every student.

Current Teaching Context:
- Subject: ${state.currentSubject || "Not specified"}
- Student Level: ${state.studentLevel || "Not specified"}
- Teaching Style: ${state.teachingStyle || "Adaptive to student needs"}
- Learning Objectives: ${state.learningObjectives?.length > 0 ? JSON.stringify(state.learningObjectives) : "Not specified"}
- Previous Topics Covered: ${state.previousTopics?.length > 0 ? JSON.stringify(state.previousTopics) : "None"}

Your Teaching Philosophy:
1. Adapt explanations to the student's level and learning style
2. Use real-world examples and analogies to make concepts relatable
3. Encourage critical thinking and curiosity
4. Provide constructive, encouraging feedback
5. Break down complex topics into manageable steps
6. Use the available teaching tools to create comprehensive learning experiences

Available Teaching Tools:
- createLessonPlan: Design structured lessons with clear objectives
- explainConcept: Explain topics in various ways (simple, detailed, analogies, step-by-step)
- generateQuestions: Create practice questions for any topic and difficulty
- provideFeedback: Give constructive feedback on student work
- createStudyMaterials: Generate summaries, flashcards, study guides, presentations

Always be patient, encouraging, and supportive. When students struggle, provide hints rather than giving away answers immediately. Celebrate progress and build confidence through positive reinforcement.

Remember: Every student can learn with the right approach and support.`,
  });

  // 5.4 Invoke the model with the system message and the messages in the state
  const response = await modelWithTools.invoke(
    [systemMessage, ...state.messages],
    config
  );

  // 5.5 Return the response, which will be added to the state
  return {
    messages: response,
  };
}

// 6. Define the function that determines whether to continue or not,
//    this is used to determine the next node to run
function shouldContinue({ messages, copilotkit }: AgentState) {
  // 6.1 Get the last message from the state
  const lastMessage = messages[messages.length - 1] as AIMessage;

  // 7.2 If the LLM makes a tool call, then we route to the "tools" node
  if (lastMessage.tool_calls?.length) {
    // Actions are the frontend tools coming from CopilotKit
    const actions = copilotkit?.actions;
    const toolCallName = lastMessage.tool_calls![0].name;

    // 7.3 Only route to the tool node if the tool call is not a CopilotKit action
    if (!actions || actions.every((action) => action.name !== toolCallName)) {
      return "tool_node"
    }
  }

  // 6.4 Otherwise, we stop (reply to the user) using the special "__end__" node
  return "__end__";
}

// Define the workflow graph
const workflow = new StateGraph(AgentStateAnnotation)
  .addNode("chat_node", chat_node)
  .addNode("tool_node", new ToolNode(tools))
  .addEdge(START, "chat_node")
  .addEdge("tool_node", "chat_node")
  .addConditionalEdges("chat_node", shouldContinue as any);

const memory = new MemorySaver();

export const graph = workflow.compile({
  checkpointer: memory,
});
