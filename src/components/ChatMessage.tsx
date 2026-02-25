import React from 'react';
import Markdown from 'react-markdown';
import { CodeBlock } from './CodeBlock';
import { motion } from 'motion/react';
import { User, Bot } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ChatMessageProps {
  role: 'user' | 'model';
  content: string;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ role, content }) => {
  const isUser = role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex w-full gap-4 p-6 transition-colors",
        isUser ? "bg-transparent" : "bg-zinc-900/50 border-y border-zinc-800/50"
      )}
    >
      <div className={cn(
        "flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-md border shadow",
        isUser 
          ? "bg-zinc-100 border-zinc-200 text-zinc-900" 
          : "bg-emerald-600 border-emerald-500 text-white"
      )}>
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>
      <div className="flex-1 space-y-2 overflow-hidden">
        <div className="prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:p-0 prose-code:text-emerald-400 prose-code:bg-zinc-800/50 prose-code:px-1 prose-code:rounded prose-code:before:content-none prose-code:after:content-none">
          <Markdown
            components={{
              code({ node, inline, className, children, ...props }: any) {
                const match = /language-(\w+)/.exec(className || '');
                return !inline && match ? (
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
