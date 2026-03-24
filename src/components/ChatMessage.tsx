import * as React from 'react';
import { useState, useRef, FC } from 'react';
import Markdown from 'react-markdown';
import { CodeBlock } from './CodeBlock';
import { motion } from 'framer-motion';
import { User, Bot, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { aiService } from '../services/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ChatMessageProps {
  role: 'user' | 'model';
  content: string;
  isLowDataMode?: boolean;
}

export const ChatMessage: FC<ChatMessageProps> = ({ role, content, isLowDataMode }) => {
  const isUser = role === 'user';
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handlePlayVoice = async () => {
    if (isLowDataMode) return;
    if (isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    if (audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
      return;
    }

    setIsGeneratingAudio(true);
    // Strip markdown for better TTS
    const cleanText = content.replace(/```[\s\S]*?```/g, '').replace(/[*#_`]/g, '');
    const audioUrl = await aiService.generateSpeech(cleanText);
    
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      audio.onended = () => setIsPlaying(false);
      audio.play();
      setIsPlaying(true);
    }
    setIsGeneratingAudio(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className={cn(
        "group flex w-full gap-3 md:gap-4 p-4 md:p-8 transition-all duration-300",
        isUser ? "bg-transparent" : "bg-zinc-900/40 border-y border-zinc-800/30 backdrop-blur-sm"
      )}
    >
      <div className={cn(
        "flex h-8 w-8 md:h-10 md:w-10 shrink-0 select-none items-center justify-center rounded-lg md:rounded-xl border-2 shadow-xl transition-transform group-hover:scale-105",
        isUser 
          ? "bg-zinc-100 border-zinc-200 text-zinc-900" 
          : "bg-emerald-600 border-emerald-500 text-white"
      )}>
        {isUser ? <User size={16} className="md:w-5 md:h-5" /> : <Bot size={16} className="md:w-5 md:h-5" />}
      </div>
      <div className="flex-1 space-y-3 md:space-y-4 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-zinc-500">
            {isUser ? "You" : "CodeForge AI"}
          </span>
          {!isUser && content && (
            <button
              onClick={handlePlayVoice}
              disabled={isGeneratingAudio || isLowDataMode}
              className={cn(
                "p-2 rounded-lg transition-all disabled:opacity-50",
                isLowDataMode ? "text-zinc-700 cursor-not-allowed" : "hover:bg-zinc-800 text-zinc-500 hover:text-emerald-400"
              )}
              title={isLowDataMode ? "Voice disabled in Low Data Mode" : "Listen to response"}
            >
              {isGeneratingAudio ? (
                <Loader2 size={16} className="animate-spin" />
              ) : isPlaying ? (
                <VolumeX size={16} />
              ) : (
                <Volume2 size={16} />
              )}
            </button>
          )}
        </div>
        <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-code:text-emerald-400 prose-code:bg-zinc-800/50 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none">
          <Markdown
            components={{
              code({ node, className, children, ...props }: any) {
                const match = /language-(\w+)/.exec(className || '');
                return match ? (
                  <CodeBlock
                    language={match[1]}
                    value={String(children).replace(/\n$/, '')}
                    {...props}
                  />
                ) : (
                  <code className={className} {...props}>
                    {children}
                  </code>
                );
              },
            }}
          >
            {content}
          </Markdown>
        </div>
      </div>
    </motion.div>
  );
};
