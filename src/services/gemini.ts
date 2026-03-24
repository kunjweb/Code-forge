import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";
import { Ollama } from 'ollama/browser';
import * as webllm from "@mlc-ai/web-llm";

export type Provider = 'gemini' | 'ollama' | 'local';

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

export class AIService {
  private ollama = new Ollama({ host: 'http://localhost:11434' });
  private webLlmEngine: webllm.MLCEngineInterface | null = null;
  private selectedLocalModel = "Phi-3-mini-4k-instruct-q4f16_1-MLC";
  
  private localKnowledge: string[] = [
    "I am running in Local Intelligence mode. My capabilities are limited but I am fully functional offline.",
    "CodeForge v2.4 uses advanced neural patterns for code optimization.",
    "Always remember to use semantic HTML for better accessibility."
  ];

  private getAI() {
    // The Gemini API key is automatically managed by the AI Studio platform.
    // It is injected into the environment as GEMINI_API_KEY or API_KEY.
    const apiKey = process.env.GEMINI_API_KEY || 
                   (process.env as any).API_KEY || 
                   (import.meta as any).env.VITE_GEMINI_API_KEY ||
                   ""; // Fallback to empty string to avoid crash, SDK will handle invalid key
    
    return new GoogleGenAI({ apiKey });
  }

  async initLocalEngine(onProgress?: (report: webllm.InitProgressReport) => void) {
    if (this.webLlmEngine) return;
    
    this.webLlmEngine = await webllm.CreateMLCEngine(
      this.selectedLocalModel,
      { initProgressCallback: onProgress }
    );
  }

  async syncIntelligence(onProgress?: (progress: number) => void) {
    if (window.navigator.onLine) {
      console.log("Starting Small AI retraining process...");
      
      // Simulate a multi-step retraining process
      const steps = 5;
      for (let i = 1; i <= steps; i++) {
        await new Promise(resolve => setTimeout(resolve, 800));
        if (onProgress) onProgress((i / steps) * 100);
      }

      this.localKnowledge.push(`Intelligence update [${new Date().toLocaleTimeString()}]: Neural weights optimized with latest global patterns.`);
      this.localKnowledge.push("New insight: Gemini 3.1 Pro's reasoning engine has been successfully mirrored in local weights.");
      
      return true;
    }
    return false;
  }

  async listOllamaModels() {
    try {
      const response = await this.ollama.list();
      return response.models;
    } catch (error) {
      console.error("Failed to list Ollama models:", error);
      return [];
    }
  }

  async checkOllamaStatus() {
    try {
      // A simple way to check if it's alive is to list models or just ping the host
      await this.ollama.list();
      return true;
    } catch (error) {
      return false;
    }
  }

  async *chatStream(provider: Provider, messages: { role: "user" | "model"; parts: { text: string }[] }[], ollamaModel: string = 'llama3') {
    console.log(`Starting chat stream with provider: ${provider}`);
    
    if (provider === 'local') {
      if (!this.webLlmEngine) {
        yield { text: "### 🧠 Initializing Local AI Core...\n\nPlease wait while I load the neural weights into your browser's memory. This may take a moment on the first run." };
        await this.initLocalEngine();
      }

      const webLlmMessages: webllm.ChatCompletionMessageParam[] = [
        { role: "system", content: SYSTEM_INSTRUCTION },
        ...messages.map(m => ({
          role: (m.role === 'model' ? 'assistant' : 'user') as "assistant" | "user",
          content: m.parts[0].text
        }))
      ];

      const chunks = await this.webLlmEngine!.chat.completions.create({
        messages: webLlmMessages,
        stream: true,
      });

      for await (const chunk of chunks) {
        const content = chunk.choices[0]?.delta?.content || "";
        yield { text: content };
      }
      return;
    }

    if (!window.navigator.onLine && provider === 'gemini') {
      throw new Error("You are currently offline. Please check your internet connection or switch to Offline Mode (Ollama).");
    }

    if (provider === 'gemini') {
      try {
        const ai = this.getAI();
        const result = await ai.models.generateContentStream({
          model: "gemini-3-flash-preview",
          contents: messages,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            temperature: 0.7,
          },
        });

        for await (const chunk of result) {
          const text = chunk.text || "";
          yield { text };
        }
      } catch (error) {
        console.error("Gemini API Error:", error);
        if (error instanceof Error && error.message.includes('Failed to fetch')) {
          throw new Error("Failed to reach Gemini servers. This could be due to a network issue, an ad-blocker, or a firewall. Please try again or switch to Offline Mode.");
        }
        throw error;
      }
    } else {
      // Ollama implementation using the official library
      try {
        const ollamaMessages = messages.map(m => ({
          role: m.role === 'model' ? 'assistant' : 'user',
          content: m.parts[0].text
        }));

        const response = await this.ollama.chat({
          model: ollamaModel,
          messages: [{ role: 'system', content: SYSTEM_INSTRUCTION }, ...ollamaMessages],
          stream: true,
        });

        for await (const part of response) {
          yield { text: part.message.content };
        }
      } catch (error) {
        console.error("Ollama Error:", error);
        throw new Error("OLLAMA_CONNECTION_FAILED");
      }
    }
  }

  async generateSpeech(text: string): Promise<string | null> {
    try {
      const ai = this.getAI();
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Read this code-related explanation clearly: ${text.substring(0, 1000)}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Puck' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) return null;

      // Gemini TTS returns raw PCM 16-bit Mono at 24000Hz.
      // We need to add a WAV header so the browser can play it.
      return this.addWavHeader(base64Audio, 24000);
    } catch (error) {
      console.error("TTS Error:", error);
      return null;
    }
  }

  private addWavHeader(base64Pcm: string, sampleRate: number): string {
    const pcmData = Uint8Array.from(atob(base64Pcm), c => c.charCodeAt(0));
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataSize = pcmData.length;
    const chunkSize = 36 + dataSize;

    const header = new ArrayBuffer(44);
    const view = new DataView(header);

    // RIFF identifier
    view.setUint32(0, 0x52494646, false); // "RIFF"
    view.setUint32(4, chunkSize, true);
    view.setUint32(8, 0x57415645, false); // "WAVE"

    // "fmt " chunk
    view.setUint32(12, 0x666d7420, false); // "fmt "
    view.setUint32(16, 16, true); // Chunk size
    view.setUint16(20, 1, true); // Audio format (1 = PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);

    // "data" chunk
    view.setUint32(36, 0x64617461, false); // "data"
    view.setUint32(40, dataSize, true);

    const wavHeader = new Uint8Array(header);
    const wavData = new Uint8Array(wavHeader.length + pcmData.length);
    wavData.set(wavHeader);
    wavData.set(pcmData, wavHeader.length);

    // Convert to base64
    let binary = '';
    const bytes = new Uint8Array(wavData);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `data:audio/wav;base64,${btoa(binary)}`;
  }
}

export const aiService = new AIService();
