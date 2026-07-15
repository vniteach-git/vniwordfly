import React, { useState, useEffect } from 'react';
import { SENTENCE_BANK } from './data/sentences';
import { Sentence, PlayerScore } from './types';
import GameCanvas from './components/GameCanvas';
import Leaderboard, { loadLeaderboard } from './components/Leaderboard';
import SentenceManager from './components/SentenceManager';
import { soundManager } from './utils/SoundManager';
import { 
  Play, 
  Trophy, 
  Volume2, 
  VolumeX, 
  Info, 
  Sparkles, 
  Award, 
  Clock, 
  Target, 
  ChevronRight, 
  RotateCcw, 
  Home, 
  BookOpen,
  Settings,
  Zap,
  Sun,
  Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [view, setView] = useState<'menu' | 'playing' | 'completed' | 'leaderboard' | 'custom_sentences'>('menu');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('vni_theme');
    return saved ? saved === 'dark' : true;
  });

  useEffect(() => {
    localStorage.setItem('vni_theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const [sentences, setSentences] = useState<Sentence[]>(() => {
    const saved = localStorage.getItem('word_storm_custom_sentences');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Error loading sentences", e);
      }
    }
    return SENTENCE_BANK;
  });
  const [selectedDifficulty, setSelectedDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [isQuickMode, setIsQuickMode] = useState(false);
  const [quickModeSentences, setQuickModeSentences] = useState<Sentence[]>([]);
  const [currentSentenceIdx, setCurrentSentenceIdx] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  
  // Results from the completed round
  const [completedTime, setCompletedTime] = useState(0);
  const [completedAccuracy, setCompletedAccuracy] = useState(0);
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  // Floating word list for home screen decoration
  const [bgWords, setBgWords] = useState<{ id: string; text: string; x: number; y: number; vx: number; vy: number; size: number }[]>([]);

  // Initialize home screen background decorative floating words
  useEffect(() => {
    const wordsPool = ['English', 'Learn', 'Game', 'Fun', 'Speed', 'Correct', 'Brain', 'Leaderboard', 'Grammar', 'Fly', 'Click', 'Puzzle'];
    const initialBgWords = Array.from({ length: 15 }).map((_, i) => ({
      id: `bg-word-${i}`,
      text: wordsPool[i % wordsPool.length],
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2,
      size: 14 + Math.random() * 16,
    }));
    setBgWords(initialBgWords);

    // Physics loop for background words
    let animId: number;
    const updateBgWords = () => {
      setBgWords((prev) =>
        prev.map((w) => {
          let nextX = w.x + w.vx;
          let nextY = w.y + w.vy;

          if (nextX < -150) nextX = window.innerWidth;
          if (nextX > window.innerWidth + 150) nextX = -150;
          if (nextY < -100) nextY = window.innerHeight;
          if (nextY > window.innerHeight + 100) nextY = -100;

          return { ...w, x: nextX, y: nextY };
        })
      );
      animId = requestAnimationFrame(updateBgWords);
    };

    animId = requestAnimationFrame(updateBgWords);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Sync mute state with sound manager
  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundManager.setMuted(nextMuted);
    soundManager.playClickUI();
  };

  const handleToggleTheme = () => {
    soundManager.playClickUI();
    setIsDarkMode(prev => !prev);
  };

  const handleSaveSentences = (updatedSentences: Sentence[]) => {
    setSentences(updatedSentences);
    localStorage.setItem('word_storm_custom_sentences', JSON.stringify(updatedSentences));
  };

  // Get filtered sentences for selected difficulty
  const availableSentences = isQuickMode ? quickModeSentences : sentences.filter(s => s.difficulty === selectedDifficulty);
  const activeSentence = availableSentences[currentSentenceIdx] || availableSentences[0];

  const handleStartGame = (difficulty: 'easy' | 'medium' | 'hard') => {
    const count = sentences.filter(s => s.difficulty === difficulty).length;
    if (count === 0) {
      alert(`Độ khó này hiện chưa có câu hỏi nào. Bạn hãy vào "Thiết Lập Câu" để tạo thêm nhé!`);
      return;
    }
    setIsQuickMode(false);
    setSelectedDifficulty(difficulty);
    setCurrentSentenceIdx(0);
    setView('playing');
    soundManager.playClickUI();
  };

  const handleStartQuickMode = () => {
    if (sentences.length === 0) {
      alert("Hiện tại chưa có câu hỏi nào trong kho câu hỏi!");
      return;
    }
    // Shuffle and take up to 5 sentences
    const shuffled = [...sentences].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, 5);
    setIsQuickMode(true);
    setQuickModeSentences(selected);
    setCurrentSentenceIdx(0);
    setView('playing');
    soundManager.playClickUI();
  };

  const handleLevelComplete = (finalTime: number, finalAccuracy: number) => {
    setCompletedTime(finalTime);
    setCompletedAccuracy(finalAccuracy);
    setView('completed');
  };

  const handleNextLevel = () => {
    soundManager.playClickUI();
    const nextIdx = currentSentenceIdx + 1;
    if (nextIdx < availableSentences.length) {
      setCurrentSentenceIdx(nextIdx);
      setView('playing');
    } else {
      // Completed all sentences in this difficulty!
      if (isQuickMode) {
        alert("Chúc mừng! Bạn đã hoàn thành xuất sắc chế độ Quick Mode (5 câu ngẫu nhiên)!");
      } else {
        alert("Chúc mừng! Bạn đã hoàn thành tất cả câu thuộc độ khó này. Hãy thử độ khó cao hơn nhé!");
      }
      setView('menu');
    }
  };

  const handleReplayLevel = () => {
    soundManager.playClickUI();
    setView('playing');
  };

  const handleGoToMenu = () => {
    soundManager.playClickUI();
    setView('menu');
  };

  const getAccuracyRating = (acc: number) => {
    if (acc === 100) return { label: 'HOÀN HẢO! 🏆', color: 'text-yellow-400' };
    if (acc >= 90) return { label: 'TUYỆT VỜI! ✨', color: 'text-green-400' };
    if (acc >= 75) return { label: 'ẤN TƯỢNG! 👍', color: 'text-blue-400' };
    return { label: 'CỐ GẮNG LÊN! 💪', color: 'text-slate-400' };
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-indigo-950 text-white' : 'bg-slate-100 text-slate-900'} font-sans overflow-x-hidden relative flex flex-col justify-between transition-colors duration-300`} id="app-container">
      
      {/* Decorative background drifting words */}
      {view === 'menu' && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0 opacity-15">
          {bgWords.map((w) => (
            <div
              key={w.id}
              className={`absolute font-black tracking-widest whitespace-nowrap ${isDarkMode ? 'text-slate-700' : 'text-slate-300'}`}
              style={{
                transform: `translate3d(${w.x}px, ${w.y}px, 0)`,
                fontSize: `${w.size}px`,
                textShadow: isDarkMode ? '0 0 10px rgba(255,255,255,0.05)' : '0 0 10px rgba(0,0,0,0.05)',
              }}
            >
              {w.text}
            </div>
          ))}
        </div>
      )}

      {/* Global Navbar */}
      <header className={`relative z-10 w-full max-w-7xl mx-auto px-6 py-2 md:py-2.5 flex justify-between items-center border-b ${isDarkMode ? 'border-white/10 bg-indigo-950/40' : 'border-slate-200 bg-slate-50/80 shadow-sm'} backdrop-blur-md`}>
        <div 
          onClick={handleGoToMenu}
          className="flex items-center gap-2.5 cursor-pointer group"
          id="brand-logo"
        >
          <div className="bg-gradient-to-r from-pink-500 to-purple-600 p-1.5 rounded-lg shadow-[0_0_15px_rgba(244,63,94,0.3)] group-hover:scale-105 transition-transform">
            <Sparkles className="w-4.5 h-4.5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-black tracking-widest bg-gradient-to-r from-pink-400 via-purple-400 to-indigo-400 bg-clip-text text-transparent">
              WORD FLY
            </h1>
            <span className={`text-[9px] ${isDarkMode ? 'text-slate-500' : 'text-slate-500'} tracking-wider font-bold block uppercase -mt-1`}>Tiếng Anh Bay Loạn Xạ</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mute toggle button */}
          <button
            onClick={handleToggleMute}
            className={`p-2 rounded-lg transition border ${isDarkMode ? 'bg-slate-900/80 hover:bg-slate-850 border-slate-800 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm'}`}
            title={isMuted ? "Bật âm thanh" : "Tắt âm thanh"}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-green-400" />}
          </button>

          {/* Theme Toggle Button */}
          <button
            onClick={handleToggleTheme}
            className={`p-2 rounded-lg transition border ${isDarkMode ? 'bg-slate-900/80 hover:bg-slate-850 border-slate-800 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm'}`}
            title={isDarkMode ? "Chuyển sang chế độ Sáng" : "Chuyển sang chế độ Tối"}
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {view === 'menu' && (
            <>
              <button
                onClick={() => {
                  soundManager.playClickUI();
                  setView('custom_sentences');
                }}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg transition border font-bold text-xs uppercase tracking-wider ${isDarkMode ? 'bg-slate-900/80 hover:bg-slate-850 border-slate-800 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm'}`}
              >
                <Settings className="w-3.5 h-3.5 text-pink-400" />
                <span>Thiết Lập Câu</span>
              </button>
              <button
                onClick={() => {
                  soundManager.playClickUI();
                  setView('leaderboard');
                }}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg transition border font-bold text-xs uppercase tracking-wider ${isDarkMode ? 'bg-slate-900/80 hover:bg-slate-850 border-slate-800 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm'}`}
              >
                <Trophy className="w-3.5 h-3.5 text-yellow-400" />
                <span>Xếp Hạng</span>
              </button>
            </>
          )}

          {view !== 'menu' && (
            <button
              onClick={handleGoToMenu}
              className={`flex items-center gap-1 px-3 py-2 rounded-lg transition border font-bold text-xs uppercase tracking-wider ${isDarkMode ? 'bg-slate-900/80 hover:bg-slate-850 border-slate-800 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm'}`}
            >
              <Home className="w-3.5 h-3.5 text-pink-400" />
              <span>Trang Chủ</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Body Switcher */}
      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-6 py-4 md:py-5 flex flex-col justify-center">
        
        <AnimatePresence mode="wait">
          
          {/* VIEW: MENU */}
          {view === 'menu' && (
            <motion.div
              key="view-menu"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-center py-2 md:py-3"
            >
              {/* Left Column: Game branding intro */}
              <div className="lg:col-span-7 flex flex-col gap-4" id="welcome-branding">
                <div className="flex items-center gap-1.5 bg-pink-600 px-3 py-0.5 rounded-full border-2 border-pink-400 shadow-[0_0_10px_rgba(219,39,119,0.3)] self-start">
                  <Award className="w-3.5 h-3.5 text-white" />
                  <span className="text-[10px] font-black tracking-wider text-white uppercase">Thử Thách Phản Xạ Ngữ Pháp</span>
                </div>
                
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-black italic tracking-tighter leading-none text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-500 to-pink-500 drop-shadow-lg">
                  VniWordFly
                </h1>

                <p className={`text-sm md:text-base max-w-xl leading-relaxed font-medium ${isDarkMode ? 'text-indigo-100/80' : 'text-slate-600'}`}>
                  Luyện tập sắp xếp câu tiếng Anh hoàn chỉnh trong một không gian hỗn độn cực kỳ vui nhộn. Các chữ cái sẽ bay và né tránh con trỏ chuột của bạn! Chọn đúng thứ tự nhanh nhất để thống trị bảng xếp hạng toàn quốc.
                </p>

                {/* Quick tutorial instructions buttons */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      soundManager.playClickUI();
                      setShowHowToPlay(true);
                    }}
                    className={`flex items-center gap-1.5 px-4 py-2 border rounded-full font-black text-xs md:text-sm transition active:scale-95 ${
                      isDarkMode
                        ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                        : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'
                    }`}
                  >
                    <Info className="w-3.5 h-3.5 text-yellow-500 font-bold" />
                    <span>Cách chơi & Quy tắc</span>
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playClickUI();
                      setView('custom_sentences');
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-pink-500/10 hover:bg-pink-500/20 border-2 border-pink-500/30 text-pink-500 hover:text-pink-600 rounded-full font-black text-xs md:text-sm transition active:scale-95"
                  >
                    <Settings className="w-3.5 h-3.5 text-pink-500" />
                    <span>Thiết Lập Câu Hỏi</span>
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playClickUI();
                      setView('leaderboard');
                    }}
                    className={`flex items-center gap-1.5 px-4 py-2 border rounded-full font-black text-xs md:text-sm transition active:scale-95 ${
                      isDarkMode
                        ? 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                        : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 text-yellow-500" />
                    <span>Xem Bảng Xếp Hạng</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Level Select Panel */}
              <div className="lg:col-span-5" id="level-select-card">
                <div className={`${isDarkMode ? 'bg-white/10 border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.3)]' : 'bg-white border-slate-200 shadow-xl'} backdrop-blur-md rounded-[24px] border-4 p-4 md:p-5 flex flex-col gap-4 relative overflow-hidden`}>
                  <div className="absolute -right-16 -top-16 w-32 h-32 bg-pink-500/15 rounded-full blur-2xl pointer-events-none" />
                  <div className="absolute -left-16 -bottom-16 w-32 h-32 bg-indigo-500/15 rounded-full blur-2xl pointer-events-none" />

                  <h3 className={`text-lg font-black tracking-wider border-b pb-2 flex items-center gap-2 ${isDarkMode ? 'text-white border-white/10' : 'text-slate-800 border-slate-200'}`}>
                    <BookOpen className="w-4.5 h-4.5 text-yellow-500" />
                    <span>CHỌN CHẾ ĐỘ CHƠI</span>
                  </h3>

                  <div className="flex flex-col gap-3">
                    {/* EASY BUTTON */}
                    <div 
                      onClick={() => handleStartGame('easy')}
                      className={`group cursor-pointer p-2.5 md:p-3 rounded-xl flex items-center justify-between transition-all duration-200 border-2 ${
                        isDarkMode 
                          ? 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-green-400' 
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-green-500/50 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-green-500 text-white rounded-lg flex items-center justify-center font-black border-2 border-green-300 shadow-md shrink-0">
                          <span>A</span>
                        </div>
                        <div>
                          <h4 className={`font-black text-sm group-hover:text-green-500 transition-colors ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Độ khó: DỄ</h4>
                          <p className={`text-[11px] ${isDarkMode ? 'text-indigo-200/70' : 'text-slate-500'}`}>Câu ngắn 4 - 6 từ, tốc độ bay chậm rãi</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:text-green-500 transition-colors" />
                    </div>

                    {/* MEDIUM BUTTON */}
                    <div 
                      onClick={() => handleStartGame('medium')}
                      className={`group cursor-pointer p-2.5 md:p-3 rounded-xl flex items-center justify-between transition-all duration-200 border-2 ${
                        isDarkMode 
                          ? 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-amber-400' 
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-amber-500/50 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-amber-500 text-black rounded-lg flex items-center justify-center font-black border-2 border-amber-300 shadow-md shrink-0">
                          <span>B</span>
                        </div>
                        <div>
                          <h4 className={`font-black text-sm group-hover:text-amber-500 transition-colors ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Độ khó: TRUNG BÌNH</h4>
                          <p className={`text-[11px] ${isDarkMode ? 'text-indigo-200/70' : 'text-slate-500'}`}>Câu thông dụng 7 - 9 từ, tốc độ bay vừa phải</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:text-amber-500 transition-colors" />
                    </div>

                    {/* HARD BUTTON */}
                    <div 
                      onClick={() => handleStartGame('hard')}
                      className={`group cursor-pointer p-2.5 md:p-3 rounded-xl flex items-center justify-between transition-all duration-200 border-2 ${
                        isDarkMode 
                          ? 'bg-white/5 hover:bg-white/10 border-white/10 hover:border-pink-400' 
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 hover:border-pink-500/50 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-pink-500 text-white rounded-lg flex items-center justify-center font-black border-2 border-pink-300 shadow-md shrink-0">
                          <span>C</span>
                        </div>
                        <div>
                          <h4 className={`font-black text-sm group-hover:text-pink-500 transition-colors ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>Độ khó: KHÓ</h4>
                          <p className={`text-[11px] ${isDarkMode ? 'text-indigo-200/70' : 'text-slate-500'}`}>Châm ngôn 10+ từ, chữ bay nhanh và xoay liên tục</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:text-pink-500 transition-colors" />
                    </div>

                    {/* QUICK MODE BUTTON */}
                    <div 
                      onClick={handleStartQuickMode}
                      className={`group cursor-pointer p-2.5 md:p-3 rounded-xl flex items-center justify-between transition-all duration-200 border-2 ${
                        isDarkMode 
                          ? 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 hover:from-amber-500/20 hover:to-orange-500/20 border-amber-500/30 hover:border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.1)] hover:shadow-[0_0_20px_rgba(245,158,11,0.2)]' 
                          : 'bg-gradient-to-r from-amber-50 to-orange-50 hover:from-amber-100 hover:to-orange-100 border-amber-300 hover:border-amber-500 shadow-sm hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-yellow-400 to-amber-500 text-slate-950 rounded-lg flex items-center justify-center font-black border-2 border-yellow-300 shadow-md shrink-0">
                          <Zap className="w-5 h-5 fill-current" />
                        </div>
                        <div>
                          <h4 className="font-black text-sm text-yellow-500 group-hover:text-yellow-600 transition-colors flex items-center gap-1.5">
                            Quick Mode: CHƠI NHANH ⚡
                          </h4>
                          <p className={`text-[11px] ${isDarkMode ? 'text-amber-200/70' : 'text-amber-600/90'}`}>5 câu hỏi ngẫu nhiên từ mọi độ khó, rèn phản xạ!</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-amber-500 group-hover:text-yellow-600 transition-colors" />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* VIEW: HOW TO PLAY MODAL */}
          {showHowToPlay && (
            <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`${isDarkMode ? 'bg-indigo-950 border-white/15 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-2xl'} border-4 rounded-[32px] p-6 max-w-md w-full text-left flex flex-col gap-5`}
                id="how-to-play-modal"
              >
                <div className={`flex items-center gap-2.5 border-b pb-3 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                  <Info className="w-5 h-5 text-yellow-500" />
                  <h3 className={`text-lg font-black tracking-wider italic ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>CÁCH CHƠI & LUẬT LỆ</h3>
                </div>

                <div className={`flex flex-col gap-4 text-sm font-medium ${isDarkMode ? 'text-indigo-150' : 'text-slate-600'}`}>
                  <div className="flex items-start gap-3">
                    <div className="bg-pink-600 border-2 border-pink-400 text-white w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">1</div>
                    <p>Nhìn nghĩa tiếng Việt được cung cấp và tìm cách sắp xếp lại câu tiếng Anh bay loạn xạ trong bể.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="bg-pink-600 border-2 border-pink-400 text-white w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">2</div>
                    <p>Click lần lượt các chữ cái theo thứ tự chính xác. Cảnh giác: từ bay sẽ né tránh khi chuột bạn di chuyển lại gần!</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="bg-pink-600 border-2 border-pink-400 text-white w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">3</div>
                    <p><strong className="text-yellow-500 font-bold">Click sai từ:</strong> Hệ thống sẽ phát âm thanh cảnh báo và <strong className="text-yellow-500 font-bold">cộng thêm 2.0 giây phạt</strong> trực tiếp vào đồng hồ bấm giờ.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="bg-pink-600 border-2 border-pink-400 text-white w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 mt-0.5">4</div>
                    <p>Sử dụng bổ trợ: <strong className="text-cyan-500 font-bold">Đóng băng 🧊</strong> để làm chậm từ bay hoặc <strong className="text-yellow-500 font-bold">Gợi ý 💡</strong> để tô màu từ tiếp theo cần chọn.</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    soundManager.playClickUI();
                    setShowHowToPlay(false);
                  }}
                  className="w-full py-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full text-black font-black text-base shadow-[0_10px_20px_rgba(245,158,11,0.3)] border-b-4 border-orange-700 active:translate-y-1 active:border-b-0 hover:scale-[1.02] transition-transform"
                >
                  Tôi đã sẵn sàng! Chơi thôi
                </button>
              </motion.div>
            </div>
          )}

          {/* VIEW: PLAYING */}
          {view === 'playing' && (
            <motion.div
              key="view-playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-2"
            >
              <div className="flex items-center justify-between mb-2 max-w-4xl mx-auto">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                  {isQuickMode ? '⚡ Quick Mode: ' : ''}Câu hỏi {currentSentenceIdx + 1} / {availableSentences.length}
                </span>
                <span className="text-xs text-pink-500 font-bold bg-pink-500/5 border border-pink-500/10 px-2 py-0.5 rounded-full">
                  {activeSentence.id.toUpperCase()}
                </span>
              </div>
              <GameCanvas
                sentence={activeSentence}
                onLevelComplete={handleLevelComplete}
                onQuit={handleGoToMenu}
              />
            </motion.div>
          )}

          {/* VIEW: COMPLETED */}
          {view === 'completed' && (
            <motion.div
              key="view-completed"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto py-4 grid md:grid-cols-12 gap-8 items-start"
            >
              {/* Left Side: Summary of performance */}
              <div className={`${isDarkMode ? 'bg-white/10 border-white/15' : 'bg-white border-slate-200 shadow-xl'} backdrop-blur-md rounded-[32px] border-4 p-6 flex flex-col gap-6`} id="completion-summary">
                <div className="text-center">
                  <div className="w-16 h-16 bg-yellow-400/10 border-2 border-yellow-400/30 text-yellow-400 rounded-full flex items-center justify-center mx-auto mb-3 animate-pulse">
                    <Award className="w-8 h-8" />
                  </div>
                  <h2 className={`text-2xl font-black tracking-wide italic ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>THÀNH CÔNG!</h2>
                  <span className={`text-sm font-black tracking-wider block mt-1 uppercase ${getAccuracyRating(completedAccuracy).color}`}>
                    {getAccuracyRating(completedAccuracy).label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className={`${isDarkMode ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'} p-4 rounded-2xl border text-center`}>
                    <Clock className="w-5 h-5 text-pink-400 mx-auto mb-1" />
                    <span className={`text-[10px] uppercase font-black block ${isDarkMode ? 'text-indigo-200/75' : 'text-slate-500'}`}>Thời gian</span>
                    <span className={`text-base font-mono font-black ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{formatTime(completedTime)}</span>
                  </div>
                  <div className={`${isDarkMode ? 'bg-black/25 border-white/10' : 'bg-slate-50 border-slate-200'} p-4 rounded-2xl border text-center`}>
                    <Target className="w-5 h-5 text-purple-400 mx-auto mb-1" />
                    <span className={`text-[10px] uppercase font-black block ${isDarkMode ? 'text-indigo-200/75' : 'text-slate-500'}`}>Độ chính xác</span>
                    <span className={`text-base font-mono font-black ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>{completedAccuracy}%</span>
                  </div>
                </div>

                <div className={`border-t pt-4 flex flex-col gap-2.5 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
                  <button
                    onClick={handleNextLevel}
                    className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full text-black font-black text-base shadow-[0_10px_20px_rgba(245,158,11,0.3)] border-b-4 border-orange-700 active:translate-y-1 active:border-b-0 transition-transform hover:scale-[1.02]"
                  >
                    <span>Câu tiếp theo</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={handleReplayLevel}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full font-black text-xs transition active:scale-95 uppercase tracking-wider border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/20 text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'}`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Chơi lại</span>
                    </button>
                    <button
                      onClick={handleGoToMenu}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-full font-black text-xs transition active:scale-95 uppercase tracking-wider border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/20 text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'}`}
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Trang chủ</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Side: Leaderboard panel for instant save & check */}
              <div className="md:col-span-7">
                <Leaderboard
                  isDarkMode={isDarkMode}
                  currentScore={{
                    time: completedTime,
                    accuracy: completedAccuracy,
                    sentenceId: activeSentence.id,
                    sentenceText: activeSentence.english,
                    difficulty: activeSentence.difficulty
                  }}
                  onSaveScore={() => {
                    // Refresh score logic handles automatically inside Leaderboard component
                  }}
                />
              </div>

            </motion.div>
          )}

          {/* VIEW: LEADERBOARD VIEW */}
          {view === 'leaderboard' && (
            <motion.div
              key="view-leaderboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-4"
            >
              <Leaderboard isDarkMode={isDarkMode} onClose={handleGoToMenu} />
            </motion.div>
          )}

          {/* VIEW: CUSTOM SENTENCES */}
          {view === 'custom_sentences' && (
            <motion.div
              key="view-custom-sentences"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="py-4"
            >
              <SentenceManager
                isDarkMode={isDarkMode}
                sentences={sentences}
                onSave={handleSaveSentences}
                onClose={handleGoToMenu}
              />
            </motion.div>
          )}

        </AnimatePresence>

      </main>

      {/* Footer */}
      <footer className={`relative z-10 w-full text-center py-2.5 md:py-3 border-t text-xs transition-colors duration-300 ${isDarkMode ? 'border-white/10 bg-indigo-950/20 text-indigo-200/50' : 'border-slate-200 bg-slate-50/50 text-slate-500 shadow-[0_-1px_3px_rgba(0,0,0,0.02)]'}`}>
        <p>
          © 2026 VniWordFly.{' '}
          <a
            href="https://www.vniteach.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-500 hover:text-emerald-600 font-bold transition duration-200 hover:underline"
          >
            https://www.vniteach.com
          </a>{' '}
          |{' '}
          <a
            href="https://www.facebook.com/thayduytinhoc"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-500 hover:text-emerald-600 font-bold transition duration-200 hover:underline"
          >
            Thầy Duy Tin Học
          </a>
        </p>
      </footer>

    </div>
  );
}
