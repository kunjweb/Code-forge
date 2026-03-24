import * as React from 'react';
import { FC, ReactNode, ReactElement, cloneElement } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Clock, ChevronRight, Zap, Shield, Globe } from 'lucide-react';

export interface FeedItem {
  id: string;
  title: string;
  description: string;
  type: 'update' | 'tip' | 'news';
  timestamp: string;
  content: string;
  icon: ReactNode;
  color: string;
}

export const MOCK_FEED: FeedItem[] = [
  {
    id: '1',
    title: 'Gemini 3.1 Pro Integration',
    description: 'Experience the most advanced reasoning capabilities with our latest engine upgrade.',
    type: 'update',
    timestamp: '2 hours ago',
    content: 'We have successfully integrated the Gemini 3.1 Pro model. This update brings 40% faster response times and significantly improved code generation for complex React and TypeScript patterns.',
    icon: <Zap size={16} />,
    color: 'text-emerald-400',
  },
  {
    id: '2',
    title: 'Voice Core v2.4 Released',
    description: 'New high-fidelity voice synthesis and improved speech recognition accuracy.',
    type: 'update',
    timestamp: '5 hours ago',
    content: 'Voice Core v2.4 introduces the "Puck" voice model, optimized for technical terminology. We have also reduced latency in speech-to-text transcription by 150ms.',
    icon: <Sparkles size={16} />,
    color: 'text-blue-400',
  },
  {
    id: '3',
    title: 'Security Patch: Neural Link',
    description: 'Enhanced encryption for all neural link communications and local data storage.',
    type: 'news',
    timestamp: '1 day ago',
    content: 'A critical security patch has been applied to the Neural Link protocol. All end-to-end communications are now encrypted using quantum-resistant algorithms.',
    icon: <Shield size={16} />,
    color: 'text-purple-400',
  },
  {
    id: '4',
    title: 'Global Node Expansion',
    description: 'New edge nodes deployed in Asia and Europe for lower latency.',
    type: 'news',
    timestamp: '2 days ago',
    content: 'Our global infrastructure has expanded with 12 new edge nodes. Users in Tokyo, London, and Berlin should see a 30% reduction in API round-trip times.',
    icon: <Globe size={16} />,
    color: 'text-orange-400',
  }
];

interface FeedProps {
  onSelectItem: (item: FeedItem) => void;
}

export const Feed: FC<FeedProps> = ({ onSelectItem }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-black italic tracking-tight text-white">SYSTEM FEED</h2>
          <p className="text-xs text-zinc-500 font-bold uppercase tracking-widest mt-1">Latest Updates & Intelligence</p>
        </div>
      </div>

      <div className="grid gap-4">
        {MOCK_FEED.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ scale: 1.01, x: 4 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onSelectItem(item)}
            className="w-full text-left p-6 bg-zinc-900/40 border border-zinc-800/50 rounded-2xl hover:border-emerald-500/30 transition-all group relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              {cloneElement(item.icon as ReactElement<any>, { size: 48 })}
            </div>
            
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl bg-zinc-950 border border-zinc-800 ${item.color}`}>
                {item.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${item.color}`}>
                    {item.type}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] text-zinc-600 font-bold">
                    <Clock size={10} />
                    {item.timestamp}
                  </div>
                </div>
                <h3 className="text-lg font-bold text-zinc-100 group-hover:text-emerald-400 transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-zinc-500 mt-2 line-clamp-2 font-medium leading-relaxed">
                  {item.description}
                </p>
                <div className="mt-4 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-500 opacity-0 group-hover:opacity-100 transition-all">
                  View Intelligence <ChevronRight size={12} />
                </div>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};
