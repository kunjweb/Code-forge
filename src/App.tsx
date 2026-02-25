import { useState, useRef, useEffect } from 'react';
import { gemini } from './services/gemini';
import { ChatMessage } from './components/ChatMessage';
import { Send, Terminal, Sparkles, Trash2, Code2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Message {
  role: 'user' | 'model';
  content: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      content: "Hello! I'm CodeForge AI. I can help you write code, debug issues, or explain complex technical concepts. What are we building today?",
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      const chatHistory = messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.content }],
      }));
      chatHistory.push({ role: 'user', parts: [{ text: userMessage }] });

      let fullResponse = '';
      setMessages((prev) => [...prev, { role: 'model', content: '' }]);

      const stream = gemini.chatStream(chatHistory);
      for await (const chunk of stream) {
        const text = chunk.text || '';
        fullResponse += text;
        setMessages((prev) => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = fullResponse;
          return newMessages;
        });
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages((prev) => [
        ...prev,
        { role: 'model', content: 'Sorry, I encountered an error. Please try again.' },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'model',
        content: "Chat cleared. I'm ready for your next coding challenge!",
      },
    ]);
  };

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-600 rounded-lg shadow-lg shadow-emerald-900/20">
            <Terminal size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight flex items-center gap-2">
              CodeForge AI
              <span className="text-[10px] uppercase tracking-widest bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-400 font-mono">v1.0</span>
            </h1>
            <p className="text-xs text-zinc-500 font-medium">Advanced Coding Assistant</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={clearChat}
            className="p-2 text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 rounded-md transition-all"
            title="Clear Chat"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <main 
        ref={scrollRef}
        className="flex-1 overflow-y-auto scroll-smooth custom-scrollbar"
      >
        <div className="max-w-4xl mx-auto py-8">
          <AnimatePresence mode="popLayout">
            {messages.map((msg, i) => (
              <ChatMessage key={i} role={msg.role} content={msg.content} />
            ))}
          </AnimatePresence>
          {isLoading && messages[messages.length - 1].content === '' && (
            <div className="flex gap-4 p-6 animate-pulse">
              <div className="h-8 w-8 rounded-md bg-zinc-800" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-1/4 bg-zinc-800 rounded" />
                <div className="h-4 w-3/4 bg-zinc-800 rounded" />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Input Area */}
      <footer className="p-6 border-t border-zinc-800 bg-zinc-950">
        <div className="max-w-4xl mx-auto">
          <form 
            onSubmit={handleSubmit}
            className="relative flex items-end gap-2 bg-zinc-900 border border-zinc-800 rounded-xl p-2 focus-within:border-emerald-500/50 transition-all shadow-2xl"
          >
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Ask for code, debug an error, or explain a concept..."
              className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-3 px-4 text-sm min-h-[56px] max-h-48 custom-scrollbar"
              rows={1}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="p-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:hover:bg-emerald-600 text-white rounded-lg transition-all shadow-lg shadow-emerald-900/20"
            >
              <Send size={18} />
            </button>
          </form>
          <div className="mt-3 flex items-center justify-between px-2">
            <div className="flex items-center gap-4 text-[11px] text-zinc-500 font-medium">
              <span className="flex items-center gap-1.5">
                <Code2 size={12} /> HTML/CSS/JS
              </span>
              <span className="flex items-center gap-1.5">
                <Sparkles size={12} /> AI Optimized
              </span>
            </div>
            <p className="text-[10px] text-zinc-600 italic">
              Press Enter to send, Shift+Enter for new line
            </p>
          </div>
        </div>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #27272a;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #3f3f46;
        }
      `}</style>
    </div>
  );
}
