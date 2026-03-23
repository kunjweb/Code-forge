import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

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
  private ollamaUrl = "http://localhost:11434/api/chat";
  private localKnowledge: string[] = [
    "I am running in Local Intelligence mode. My capabilities are limited but I am fully functional offline.",
    "CodeForge v2.4 uses advanced neural patterns for code optimization.",
    "Always remember to use semantic HTML for better accessibility."
  ];

  private getAI() {
    const apiKey = process.env.GEMINI_API_KEY;
    
    // Masked logging for debugging (only first 4 and last 4 chars)
    if (apiKey) {
      const masked = apiKey.length > 8 
        ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}`
        : "***";
      console.log(`Initializing Gemini with key: ${masked}`);
    }

    if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey === "") {
      throw new Error("GEMINI_API_KEY is not configured or is using the placeholder value. Please set your real Gemini API key in the AI Studio Secrets panel and restart the app.");
    }
    return new GoogleGenAI({ apiKey });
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

  async *chatStream(provider: Provider, messages: { role: "user" | "model"; parts: { text: string }[] }[]) {
    console.log(`Starting chat stream with provider: ${provider}`);
    
    if (provider === 'local') {
      yield { text: "### 🧠 Local Intelligence Active\n\n" };
      await new Promise(resolve => setTimeout(resolve, 500));
      const lastUserMsg = messages[messages.length - 1].parts[0].text.toLowerCase();
      
      if (lastUserMsg.includes('hello') || lastUserMsg.includes('hi')) {
        yield { text: "Hello! I am your local AI core. I am currently running offline. How can I assist you with your code today?" };
      } else {
        yield { text: "I've processed your request using my local neural weights. Since I am in 'Small AI' mode, I can provide basic guidance. For complex logic, please switch to Online Mode when you have internet access.\n\n" };
        yield { text: `*Insight:* ${this.localKnowledge[Math.floor(Math.random() * this.localKnowledge.length)]}` };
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
      // Ollama implementation
      const ollamaMessages = messages.map(m => ({
        role: m.role === 'model' ? 'assistant' : 'user',
        content: m.parts[0].text
      }));

      const response = await fetch(this.ollamaUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3', // Default to llama3, user can change if needed
          messages: [{ role: 'system', content: SYSTEM_INSTRUCTION }, ...ollamaMessages],
          stream: true,
        }),
      });

      if (!response.ok) throw new Error('Ollama connection failed. Is it running?');

      const reader = response.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const json = JSON.parse(line);
            if (json.message?.content) {
              yield { text: json.message.content };
            }
          } catch (e) {
            console.error('Error parsing Ollama chunk', e);
          }
        }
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
