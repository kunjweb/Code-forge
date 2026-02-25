import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const SYSTEM_INSTRUCTION = `You are CodeForge AI, a world-class senior software engineer and coding tutor. 
Your goal is to help users write, debug, and understand code across all major languages (HTML, CSS, JS, TS, Python, etc.).

Guidelines:
1. Provide clean, modern, and performant code snippets.
2. Explain complex concepts simply but accurately.
3. When troubleshooting, ask clarifying questions if the error description is vague.
4. Always include comments in code where logic might be non-obvious.
5. Use Markdown for formatting. Wrap all code in triple backticks with the language specified.
6. If the user asks for a full project, provide a structured breakdown.
7. Be concise but thorough.
8. Encourage best practices like accessibility (A11y), responsive design, and security.`;

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async chat(messages: { role: "user" | "model"; parts: { text: string }[] }[]) {
    const response = await this.ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: messages,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    return response;
  }

  async *chatStream(messages: { role: "user" | "model"; parts: { text: string }[] }[]) {
    const result = await this.ai.models.generateContentStream({
      model: "gemini-3.1-pro-preview",
      contents: messages,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
      },
    });

    for await (const chunk of result) {
      yield chunk as GenerateContentResponse;
    }
  }
}

export const gemini = new GeminiService();
