import { StudyMaterial, MaterialType, DifficultyLevel } from '@/types';

export interface MaterialGenerationRequest {
  type: MaterialType;
  topic: string;
  subject: string;
  difficulty: DifficultyLevel;
  context?: {
    previousTopics?: string[];
    learningObjectives?: string[];
    studentLevel?: DifficultyLevel;
    teachingStyle?: string;
  };
  customInstructions?: string;
  estimatedTime?: number;
}

export interface MaterialTemplate {
  type: MaterialType;
  template: string;
  requiredFields: string[];
  optionalFields: string[];
  examplePrompts: string[];
}

export class StudyMaterialGenerator {
  private static templates: Record<MaterialType, MaterialTemplate> = {
    'lesson-plan': {
      type: 'lesson-plan',
      template: `# Lesson Plan: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}
## Estimated Time: {{estimatedTime}} minutes

### Learning Objectives:
{{learningObjectives}}

### Materials Needed:
{{materials}}

### Lesson Outline:
{{lessonOutline}}

### Activities:
{{activities}}

### Assessment:
{{assessment}}

### Homework/Extension:
{{homework}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'learningObjectives'],
      optionalFields: ['materials', 'activities', 'assessment', 'homework'],
      examplePrompts: [
        'Create a lesson plan for basic algebra equations',
        'Design a chemistry lesson plan about chemical reactions',
        'Develop a history lesson plan on World War II'
      ]
    },

    'summary': {
      type: 'summary',
      template: `# Summary: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}

### Key Concepts:
{{keyConcepts}}

### Important Definitions:
{{definitions}}

### Main Points:
{{mainPoints}}

### Examples:
{{examples}}

### Quick Review Questions:
{{reviewQuestions}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'keyConcepts'],
      optionalFields: ['definitions', 'mainPoints', 'examples', 'reviewQuestions'],
      examplePrompts: [
        'Summarize the main concepts of photosynthesis',
        'Create a summary of Shakespeare\'s Romeo and Juliet',
        'Summarize key events of the American Revolution'
      ]
    },

    'flashcards': {
      type: 'flashcards',
      template: `# Flashcards: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}

### Instructions:
Print these cards or use them digitally. Test yourself by trying to answer each question before flipping the card.

{{flashcards}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'flashcards'],
      optionalFields: ['instructions'],
      examplePrompts: [
        'Create flashcards for Spanish vocabulary numbers',
        'Generate math flashcards for multiplication tables',
        'Make science flashcards for human anatomy'
      ]
    },

    'study-guide': {
      type: 'study-guide',
      template: `# Study Guide: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}
## Estimated Study Time: {{estimatedTime}} minutes

### Overview:
{{overview}}

### Core Concepts:
{{coreConcepts}}

### Detailed Explanation:
{{detailedExplanation}}

### Practice Problems:
{{practiceProblems}}

### Study Tips:
{{studyTips}}

### Additional Resources:
{{additionalResources}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'coreConcepts'],
      optionalFields: ['overview', 'detailedExplanation', 'practiceProblems', 'studyTips', 'additionalResources'],
      examplePrompts: [
        'Create a comprehensive study guide for calculus derivatives',
        'Make a study guide for cell biology',
        'Develop a study guide for American government'
      ]
    },

    'presentation': {
      type: 'presentation',
      template: `# Presentation Outline: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}
## Estimated Duration: {{estimatedTime}} minutes

### Title Slide:
{{titleSlide}}

### Introduction (2-3 slides):
{{introduction}}

### Main Content (8-10 slides):
{{mainContent}}

### Examples/Demonstrations (2-3 slides):
{{examples}}

### Summary (1-2 slides):
{{summary}}

### Q&A Slide:
{{qaSlide}}

### Speaker Notes:
{{speakerNotes}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'mainContent'],
      optionalFields: ['titleSlide', 'introduction', 'examples', 'summary', 'qaSlide', 'speakerNotes'],
      examplePrompts: [
        'Create a presentation outline about renewable energy',
        'Design a presentation on the solar system',
        'Make a presentation about internet safety'
      ]
    },

    'worksheet': {
      type: 'worksheet',
      template: `# Worksheet: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}
## Estimated Completion Time: {{estimatedTime}} minutes

### Instructions:
{{instructions}}

### Name: _______________ Date: _______________

### Exercise 1: {{exercise1}}
{{exercise1Content}}

### Exercise 2: {{exercise2}}
{{exercise2Content}}

### Exercise 3: {{exercise3}}
{{exercise3Content}}

### Challenge Question:
{{challengeQuestion}}

### Answer Key:
{{answerKey}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'instructions'],
      optionalFields: ['exercise1', 'exercise2', 'exercise3', 'challengeQuestion', 'answerKey'],
      examplePrompts: [
        'Create a math worksheet on fractions',
        'Design a grammar worksheet on punctuation',
        'Make a science worksheet on the water cycle'
      ]
    },

    'quiz': {
      type: 'quiz',
      template: `# Quiz: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}
## Time Limit: {{timeLimit}} minutes

### Instructions:
{{instructions}}

### Questions:
{{questions}}

### Answer Key:
{{answerKey}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'questions'],
      optionalFields: ['instructions', 'timeLimit', 'answerKey'],
      examplePrompts: [
        'Create a quiz on European geography',
        'Design a chemistry quiz on the periodic table',
        'Make a literature quiz on To Kill a Mockingbird'
      ]
    },

    'explanation': {
      type: 'explanation',
      template: `# Explanation: {{topic}}

## Subject: {{subject}}
## Difficulty Level: {{difficulty}}

### Simple Definition:
{{simpleDefinition}}

### Detailed Explanation:
{{detailedExplanation}}

### Why It Matters:
{{relevance}}

### Examples:
{{examples}}

### Common Misconceptions:
{{misconceptions}}

### Related Concepts:
{{relatedConcepts}}`,
      requiredFields: ['topic', 'subject', 'difficulty', 'simpleDefinition'],
      optionalFields: ['detailedExplanation', 'relevance', 'examples', 'misconceptions', 'relatedConcepts'],
      examplePrompts: [
        'Explain the concept of gravity for middle school students',
        'Provide a detailed explanation of the water cycle',
        'Explain how photosynthesis works'
      ]
    }
  };

  static generatePrompt(request: MaterialGenerationRequest): string {
    const template = this.templates[request.type];
    if (!template) {
      throw new Error(`No template found for material type: ${request.type}`);
    }

    let prompt = `Generate a ${request.type} about "${request.topic}" for ${request.subject} at ${request.difficulty} level.\n\n`;

    prompt += `Use the following structure:\n${template.template}\n\n`;

    // Add context information
    if (request.context) {
      prompt += `Context:\n`;
      if (request.context.previousTopics?.length) {
        prompt += `- Previous topics covered: ${request.context.previousTopics.join(', ')}\n`;
      }
      if (request.context.learningObjectives?.length) {
        prompt += `- Learning objectives: ${request.context.learningObjectives.join(', ')}\n`;
      }
      if (request.context.studentLevel) {
        prompt += `- Student level: ${request.context.studentLevel}\n`;
      }
      if (request.context.teachingStyle) {
        prompt += `- Teaching style: ${request.context.teachingStyle}\n`;
      }
    }

    // Add custom instructions
    if (request.customInstructions) {
      prompt += `\nAdditional instructions: ${request.customInstructions}\n`;
    }

    // Add estimated time if not specified
    if (!request.estimatedTime) {
      prompt += `\nEstimated study time: ${this.getDefaultEstimatedTime(request.type)} minutes\n`;
    }

    prompt += `\nPlease generate the complete ${request.type} with all sections filled out with appropriate, educational content.`;

    return prompt;
  }

  static getDefaultEstimatedTime(type: MaterialType): number {
    const defaultTimes: Record<MaterialType, number> = {
      'lesson-plan': 60,
      'summary': 15,
      'flashcards': 20,
      'study-guide': 45,
      'presentation': 30,
      'worksheet': 25,
      'quiz': 20,
      'explanation': 15
    };

    return defaultTimes[type] || 30;
  }

  static getAvailableTypes(): MaterialType[] {
    return Object.keys(this.templates) as MaterialType[];
  }

  static getTemplateForType(type: MaterialType): MaterialTemplate | undefined {
    return this.templates[type];
  }

  static getExamplePrompts(type: MaterialType): string[] {
    return this.templates[type]?.examplePrompts || [];
  }

  static validateRequest(request: MaterialGenerationRequest): { isValid: boolean; errors: string[] } {
    const template = this.templates[request.type];
    const errors: string[] = [];

    if (!template) {
      errors.push(`Invalid material type: ${request.type}`);
      return { isValid: false, errors };
    }

    // Check required fields
    for (const field of template.requiredFields) {
      if (!(field in request) && !this.isFieldInTemplate(field, request)) {
        errors.push(`Missing required field: ${field}`);
      }
    }

    return { isValid: errors.length === 0, errors };
  }

  private static isFieldInTemplate(field: string, request: MaterialGenerationRequest): boolean {
    // Some fields are derived from other fields
    const fieldMappings: Record<string, keyof MaterialGenerationRequest> = {
      'estimatedTime': 'estimatedTime',
      'learningObjectives': 'context',
      'materials': 'context',
      'activities': 'context',
      'assessment': 'context',
      'homework': 'context',
      'keyConcepts': 'context',
      'definitions': 'context',
      'mainPoints': 'context',
      'examples': 'context',
      'reviewQuestions': 'context',
      'flashcards': 'context',
      'overview': 'context',
      'coreConcepts': 'context',
      'detailedExplanation': 'context',
      'practiceProblems': 'context',
      'studyTips': 'context',
      'additionalResources': 'context',
      'titleSlide': 'context',
      'introduction': 'context',
      'mainContent': 'context',
      'examples': 'context',
      'summary': 'context',
      'qaSlide': 'context',
      'speakerNotes': 'context',
      'instructions': 'context',
      'exercise1': 'context',
      'exercise2': 'context',
      'exercise3': 'context',
      'challengeQuestion': 'context',
      'answerKey': 'context',
      'questions': 'context',
      'timeLimit': 'context',
      'simpleDefinition': 'context',
      'relevance': 'context',
      'misconceptions': 'context',
      'relatedConcepts': 'context'
    };

    const mappedField = fieldMappings[field];
    return mappedField ? mappedField in request : false;
  }

  // Helper method to create material from AI response
  static createMaterialFromResponse(
    response: string,
    request: MaterialGenerationRequest
  ): StudyMaterial {
    return {
      id: `material_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: request.type,
      title: `${request.type.charAt(0).toUpperCase() + request.type.slice(1)}: ${request.topic}`,
      content: response,
      subject: request.subject,
      topic: request.topic,
      difficulty: request.difficulty,
      estimatedStudyTime: request.estimatedTime || this.getDefaultEstimatedTime(request.type),
      createdAt: new Date(),
      tags: [request.topic, request.type, request.subject],
      metadata: {
        generatedFrom: 'AI',
        context: request.context,
        customInstructions: request.customInstructions
      }
    };
  }
}

// Export helper functions for easier usage
export const generateMaterialPrompt = (request: MaterialGenerationRequest) =>
  StudyMaterialGenerator.generatePrompt(request);

export const validateMaterialRequest = (request: MaterialGenerationRequest) =>
  StudyMaterialGenerator.validateRequest(request);

export const getMaterialTypes = () => StudyMaterialGenerator.getAvailableTypes();

export const getExamplePrompts = (type: MaterialType) =>
  StudyMaterialGenerator.getExamplePrompts(type);