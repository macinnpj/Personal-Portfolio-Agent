import { FunctionDeclaration, FunctionCall, FunctionResponse } from '@google/genai';

// Declare `marked` global object
declare global {
  interface Window {
    marked: {
      parse: (markdown: string) => string;
    };
  }
}

export enum MessageRole {
  USER = 'user',
  AGENT = 'agent',
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  isThinking?: boolean;
  isError?: boolean;
  groundingUrls?: Array<{ uri: string; title?: string }>;
  suggestedTopics?: string[]; // New field for suggested topics
}

export interface GeminiClassificationResponse {
  action: 'answer' | 'clarify' | 'direct_visuals' | 'email_jay' | 'unknown';
  roleAspect?: string;
  clarificationPrompt?: string;
  googleSearchQuery?: string;
  answerDraftPrompt?: string;
}

// New interface for the structured final answer from the model
export interface FinalAnswerStructuredContent {
  answer: string;
  suggestions: string[];
}

export type Tool = {
  functionDeclarations?: FunctionDeclaration[];
};

export type ToolResponse = {
  functionResponses?: {
    id: string;
    name: string;
    response: {
      result: string;
    };
  };
};

export interface GeminiContentPart {
  inlineData?: {
    mimeType: string;
    data: string;
  };
  text?: string;
  functionCall?: FunctionCall;
  // Replaced `ToolOutput` with `FunctionResponse` as `ToolOutput` is not an exported member.
  functionResponse?: FunctionResponse;
}