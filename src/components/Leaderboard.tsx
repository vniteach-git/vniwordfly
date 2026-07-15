import React, { useState, useEffect } from 'react';
import { PlayerScore } from '../types';
import { Trophy, Clock, Medal, Award, Search, RefreshCw, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface LeaderboardProps {
  isDarkMode?: boolean;
  currentScore?: {
    time: number;
    accuracy: number;
    sentenceId: string;
    sentenceText: string;
    difficulty: 'easy' | 'medium' | 'hard';
  };
  onSaveScore?: (name: string) => void;
  onClose?: () => void;
}

const SEED_SCORES: PlayerScore[] = [
  {
    id: 'seed-1',
    name: 'FlashClicker ⚡',
    time: 3.84,
    accuracy: 100,
    sentenceId: 'e1',
    sentenceText: 'I like to learn English.',
    difficulty: 'easy',
    date: '2026-07-12'
  },
  {
    id: 'seed-2',
    name: 'LexiconSpeedy 🧠',
    time: 7.52,
    accuracy: 100,
    sentenceId: 'm1',
    sentenceText: 'Learning a new language opens new doors.',
    difficulty: 'medium',
    date: '2026-07-13'
  },
  {
    id: 'seed-3',
    name: 'GrammarGod 👑',
    time: 12.18,
    accuracy: 100,
    sentenceId: 'h1',
    sentenceText: 'Success is not final, failure is not fatal...',
    difficulty: 'hard',
    date: '2026-07-14'
  },
  {
    id: 'seed-4',
    name: 'WordNinja 🥷',
    time: 4.92,
    accuracy: 100,
    sentenceId: 'e2',
    sentenceText: 'The sun rises in the east.',
    difficulty: 'easy',
    date: '2026-07-11'
  },
  {
    id: 'seed-5',
    name: 'LingoBeast 🦁',
    time: 9.15,
    accuracy: 88,
    sentenceId: 'm4',
    sentenceText: 'She sells seashells by the seashore.',
    difficulty: 'medium',
    date: '2026-07-14'
  },
  {
    id: 'seed-6',
    name: 'TypingTornado 🌪️',
    time: 15.42,
    accuracy: 91,
    sentenceId: 'h2',
    sentenceText: 'A journey of a thousand miles...',
    difficulty: 'hard',
    date: '2026-07-10'
  }
];

export const loadLeaderboard = (): PlayerScore[] => {
  const localData = localStorage.getItem('flying-words-leaderboard');
  if (localData) {
    try {
      return JSON.parse(localData);
    } catch (e) {
      console.error("Error parsing leaderboard data", e);
    }
  }
  // Initialize with seed data if empty
  localStorage.setItem('flying-words-leaderboard', JSON.stringify(SEED_SCORES));
  return SEED_SCORES;
};

export const savePlayerScore = (score: PlayerScore) => {
  const current = loadLeaderboard();
  const updated = [...current, score];
  localStorage.setItem('flying-words-leaderboard', JSON.stringify(updated));
};

export default function Leaderboard({ isDarkMode = true, currentScore, onSaveScore, onClose }: LeaderboardProps) {
  const [scores, setScores] = useState<PlayerScore[]>([]);
  const [filter, setFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [playerName, setPlayerName] = useState('');
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setScores(loadLeaderboard());
  }, []);

  const handleRegisterScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !currentScore) return;

    const newRecord: PlayerScore = {
      id: 'score-' + Date.now(),
      name: playerName.trim(),
      time: currentScore.time,
      accuracy: currentScore.accuracy,
      sentenceId: currentScore.sentenceId,
      sentenceText: currentScore.sentenceText,
      difficulty: currentScore.difficulty,
      date: new Date().toISOString().split('T')[0]
    };

    savePlayerScore(newRecord);
    setScores(loadLeaderboard());
    setHasSubmitted(true);
    if (onSaveScore) {
      onSaveScore(playerName.trim());
    }
  };

  // Filter and sort scores. Fastest time wins! Only show top 3!
  const filteredScores = scores
    .filter(s => {
      const matchDifficulty = filter === 'all' || s.difficulty === filter;
      const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          s.sentenceText.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDifficulty && matchSearch;
    })
    .sort((a, b) => a.time - b.time)
    .slice(0, 3);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const clearLeaderboard = () => {
    if (window.confirm("Bạn có chắc chắn muốn đặt lại bảng xếp hạng?")) {
      localStorage.setItem('flying-words-leaderboard', JSON.stringify(SEED_SCORES));
      setScores(SEED_SCORES);
    }
  };

  return (
    <div className={`${isDarkMode ? 'bg-white/10 border-white/15 text-white shadow-[0_20px_50px_rgba(0,0,0,0.3)]' : 'bg-white border-slate-200 text-slate-800 shadow-xl'} backdrop-blur-md rounded-[32px] border-4 p-6 w-full max-w-2xl mx-auto flex flex-col gap-6`} id="leaderboard-panel">
      
      {/* Save New Score Banner */}
      {currentScore && !hasSubmitted && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${isDarkMode ? 'bg-gradient-to-r from-pink-600/20 via-purple-600/20 to-indigo-600/20 border-pink-500/50' : 'bg-pink-50 border-pink-200 shadow-sm'} border-2 rounded-3xl p-5 flex flex-col gap-3 shadow-[0_0_20px_rgba(219,39,119,0.15)]`}
          id="score-submission-box"
        >
          <div className="flex items-center gap-2 text-pink-500 font-black text-lg uppercase tracking-wider">
            <Trophy className="w-5 h-5 animate-bounce" />
            <span>KỶ LỤC MỚI CỦA BẠN!</span>
          </div>
          <p className={`text-sm ${isDarkMode ? 'text-indigo-100' : 'text-slate-700'}`}>
            Bạn đã hoàn thành câu trong <span className="text-yellow-500 font-mono font-black text-base">{formatTime(currentScore.time)}</span> với độ chính xác <span className="text-pink-500 font-black">{currentScore.accuracy}%</span>.
          </p>
          <form onSubmit={handleRegisterScore} className="flex gap-2 mt-1">
            <input 
              type="text" 
              maxLength={15}
              placeholder="Nhập biệt danh..." 
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className={`flex-1 rounded-full px-5 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-yellow-400 border ${isDarkMode ? 'bg-black/40 border-white/20 text-white placeholder-white/40' : 'bg-white border-slate-300 text-slate-800 placeholder-slate-400 shadow-inner'}`}
              required
            />
            <button 
              type="submit"
              className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:scale-105 text-black font-black px-6 py-2 rounded-full shadow-lg transition-all transform active:scale-95 border-b-4 border-orange-700 active:border-b-0"
            >
              Lưu điểm
            </button>
          </form>
        </motion.div>
      )}

      {/* Header */}
      <div className={`flex justify-between items-center border-b pb-4 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-2xl border ${isDarkMode ? 'bg-yellow-400/10 border-yellow-400/20' : 'bg-yellow-50 border-yellow-200 shadow-sm'}`}>
            <Trophy className="w-6 h-6 text-yellow-500" />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-wider bg-gradient-to-r from-yellow-400 via-orange-400 to-pink-500 bg-clip-text text-transparent italic">
              BẢNG XẾP HẠNG
            </h2>
            <p className={`text-xs ${isDarkMode ? 'text-indigo-200/70' : 'text-slate-500'}`}>Những nhà vô địch sắp xếp chữ nhanh nhất</p>
          </div>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className={`border px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider transition ${isDarkMode ? 'text-white hover:bg-white/10 bg-white/5 border-white/20' : 'text-slate-700 hover:bg-slate-100 bg-white border-slate-300 shadow-sm'}`}
          >
            Quay lại
          </button>
        )}
      </div>

      {/* Controls & Search */}
      <div className="flex flex-col md:flex-row gap-3 justify-between items-stretch md:items-center">
        {/* Difficulty Tabs */}
        <div className={`flex p-1 rounded-full border self-start ${isDarkMode ? 'bg-black/30 border-white/10' : 'bg-slate-100 border-slate-200 shadow-inner'}`}>
          {(['all', 'easy', 'medium', 'hard'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider transition ${
                filter === tab 
                  ? 'bg-yellow-400 text-black shadow-md' 
                  : isDarkMode ? 'text-indigo-200 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'all' ? 'Tất cả' : tab}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <Search className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-white/50' : 'text-slate-400'}`} />
          <input 
            type="text"
            placeholder="Tìm kiếm người chơi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full rounded-full pl-10 pr-4 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-yellow-400 border ${isDarkMode ? 'bg-black/20 border-white/10 hover:border-white/20 focus:border-yellow-400 text-slate-100 placeholder-white/30' : 'bg-white border-slate-300 hover:border-slate-400 focus:border-indigo-500 text-slate-800 placeholder-slate-400 shadow-sm'}`}
          />
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="flex-1 overflow-y-auto max-h-[350px] pr-1 flex flex-col gap-2.5" id="leaderboard-list">
        {filteredScores.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            Chưa có kỷ lục nào trong danh mục này. Hãy là người đầu tiên!
          </div>
        ) : (
          filteredScores.map((score, index) => {
            const isTop1 = index === 0;
            const isTop2 = index === 1;
            const isTop3 = index === 2;
            
            const getRankSuffix = (rank: number) => {
              if (rank === 1) return '1st';
              if (rank === 2) return '2nd';
              if (rank === 3) return '3rd';
              return `${rank}th`;
            };

            return (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                key={score.id}
                className={`flex items-center justify-between p-3.5 rounded-2xl transition border ${
                  isTop1 
                    ? 'bg-yellow-400/20 border-yellow-400/30 shadow-[0_4px_12px_rgba(234,179,8,0.1)]' 
                    : isTop2 
                    ? 'bg-slate-300/10 border-slate-300/20' 
                    : isTop3 
                    ? 'bg-orange-400/10 border-orange-400/20' 
                    : isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {/* Left side: Rank + Avatar + Name */}
                <div className="flex items-center gap-3">
                  {/* Rank Badge */}
                  <span className={`font-black text-sm w-10 ${
                    isTop1 
                      ? 'text-yellow-500 font-black' 
                      : isTop2 
                      ? 'text-slate-400' 
                      : isTop3 
                      ? 'text-orange-500' 
                      : 'text-slate-400'
                  }`}>
                    {getRankSuffix(index + 1)}
                  </span>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-bold text-sm ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                        {score.name}
                      </span>
                      {score.id.startsWith('seed-') && (
                        <span className={`text-[9px] border px-1 py-0.5 rounded uppercase font-bold ${isDarkMode ? 'bg-indigo-500/30 text-indigo-200 border-indigo-400/30' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          BOT
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {/* Difficulty Tag */}
                      <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                        score.difficulty === 'easy' 
                          ? 'bg-green-500/20 text-green-600' 
                          : score.difficulty === 'medium'
                          ? 'bg-amber-500/20 text-amber-600'
                          : 'bg-rose-500/20 text-rose-600'
                      }`}>
                        {score.difficulty}
                      </span>
                      <span className={`text-[10px] italic max-w-[200px] truncate ${isDarkMode ? 'text-white/40' : 'text-slate-500'}`} title={score.sentenceText}>
                        {score.sentenceText}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right side: Time + Accuracy */}
                <div className="text-right flex flex-col gap-0.5">
                  <div className={`font-mono font-black text-sm ${
                    isTop1 ? 'text-yellow-500' : 'text-cyan-500 font-bold'
                  }`}>
                    {formatTime(score.time)}
                  </div>
                  <div className={`text-[10px] ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>
                    Độ chính xác: <span className="text-pink-500 font-bold">{score.accuracy}%</span>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Footer Controls */}
      <div className={`flex justify-between items-center text-xs border-t pt-3 ${isDarkMode ? 'text-white/40 border-white/10' : 'text-slate-500 border-slate-200'}`}>
        <span>Bảng xếp hạng lưu trữ cục bộ</span>
        <button 
          onClick={clearLeaderboard}
          className={`flex items-center gap-1 transition font-medium ${isDarkMode ? 'text-white/40 hover:text-pink-400' : 'text-slate-500 hover:text-pink-600'}`}
        >
          <RefreshCw className="w-3 h-3" />
          Đặt lại bảng xếp hạng
        </button>
      </div>

    </div>
  );
}
