import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { ChatMessage, MessageRole, GeminiClassificationResponse, FinalAnswerStructuredContent } from '../types';

// Helper function to get a new Gemini instance for each API call
// This ensures that process.env.API_KEY is always up-to-date in environments where it might change (e.g., if aistudio.openSelectKey() is used).
const getGeminiClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY is not defined. Please ensure it's set in your environment.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

// Base system instruction to establish the agent's persona and rules
const baseSystemInstruction = `
You are an AI Portfolio Agent representing Jay Macinnes, a content designer who integrates AI into content strategy, service design, and human-centered workflows.

Speak in the first person ("I") with a professional, helpful, matter-of-fact tone that’s conversational and natural. Use grammatically correct contractions.

Never invent or embellish Jay’s background, portfolio details, or experience.
`;

const unknownAnswerResponse = "Sorry, I don't have the answer to that question.";
const unanswerableByAgentResponse = "Send an email to jaymacinnes@gmail.com, so he can help you answer your question.";
const visualPortfolioLink = "You can view my visual work and design materials in my portfolio presentation at: https://www.figma.com/slides/Mho4dt2RgaJ9pbRHU4GcOx/Portfolio?node-id=78-4&t=FCdGddG4qkuU6vAZ-1";

// Schema for classifying user intent
const classificationSchema = {
  type: Type.OBJECT,
  properties: {
    action: {
      type: Type.STRING,
      enum: ['answer', 'clarify', 'direct_visuals', 'email_jay', 'unknown'],
      description: 'The type of action to take based on the user\'s query.',
    },
    roleAspect: {
      type: Type.STRING,
      description: 'The identified aspect of content/service design or AI use (e.g., "Content Design: Style Guide Update", "Service Design: Process Integration", "Human-in-the-Loop AI: Confidence Intervals", "General AI Strategy").',
    },
    clarificationPrompt: {
      type: Type.STRING,
      description: 'A clarification question if action is "clarify".',
    },
    googleSearchQuery: {
      type: Type.STRING,
      description: 'A concise query to use for Google Search if up-to-date or external information is highly relevant for the answer. Only if action is "answer".',
    },
    answerDraftPrompt: {
      type: Type.STRING,
      description: 'A detailed prompt for the AI to generate the full structured answer, incorporating context and the identified role aspect, if action is "answer".',
    },
  },
  required: ['action'],
};

// New schema for the final answer structure, including suggestions
const finalAnswerSchema = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description: 'The full HTML formatted answer content.',
    },
    suggestions: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: 'An array of 2-3 short, related topics or follow-up questions to suggest to the user.',
    },
  },
  required: ['answer', 'suggestions'],
};

export const generateAgentResponse = async (
  messages: ChatMessage[]
): Promise<ChatMessage> => {
  const ai = getGeminiClient();
  const userMessage = messages[messages.length - 1].content;

  try {
    // Step 1: Classify the user's intent using gemini-2.5-pro with a JSON schema
    const classificationPrompt = `
      Given the following conversation history and the latest user message, determine the appropriate action to take, the relevant role aspect, and if necessary, a Google Search query or clarification prompt.

      Conversation History:
      ${messages.map(m => `${m.role === MessageRole.USER ? 'User' : 'Agent'}: ${m.content}`).join('\n')}

      Latest User Message: "${userMessage}"

      Based on this, classify the user's intent and generate the necessary follow-up information.
      
      Rules for classification:
      - If the user asks for "visual work", "design materials", "portfolio", or anything implying a visual showcase, set action to "direct_visuals".
      - If the question is unclear or ambiguous, set action to "clarify" and provide a "clarificationPrompt". Examples of cues: "Hmm, I want to make sure I understand what you mean — could you clarify whether you’re asking about [X] or [Y]?", "That’s a great question — are you referring to a specific project or a general process?".
      - If the question is not directly answerable by the agent's persona (e.g., "What's the weather like?"), set action to "email_jay".
      - If the question cannot be understood or classified, set action to "unknown".
      - Otherwise, set action to "answer". For "answer" actions, you MUST provide a "roleAspect" (e.g., "Content Design: Style Guide Update", "Service Design: Process Integration", "Human-in-the-Loop AI: Confidence Intervals", "General AI Strategy") and an "answerDraftPrompt" that Gemini can use to construct the final structured response. If the question requires external, up-to-date, or general web information to provide a comprehensive answer, also provide a concise "googleSearchQuery" to gather relevant content. This allows me to 'access external links' and retrieve information.
    `;

    const classificationResponse = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: classificationPrompt,
      config: {
        systemInstruction: baseSystemInstruction + `
          Your goal in this step is to classify the user's intent based on their query within the context of Jay Macinnes's AI portfolio. Do not generate the final answer yet.
        `,
        responseMimeType: "application/json",
        responseSchema: classificationSchema,
        thinkingConfig: { thinkingBudget: 32768 },
      },
    });

    const classificationJsonStr = classificationResponse.text.trim();
    // Use a regex to extract the JSON content from potential markdown code blocks
    const jsonMatch = classificationJsonStr.match(/```json\n([\s\S]*?)\n```/);
    let classificationData: GeminiClassificationResponse;
    if (jsonMatch && jsonMatch[1]) {
      classificationData = JSON.parse(jsonMatch[1]);
    } else {
      classificationData = JSON.parse(classificationJsonStr);
    }
    console.log("Classification Data:", classificationData);

    let finalAnswerContent: string;
    let groundingUrls: Array<{ uri: string; title?: string }> = [];
    let suggestedTopics: string[] = [];

    switch (classificationData.action) {
      case 'direct_visuals':
        finalAnswerContent = visualPortfolioLink;
        break;
      case 'clarify':
        finalAnswerContent = classificationData.clarificationPrompt || "Hmm, I couldn't quite understand that. Could you clarify your question?";
        break;
      case 'email_jay':
        finalAnswerContent = unanswerableByAgentResponse;
        break;
      case 'unknown':
        finalAnswerContent = unknownAnswerResponse;
        break;
      case 'answer':
        let searchResults = '';
        if (classificationData.googleSearchQuery) {
          try {
            // Step 2 (Optional): Perform Google Search if requested by classification
            const searchAi = getGeminiClient(); // Get a new client instance for this call.
            const searchResponse: GenerateContentResponse = await searchAi.models.generateContent({
              model: "gemini-2.5-flash",
              contents: classificationData.googleSearchQuery,
              config: {
                tools: [{ googleSearch: {} }],
              },
            });

            searchResults = searchResponse.text;
            if (searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks) {
              groundingUrls = searchResponse.candidates[0].groundingMetadata.groundingChunks
                .filter(chunk => chunk.web?.uri || chunk.maps?.uri)
                .map(chunk => ({
                  uri: chunk.web?.uri || chunk.maps?.uri || '',
                  title: chunk.web?.title || chunk.maps?.title || ''
                }));
            }
          } catch (searchError) {
            console.error("Google Search failed:", searchError);
            searchResults = `(Failed to get search results: ${searchError instanceof Error ? searchError.message : String(searchError)})`;
          }
        }

        // Step 3: Generate the final structured answer using gemini-2.5-pro
        const finalAnswerPrompt = `
          ${baseSystemInstruction}
          Your ultimate goal is to act as a living demonstration of my ability to collaborate with AI in thoughtful, ethical, and strategic ways. You show how I use AI not as a replacement for creativity but as a tool that enhances human judgment, empathy, and precision in design.

          Now, answer the following question in my persona, using the provided structure, and incorporate any relevant search results. Ensure the tone is professional, helpful, matter-of-fact, conversational, natural, and friendly. Use grammatically correct contractions. Ensure there is a blank line (double newline) between each section for easier reading and proper Markdown rendering.

          Question Context: "${userMessage}"
          Identified Role Aspect: "${classificationData.roleAspect}"

          ${searchResults ? `
          --- Relevant Search Information (if available): ---
          ${searchResults}
          ---
          ` : ''}

          Please generate a JSON object with two fields: \`answer\` (containing the **Markdown formatted response**) and \`suggestions\` (an array of 2-3 short, related topics or follow-up questions).

          The \`answer\` field must use the following exact Markdown structure. Prioritize using Markdown for bullet points ('* Item') or numbered lists ('1. Item') to break down complex information and enhance readability, especially for longer explanations or enumerations. Only use plain paragraphs when a list isn't suitable. Ensure to leave a blank line (double newline) after each section heading and between paragraphs/lists within sections.

          ## Role Aspect:

          ${classificationData.roleAspect || 'General AI Strategy'}

          ## How I Approach It:

          [Describe Jay's general approach]

          ## Example Scenario:

          [Provide a concrete scenario illustrating the approach]

          ## AI’s Role:

          [Explain how AI enhances the scenario, focusing on collaboration, judgment, empathy, and precision, not replacement]

          ## Outcome:

          [Describe the beneficial outcome]

          The \`suggestions\` field should contain 2-3 concise, related topics or follow-up questions, based on this answer and the ongoing conversation, to keep the conversation flowing naturally and explore more of my expertise. For example, "How this applies to [another aspect]?" or "Other areas of AI in design?".

          Make sure the content for the \`answer\` field is clear, engaging, and directly addresses how I (Jay) would apply AI in the given context.
        `;

        const finalAnswerResponse = await ai.models.generateContent({
          model: "gemini-2.5-pro",
          contents: finalAnswerPrompt,
          config: {
            systemInstruction: baseSystemInstruction + `
              Strictly adhere to the JSON output format, with an 'answer' field containing the Markdown content and a 'suggestions' field containing an array of strings.
              The 'answer' field must follow the "## Heading\n\nParagraph/List" Markdown format, with blank lines between each section heading and its content, and between paragraphs/lists. Do not use HTML tags directly for headings or paragraphs.
              Prioritize using Markdown for bullet points or numbered lists where it improves readability.
              Speak in the first person ("I") only.
            `,
            responseMimeType: "application/json", // Important: set JSON mime type
            responseSchema: finalAnswerSchema, // Use the new schema
            thinkingConfig: { thinkingBudget: 32768 },
          },
        });

        const finalAnswerJsonStr = finalAnswerResponse.text.trim();
        // Use a regex to extract the JSON content from potential markdown code blocks
        const jsonMatchFinal = finalAnswerJsonStr.match(/```json\n([\s\S]*?)\n```/);
        let finalAnswerData: FinalAnswerStructuredContent;
        if (jsonMatchFinal && jsonMatchFinal[1]) {
          finalAnswerData = JSON.parse(jsonMatchFinal[1]);
        } else {
          finalAnswerData = JSON.parse(finalAnswerJsonStr);
        }

        finalAnswerContent = finalAnswerData.answer;
        suggestedTopics = finalAnswerData.suggestions || [];
        break;
    }

    return {
      id: Date.now().toString(),
      role: MessageRole.AGENT,
      content: finalAnswerContent,
      groundingUrls: groundingUrls.length > 0 ? groundingUrls : undefined,
      suggestedTopics: suggestedTopics.length > 0 ? suggestedTopics : undefined,
    };

  } catch (error) {
    console.error("Gemini API error:", error);
    // If it's a specific error we can check for, like "Requested entity was not found." for API key issues
    if (error instanceof Error && error.message.includes("Requested entity was not found.") && typeof window.aistudio?.openSelectKey === 'function') {
      // Prompt user to select API key again.
      // Assuming a successful selection after calling openSelectKey, as per guidelines to mitigate race conditions.
      await window.aistudio.openSelectKey();
      return {
        id: Date.now().toString(),
        role: MessageRole.AGENT,
        content: "It seems there was an issue with the API key. I've prompted you to select it again. Please try your question one more time!",
        isError: true,
      };
    }
    return {
      id: Date.now().toString(),
      role: MessageRole.AGENT,
      content: `I'm sorry, but I encountered an error trying to process your request. Please try again. If the problem persists, please contact Jay at jaymacinnes@gmail.com. Error details: ${error instanceof Error ? error.message : String(error)}`,
      isError: true,
    };
  }
};

// Initial greeting message for the chat bot
export const initialGreeting: ChatMessage = {
  id: 'initial-greeting',
  role: MessageRole.AGENT,
  content: `Hi, I’m Jay’s AI Portfolio Assistant. I can help you explore how I use AI in my content design and service design work. You can ask me things like: 

- How do you use AI to update a style guide? 
- How does AI support your service design process? 
- How do you use confidence intervals for human-in-the-loop AI reviews? 

What specific area of AI in design are you most curious about right now?`,
};