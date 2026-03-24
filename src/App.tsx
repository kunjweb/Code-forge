import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { aiService, Provider } from './services/gemini';
import { ChatMessage } from './components/ChatMessage';
import { Feed, FeedItem } from './components/Feed';
import { FeedDetail } from './components/FeedDetail';
import { Send, Terminal, Sparkles, Trash2, Code2, Cpu, Globe, Settings2, Mic, MicOff, LayoutDashboard, MessageSquare, Bell, Download } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Message {
  role: 'user' | 'model';
  content: string;
}

type View = 'chat' | 'feed';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      content: "### Welcome to CodeForge AI Pro\nI'm your advanced coding companion. I can help you architect systems, debug complex logic, or write clean, performant code.\n\n**Select your engine above** to get started.",
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [provider, setProvider] = useState<Provider>('gemini');
  const [ollamaModels, setOllamaModels] = useState<any[]>([]);
  const [selectedOllamaModel, setSelectedOllamaModel] = useState<string>('llama3');
  const [isOllamaConnected, setIsOllamaConnected] = useState<boolean | null>(null);
  const [view, setView] = useState<View>('chat');
  const [selectedFeedItem, setSelectedFeedItem] = useState<FeedItem | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLowDataMode, setIsLowDataMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const recognitionRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchOllamaInfo = async () => {
      if (provider === 'ollama') {
        const connected = await aiService.checkOllamaStatus();
        setIsOllamaConnected(connected);
        if (connected) {
          const models = await aiService.listOllamaModels();
          setOllamaModels(models);
          if (models.length > 0 && !models.find(m => m.name === selectedOllamaModel)) {
            setSelectedOllamaModel(models[0].name);
          }
        }
      }
    };
    fetchOllamaInfo();
  }, [provider]);

  useEffect(() => {
    const handleOffline = () => {
      if (provider === 'gemini') {
        setProvider('local');
        setMessages(prev => [
          ...prev,
          { role: 'model', content: "### 🔌 Connection Lost\nSystem is now operating in **Small AI (Local Intelligence)** mode. Your neural link will remain active offline." }
        ]);
      }
    };

    const handleOnline = async () => {
      if (isLowDataMode) {
        setMessages(prev => [
          ...prev,
          { role: 'model', content: "### 🔄 Network Restored\nSystem detected active network. **Neural Core Retraining** skipped to conserve data. You can manually retrain in settings if needed." }
        ]);
        return;
      }
      // Add a temporary "Retraining" message
      setMessages(prev => [
        ...prev,
        { role: 'model', content: "### 🧠 Neural Core: Retraining Initiated\nSystem detected active network. Synchronizing local weights with global intelligence nodes... 0%" }
      ]);

      const synced = await aiService.syncIntelligence((progress) => {
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === 'model' && lastMsg.content.includes('Retraining Initiated')) {
            lastMsg.content = `### 🧠 Neural Core: Retraining Initiated\nSystem detected active network. Synchronizing local weights with global intelligence nodes... ${Math.round(progress)}%`;
          }
          return newMessages;
        });
      });

      if (synced) {
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg.role === 'model' && lastMsg.content.includes('Retraining Initiated')) {
            lastMsg.content = "### 🔄 Intelligence Retraining Complete\nLocal AI core has been successfully retrained using mirrored global patterns. Neural link is now operating at peak efficiency.";
          }
          return newMessages;
        });
      }
    };

    // Check for low connection on mount and periodically
    const checkConnection = () => {
      const conn = (navigator as any).connection;
      if (conn) {
        const isSlow = conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g';
        const isSaveData = conn.saveData === true;
        
        if (isSaveData || isSlow) {
          setIsLowDataMode(true);
        }

        if ((isSlow || isSaveData) && provider === 'gemini') {
          setProvider('local');
          setMessages(prev => [
            ...prev,
            { role: 'model', content: `### 📶 ${isSaveData ? 'Data Saver' : 'Low Connection'} Active\nSystem has automatically switched to **Small AI (Local Intelligence)** to minimize data usage and ensure zero-latency responses. You can manually switch back to Online Mode in the settings.` }
          ]);
        }
      }
    };

    checkConnection();
    
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [provider, isLowDataMode]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => prev + (prev ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (error) {
        console.error('Failed to start recognition:', error);
      }
    }
  };

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e?: any) => {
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

      const stream = aiService.chatStream(provider, chatHistory, selectedOllamaModel);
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
      let errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      
      if (errorMessage === 'OLLAMA_CONNECTION_FAILED') {
        errorMessage = "### 🔌 Ollama Connection Failed\n\nTo use the **Offline Engine**, you need to have Ollama running on your machine. Follow these steps:\n\n1. **Install Ollama:** Download it from [ollama.com](https://ollama.com).\n2. **Enable CORS:** This is critical for web apps. Close Ollama and restart it from your terminal with:\n   ```bash\n   OLLAMA_ORIGINS=\"*\" ollama serve\n   ```\n3. **Download Model:** Ensure you have the `llama3` model:\n   ```bash\n   ollama run llama3\n   ```\n4. **Try Again:** Once Ollama is running with CORS enabled, your neural link will connect automatically.";
      } else if (errorMessage.includes('Failed to fetch') || errorMessage.includes('status code: 0')) {
        if (provider === 'ollama') {
          errorMessage = 'Could not connect to Ollama. Please ensure:\n1. Ollama is running locally.\n2. CORS is enabled by setting the environment variable `OLLAMA_ORIGINS="*"`.';
        } else {
          errorMessage = 'Failed to reach Gemini servers. Please check your internet connection.';
        }
      }

      setMessages((prev) => {
        const newMessages = [...prev];
        if (newMessages[newMessages.length - 1].content === '') {
          newMessages.pop();
        }
        return [
          ...newMessages,
          { role: 'model', content: errorMessage },
        ];
      });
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
    <div className="flex h-screen bg-[#020202] text-zinc-100 font-sans selection:bg-emerald-500/30 overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 300 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className="bg-[#080808] border-r border-zinc-900 flex flex-col overflow-hidden shadow-2xl z-20"
      >
        <div className="p-8 border-b border-zinc-900 bg-zinc-950/50">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-emerald-600 rounded-lg shadow-lg shadow-emerald-900/20">
              <Settings2 size={18} className="text-white" />
            </div>
            <h2 className="text-sm font-black uppercase tracking-[0.2em] text-zinc-400">System Config</h2>
          </div>
          
          <div className="space-y-6">
            <div>
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-3 block">Processing Engine</label>
              <div className="space-y-2">
                <button
                  onClick={() => { setProvider('gemini'); setIsMenuOpen(false); }}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all group ${
                    provider === 'gemini' 
                      ? 'bg-emerald-600/10 border-emerald-500/50 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.1)]' 
                      : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Globe size={18} className={provider === 'gemini' ? 'text-emerald-400' : 'text-zinc-600'} />
                    <div className="text-left">
                      <div className="text-xs font-bold">Online Mode</div>
                      <div className="text-[10px] opacity-60">Gemini 3.1 Pro</div>
                    </div>
                  </div>
                  {provider === 'gemini' && <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]" />}
                </button>

                <button
                  onClick={() => { setProvider('ollama'); setIsMenuOpen(false); }}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all group ${
                    provider === 'ollama' 
                      ? 'bg-blue-600/10 border-blue-500/50 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.1)]' 
                      : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Cpu size={18} className={provider === 'ollama' ? 'text-blue-400' : 'text-zinc-600'} />
                    <div className="text-left">
                      <div className="text-xs font-bold">Offline Mode</div>
                      <div className="text-[10px] opacity-60">Local Ollama</div>
                    </div>
                  </div>
                  {provider === 'ollama' && <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]" />}
                </button>

                {provider === 'ollama' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="pl-4 space-y-3"
                  >
                    <div className="flex items-center justify-between px-2">
                      <span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">Local Models</span>
                      <div className={`w-1.5 h-1.5 rounded-full ${isOllamaConnected ? 'bg-emerald-500' : 'bg-red-500'} animate-pulse`} />
                    </div>
                    {ollamaModels.length > 0 ? (
                      <select 
                        value={selectedOllamaModel}
                        onChange={(e) => setSelectedOllamaModel(e.target.value)}
                        className="w-full bg-zinc-900/80 border border-zinc-800 rounded-lg p-2 text-[10px] font-bold text-zinc-400 focus:border-blue-500/50 outline-none transition-all"
                      >
                        {ollamaModels.map(model => (
                          <option key={model.name} value={model.name}>{model.name}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="p-3 bg-zinc-900/30 border border-dashed border-zinc-800 rounded-lg text-[9px] text-zinc-600 text-center">
                        {isOllamaConnected === false ? 'Ollama unreachable' : 'No models found'}
                      </div>
                    )}
                  </motion.div>
                )}

                <button
                  onClick={() => { setProvider('local'); setIsMenuOpen(false); }}
                  className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all group ${
                    provider === 'local' 
                      ? 'bg-purple-600/10 border-purple-500/50 text-purple-400 shadow-[0_0_20px_rgba(168,85,247,0.1)]' 
                      : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Sparkles size={18} className={provider === 'local' ? 'text-purple-400' : 'text-zinc-600'} />
                    <div className="text-left">
                      <div className="text-xs font-bold">In-Browser AI</div>
                      <div className="text-[10px] opacity-60">Real Local Intelligence</div>
                    </div>
                  </div>
                  {provider === 'local' && <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_10px_#a855f7]" />}
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-6">Navigation</h2>
          <div className="space-y-2 mb-12">
            <button
              onClick={() => setView('chat')}
              className={`w-full flex items-center gap-3 p-4 rounded-xl transition-all ${
                view === 'chat' ? 'bg-emerald-600 text-white shadow-lg' : 'text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300'
              }`}
            >
              <MessageSquare size={18} />
              <span className="text-xs font-bold">Neural Chat</span>
            </button>
            <button
              onClick={() => setView('feed')}
              className={`w-full flex items-center gap-3 p-4 rounded-xl transition-all ${
                view === 'feed' ? 'bg-emerald-600 text-white shadow-lg' : 'text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300'
              }`}
            >
              <LayoutDashboard size={18} />
              <span className="text-xs font-bold">System Feed</span>
            </button>
            
            {deferredPrompt && (
              <button
                onClick={handleInstallClick}
                className="w-full flex items-center gap-3 p-4 rounded-xl transition-all bg-amber-500/10 border border-amber-500/20 text-amber-500 hover:bg-amber-500/20 shadow-lg mt-4"
              >
                <Download size={18} />
                <span className="text-xs font-bold uppercase tracking-widest">Install App</span>
              </button>
            )}
          </div>

          <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-4">Session History</h2>
          <div className="space-y-2">
            <div className="p-3 rounded-lg bg-zinc-900/30 border border-zinc-800/50 text-[11px] text-zinc-600 italic text-center">
              No active logs found
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-zinc-900 bg-zinc-950/50">
          <div className="flex items-center gap-3 text-[10px] font-bold text-zinc-600 uppercase tracking-widest">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            System Secure
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] bg-fixed overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-4 md:px-10 py-4 md:py-6 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-2xl sticky top-0 z-10">
          <div className="flex items-center gap-2 md:gap-6">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 md:p-3 hover:bg-zinc-900 rounded-xl text-zinc-400 transition-all hover:text-emerald-400 border border-transparent hover:border-zinc-800 shadow-inner"
            >
              <Settings2 size={18} className="md:w-[22px] md:h-[22px]" />
            </button>
            <div className="flex items-center gap-2 md:gap-4">
              <div className="p-1.5 md:p-2.5 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-lg md:rounded-xl shadow-[0_0_30px_rgba(16,185,129,0.3)] transform -rotate-6 border border-emerald-400/20">
                <Terminal size={18} className="text-white md:w-6 md:h-6" />
              </div>
              <div>
                <h1 className="text-base md:text-2xl font-black tracking-tighter flex items-center gap-1.5 md:gap-3 italic text-white">
                  CODEFORGE
                  <div className="not-italic flex items-center gap-1">
                    <span className="text-[8px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] bg-emerald-500 text-zinc-950 px-1.5 md:px-2.5 py-0.5 rounded-sm font-black">PRO</span>
                    <span className="hidden sm:inline text-[8px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] border border-zinc-800 px-1.5 md:px-2.5 py-0.5 rounded-sm font-bold text-zinc-500">v2.4</span>
                  </div>
                </h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-6">
            {isLowDataMode && (
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-md">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Low Data</span>
              </div>
            )}
            {/* Manual Mode Selector in Header */}
            <div className="relative group">
              <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center gap-2 px-3 md:px-5 py-2 md:py-2.5 bg-zinc-900/80 border border-zinc-800 rounded-lg md:rounded-xl hover:border-emerald-500/50 transition-all shadow-xl"
              >
                <div className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full ${provider === 'gemini' ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-blue-500 shadow-[0_0_10px_#3b82f6]'}`} />
                <span className="text-[10px] md:text-xs font-black uppercase tracking-widest text-zinc-300">
                  {provider === 'gemini' ? 'Online' : 'Offline'}
                </span>
                <Settings2 size={12} className="text-zinc-500 md:hidden" />
              </button>
              
              <AnimatePresence>
                {isMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-3 w-64 bg-[#0c0c0c] border border-zinc-800 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden z-50 p-2"
                  >
                    <button
                      onClick={() => { setProvider('gemini'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                        provider === 'gemini' ? 'bg-emerald-600/10 text-emerald-400' : 'hover:bg-zinc-900 text-zinc-500'
                      }`}
                    >
                      <Globe size={18} />
                      <div className="text-left">
                        <div className="text-xs font-bold">Online Engine</div>
                        <div className="text-[10px] opacity-60">Gemini 3.1 Pro (Cloud)</div>
                      </div>
                    </button>
                    <button
                      onClick={() => { setProvider('ollama'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                        provider === 'ollama' ? 'bg-blue-600/10 text-blue-400' : 'hover:bg-zinc-900 text-zinc-500'
                      }`}
                    >
                      <Cpu size={18} />
                      <div className="text-left">
                        <div className="text-xs font-bold">Offline Engine</div>
                        <div className="text-[10px] opacity-60">Local Node (Ollama)</div>
                      </div>
                    </button>

                    <button
                      onClick={() => { setProvider('local'); setIsMenuOpen(false); }}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                        provider === 'local' ? 'bg-purple-600/10 text-purple-400' : 'hover:bg-zinc-900 text-zinc-500'
                      }`}
                    >
                      <Sparkles size={18} />
                      <div className="text-left">
                        <div className="text-xs font-bold">In-Browser AI</div>
                        <div className="text-[10px] opacity-60">Real Local Intelligence</div>
                      </div>
                    </button>

                    <div className="h-px bg-zinc-800 my-1 mx-2" />

                    <button
                      onClick={() => { setIsLowDataMode(!isLowDataMode); setIsMenuOpen(false); }}
                      className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all ${
                        isLowDataMode ? 'bg-amber-600/10 text-amber-400' : 'hover:bg-zinc-900 text-zinc-500'
                      }`}
                    >
                      <div className="relative">
                        <Globe size={18} className={isLowDataMode ? 'opacity-20' : ''} />
                        {isLowDataMode && <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">!</div>}
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-bold">Low Data Mode</div>
                        <div className="text-[10px] opacity-60">{isLowDataMode ? 'Active (Saving Data)' : 'Inactive'}</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={clearChat}
              className="p-3 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all border border-transparent hover:border-red-500/20"
              title="Purge Session"
            >
              <Trash2 size={22} />
            </button>
          </div>
        </header>

        {/* Chat Area */}
        <main 
          ref={scrollRef}
          className="flex-1 overflow-y-auto scroll-smooth custom-scrollbar bg-[radial-gradient(circle_at_50%_50%,_rgba(16,185,129,0.03)_0%,_transparent_100%)]"
        >
          <div className="w-full py-8 md:py-16 px-2 md:px-12 lg:px-24">
            {view === 'chat' ? (
              <>
                <AnimatePresence mode="popLayout">
                  {messages.map((msg, i) => (
                    <ChatMessage key={i} role={msg.role} content={msg.content} isLowDataMode={isLowDataMode} />
                  ))}
                </AnimatePresence>
                {isLoading && messages[messages.length - 1].content === '' && (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex gap-4 md:gap-8 p-4 md:p-10"
                  >
                    <div className="h-10 w-10 md:h-12 md:w-12 rounded-xl md:rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shadow-inner">
                      <div className="w-1.5 h-1.5 md:w-2 md:h-2 bg-emerald-500 rounded-full animate-ping" />
                    </div>
                    <div className="flex-1 space-y-3 md:space-y-5 py-1 md:py-2">
                      <div className="h-3 w-20 md:w-24 bg-zinc-900 rounded-full" />
                      <div className="space-y-2 md:space-y-3">
                        <div className="h-2.5 md:h-3 w-full bg-zinc-900 rounded-full opacity-60" />
                        <div className="h-2.5 md:h-3 w-5/6 bg-zinc-900 rounded-full opacity-40" />
                        <div className="h-2.5 md:h-3 w-4/6 bg-zinc-900 rounded-full opacity-20" />
                      </div>
                    </div>
                  </motion.div>
                )}
              </>
            ) : (
              <Feed onSelectItem={setSelectedFeedItem} />
            )}
          </div>
        </main>

        {/* Feed Detail Overlay */}
        <AnimatePresence>
          {selectedFeedItem && (
            <div className="absolute inset-0 z-50">
              <FeedDetail 
                item={selectedFeedItem} 
                onClose={() => setSelectedFeedItem(null)} 
              />
            </div>
          )}
        </AnimatePresence>

        {/* Input Area */}
        {view === 'chat' && (
          <footer className="p-4 md:p-10 bg-gradient-to-t from-[#020202] via-[#020202] to-transparent">
            <div className="w-full px-0 md:px-6 lg:px-12">
              <form 
                onSubmit={handleSubmit}
                className="relative group"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 via-blue-500/20 to-emerald-500/20 rounded-3xl blur-xl opacity-0 group-focus-within:opacity-100 transition duration-1000"></div>
                <div className="relative flex items-end gap-2 md:gap-3 bg-[#0c0c0c] border border-zinc-800/50 rounded-xl md:rounded-2xl p-2 md:p-4 shadow-[0_30px_60px_rgba(0,0,0,0.6)] backdrop-blur-md">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSubmit();
                      }
                    }}
                    placeholder={`Command CodeForge...`}
                    className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 md:py-4 px-3 md:px-5 text-sm md:text-base min-h-[50px] md:min-h-[70px] max-h-64 custom-scrollbar placeholder:text-zinc-700 font-medium"
                    rows={1}
                  />
                  <div className="flex items-center gap-1 md:gap-3 pb-1 md:pb-2 pr-1 md:pr-2">
                    <button
                      type="button"
                      onClick={toggleListening}
                      className={`p-2.5 md:p-4 rounded-lg md:rounded-2xl transition-all border ${
                        isListening 
                          ? 'bg-red-500/10 border-red-500/50 text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.2)]' 
                          : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 hover:text-emerald-400 hover:border-emerald-500/30'
                      }`}
                      title={isListening ? "Deactivate Mic" : "Activate Voice Input"}
                    >
                      {isListening ? <MicOff size={18} className="md:w-[22px] md:h-[22px]" /> : <Mic size={18} className="md:w-[22px] md:h-[22px]" />}
                    </button>
                    <button
                      type="submit"
                      disabled={!input.trim() || isLoading}
                      className="p-2.5 md:p-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 disabled:hover:bg-emerald-600 text-white rounded-lg md:rounded-2xl transition-all shadow-[0_10px_30px_rgba(16,185,129,0.3)] transform active:scale-95 border border-emerald-400/20"
                    >
                      <Send size={18} className="md:w-[22px] md:h-[22px]" />
                    </button>
                  </div>
                </div>
              </form>
              <div className="mt-4 md:mt-6 flex flex-col md:flex-row items-center justify-between px-4 md:px-6 gap-4">
                <div className="flex items-center gap-4 md:gap-8 text-[8px] md:text-[10px] text-zinc-600 font-black uppercase tracking-[0.25em] md:tracking-[0.25em]">
                  <div className="flex items-center gap-2 group cursor-default">
                    <div className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-emerald-500 group-hover:animate-ping" />
                    Neural Link
                  </div>
                  <div className="flex items-center gap-2 group cursor-default">
                    <div className="w-1 h-1 md:w-1.5 md:h-1.5 rounded-full bg-blue-500 group-hover:animate-ping" />
                    Voice Core
                  </div>
                </div>
                <div className="hidden md:flex items-center gap-2 text-[10px] text-zinc-700 font-bold uppercase tracking-widest">
                  <kbd className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-zinc-500">Shift</kbd>
                  <span>+</span>
                  <kbd className="px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-zinc-500">Enter</kbd>
                  <span className="ml-2">New Line</span>
                </div>
              </div>
            </div>
          </footer>
        )}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #18181b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #27272a;
        }
      `}</style>
    </div>
  );
}
