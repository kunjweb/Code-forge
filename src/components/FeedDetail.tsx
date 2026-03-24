import * as React from 'react';
import { FC } from 'react';
import { motion } from 'framer-motion';
import { X, Calendar, Share2, Bookmark, ArrowLeft } from 'lucide-react';
import { FeedItem } from './Feed';

interface FeedDetailProps {
  item: FeedItem;
  onClose: () => void;
}

export const FeedDetail: FC<FeedDetailProps> = ({ item, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="h-full flex flex-col bg-[#080808] border-l border-zinc-900 shadow-2xl"
    >
      <div className="p-6 border-b border-zinc-900 flex items-center justify-between bg-zinc-950/50">
        <button 
          onClick={onClose}
          className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-widest"
        >
          <ArrowLeft size={16} /> Back to Feed
        </button>
        <div className="flex items-center gap-2">
          <button className="p-2 text-zinc-500 hover:text-emerald-400 transition-colors">
            <Bookmark size={18} />
          </button>
          <button className="p-2 text-zinc-500 hover:text-emerald-400 transition-colors">
            <Share2 size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 md:p-12 custom-scrollbar">
        <div className="max-w-2xl mx-auto">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 mb-8 ${item.color}`}>
            {item.icon}
            <span className="text-[10px] font-black uppercase tracking-[0.2em]">{item.type}</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter text-white mb-6 leading-tight">
            {item.title}
          </h1>

          <div className="flex items-center gap-4 text-zinc-500 text-xs font-bold uppercase tracking-widest mb-12 pb-8 border-b border-zinc-900">
            <div className="flex items-center gap-2">
              <Calendar size={14} />
              {item.timestamp}
            </div>
            <div className="w-1 h-1 rounded-full bg-zinc-800" />
            <div>System Intelligence</div>
          </div>

          <div className="prose prose-invert max-w-none">
            <p className="text-xl text-zinc-300 font-medium leading-relaxed mb-8 italic">
              {item.description}
            </p>
            <div className="text-zinc-400 leading-loose space-y-6 text-lg">
              {item.content.split('\n').map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="mt-16 p-8 bg-zinc-900/30 border border-zinc-800 rounded-3xl">
            <h4 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 mb-4">Technical Impact</h4>
            <p className="text-sm text-zinc-500 font-medium leading-relaxed">
              This update has been verified by the CodeForge Core Team. All systems are operating within optimal parameters. No user action is required.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
