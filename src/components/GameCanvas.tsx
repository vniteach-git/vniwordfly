import React, { useEffect, useRef, useState } from 'react';
import { FlyingWord, SparkParticle, Sentence } from '../types';
import { soundManager } from '../utils/SoundManager';
import { Snowflake, Lightbulb, CheckCircle2, AlertTriangle, ArrowRight, Sparkles, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GameCanvasProps {
  sentence: Sentence;
  onLevelComplete: (time: number, accuracy: number) => void;
  onQuit: () => void;
  isDarkMode?: boolean;
}

const VIBRANT_THEMES = [
  { bg: 'bg-yellow-400', text: 'text-black', border: 'border-yellow-200', color: '#facc15' },
  { bg: 'bg-pink-500', text: 'text-white', border: 'border-pink-300', color: '#ec4899' },
  { bg: 'bg-cyan-400', text: 'text-black', border: 'border-cyan-200', color: '#22d3ee' },
  { bg: 'bg-lime-400', text: 'text-black', border: 'border-lime-200', color: '#a3e635' },
  { bg: 'bg-orange-500', text: 'text-white', border: 'border-orange-300', color: '#f97316' },
  { bg: 'bg-purple-500', text: 'text-white', border: 'border-purple-300', color: '#a855f7' },
  { bg: 'bg-red-500', text: 'text-white', border: 'border-red-300', color: '#ef4444' },
];

const NEON_COLORS = VIBRANT_THEMES.map(t => t.color);

export default function GameCanvas({ sentence, onLevelComplete, onQuit, isDarkMode = true }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordsRef = useRef<FlyingWord[]>([]);
  const particlesRef = useRef<SparkParticle[]>([]);
  const animationFrameId = useRef<number | null>(null);

  // Game tracking state
  const [words, setWords] = useState<string[]>([]);
  const [clickedSequence, setClickedSequence] = useState<string[]>([]);
  const [nextExpectedWordIndex, setNextExpectedWordIndex] = useState(0);
  const [incorrectClicks, setIncorrectClicks] = useState(0);
  const [totalClicks, setTotalClicks] = useState(0);
  
  // Timers
  const [time, setTime] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(true);
  const startTimeRef = useRef<number>(Date.now());
  const pausedTimeOffsetRef = useRef<number>(0);

  // Powerups state
  const [isFrozen, setIsFrozen] = useState(false);
  const [freezeTimeLeft, setFreezeTimeLeft] = useState(0);
  const [isHintActive, setIsHintActive] = useState(false);
  const [hintTimeLeft, setHintTimeLeft] = useState(0);

  // Floaty penalty / bonus text state
  const [floatyTexts, setFloatyTexts] = useState<{ id: string; text: string; x: number; y: number; type: 'penalty' | 'bonus' }[]>([]);

  // Mouse position in arena for repulsion
  const mouseRef = useRef<{ x: number; y: number }>({ x: -1000, y: -1000 });

  // Size of the arena
  const [arenaSize, setArenaSize] = useState({ width: 800, height: 400 });

  // Show Hint Panel
  const [showExplanation, setShowExplanation] = useState(false);

  // Initialize Sentence Words
  useEffect(() => {
    const rawWords = sentence.english.split(' ');
    setWords(rawWords);
    setClickedSequence([]);
    setNextExpectedWordIndex(0);
    setIncorrectClicks(0);
    setTotalClicks(0);
    setTime(0);
    setIsGameRunning(true);
    setFloatyTexts([]);
    setIsFrozen(false);
    setIsHintActive(false);
    startTimeRef.current = Date.now();
    pausedTimeOffsetRef.current = 0;

    // Measure or estimate container dimensions
    let width = 800;
    let height = 400;
    if (containerRef.current) {
      width = containerRef.current.clientWidth || 800;
      height = containerRef.current.clientHeight || 400;
    }
    setArenaSize({ width, height });

    // Generate flying words
    const initialWords: FlyingWord[] = rawWords.map((word, idx) => {
      // Estimate width based on text length
      const estWidth = word.length * 8 + 36;
      const estHeight = 34;
      
      // Distribute randomly with plenty of margin from boundaries
      const x = Math.random() * (width - estWidth - 40) + 20;
      const y = Math.random() * (height - estHeight - 40) + 20;

      // Random velocities
      const vx = (Math.random() - 0.5) * 4.5;
      const vy = (Math.random() - 0.5) * 4.5;

      return {
        id: `word-${idx}-${Math.random().toString(36).substr(2, 5)}`,
        text: word,
        correctIndex: idx,
        x,
        y,
        vx: vx === 0 ? 1.5 : vx,
        vy: vy === 0 ? 1.5 : vy,
        width: estWidth,
        height: estHeight,
        angle: (Math.random() - 0.5) * 0.4,
        vAngle: (Math.random() - 0.5) * 0.025,
        color: NEON_COLORS[idx % NEON_COLORS.length],
        isClicked: false,
        scale: 1,
      };
    });

    wordsRef.current = initialWords;
    particlesRef.current = [];

    // Sound chime on game start
    soundManager.playClickUI();
  }, [sentence]);

  // Handle Resize of game container
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        setArenaSize({ width, height });
      }
    };

    window.addEventListener('resize', handleResize);
    // Trigger initial check
    setTimeout(handleResize, 100);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Timer Interval
  useEffect(() => {
    if (!isGameRunning) return;

    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current + pausedTimeOffsetRef.current) / 1000;
      setTime(elapsed);
    }, 40); // 25 times per second for smooth timer rendering

    return () => clearInterval(interval);
  }, [isGameRunning]);

  // Power-up countdown timers
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isFrozen && freezeTimeLeft > 0) {
      timer = setTimeout(() => {
        setFreezeTimeLeft(prev => {
          if (prev <= 1) {
            setIsFrozen(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [isFrozen, freezeTimeLeft]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isHintActive && hintTimeLeft > 0) {
      timer = setTimeout(() => {
        setHintTimeLeft(prev => {
          if (prev <= 1) {
            setIsHintActive(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearTimeout(timer);
  }, [isHintActive, hintTimeLeft]);

  // Physics & Particle Loop
  useEffect(() => {
    const updatePhysics = () => {
      const currentWords = wordsRef.current;
      const particles = particlesRef.current;
      const mouse = mouseRef.current;
      const { width, height } = arenaSize;

      // 1. Update Flying Words Physics
      currentWords.forEach((word) => {
        if (word.isClicked) return;

        // Apply Ice Freeze Slowdown
        const speedMultiplier = isFrozen ? 0.15 : 1.0;

        let nextX = word.x + word.vx * speedMultiplier;
        let nextY = word.y + word.vy * speedMultiplier;

        // Bounce off left/right walls
        if (nextX < 0) {
          nextX = 0;
          word.vx = -word.vx * 0.98;
          word.vAngle += (Math.random() - 0.5) * 0.01; // nudge rotation on collision
        } else if (nextX + word.width > width) {
          nextX = width - word.width;
          word.vx = -word.vx * 0.98;
          word.vAngle += (Math.random() - 0.5) * 0.01;
        }

        // Bounce off top/bottom walls
        if (nextY < 0) {
          nextY = 0;
          word.vy = -word.vy * 0.98;
          word.vAngle += (Math.random() - 0.5) * 0.01;
        } else if (nextY + word.height > height) {
          nextY = height - word.height;
          word.vy = -word.vy * 0.98;
          word.vAngle += (Math.random() - 0.5) * 0.01;
        }

        // Check if mouse is directly inside the word's bounding box
        const isMouseInside = 
          mouse.x >= nextX && 
          mouse.x <= nextX + word.width && 
          mouse.y >= nextY && 
          mouse.y <= nextY + word.height;

        if (isMouseInside) {
          // Hover state: scale up and slow down to near stop so click is 100% reliable
          word.scale = 1.15;
          // Apply a damping force to rapidly stop the word
          word.vx *= 0.82;
          word.vy *= 0.82;
        } else {
          // Normal state: reset scale to 1.0 (unless ice freeze or something else changes it)
          word.scale = 1.0;

          // Mouse Repulsion (only active if mouse is NOT inside, with a slightly more playful radius)
          const wordCenterX = nextX + word.width / 2;
          const wordCenterY = nextY + word.height / 2;
          const dx = wordCenterX - mouse.x;
          const dy = wordCenterY - mouse.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 85 && distance > 0) {
            // Push words away from mouse pointer
            const force = (85 - distance) / 85 * 0.45;
            word.vx += (dx / distance) * force;
            word.vy += (dy / distance) * force;
          }
        }

        // Speed limiting to prevent words flying off into orbit
        const speed = Math.sqrt(word.vx * word.vx + word.vy * word.vy);
        const maxAllowedSpeed = isFrozen ? 1.0 : 4.5;
        if (speed > maxAllowedSpeed) {
          word.vx = (word.vx / speed) * maxAllowedSpeed;
          word.vy = (word.vy / speed) * maxAllowedSpeed;
        }

        // Apply positions
        word.x = nextX;
        word.y = nextY;
        word.angle += word.vAngle * speedMultiplier;

        // Sync with DOM directly for butter-smooth performance
        const element = document.getElementById(word.id);
        if (element) {
          element.style.transform = `translate3d(${word.x}px, ${word.y}px, 0) rotate(${word.angle}rad) scale(${word.scale})`;
        }
      });

      // 2. Update and Draw Sparks in Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Update particles
          particlesRef.current = particles.filter((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.08; // subtle gravity
            p.life -= 1;
            p.alpha = p.life / p.maxLife;

            // Draw particle with glow
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.shadowBlur = 8;
            ctx.shadowColor = p.color;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            return p.life > 0;
          });
        }
      }

      animationFrameId.current = requestAnimationFrame(updatePhysics);
    };

    if (isGameRunning) {
      animationFrameId.current = requestAnimationFrame(updatePhysics);
    }

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [arenaSize, isGameRunning, isFrozen]);

  // Spawn Particle Burst
  const spawnBurst = (x: number, y: number, color: string) => {
    const newParticles: SparkParticle[] = [];
    const count = 20 + Math.floor(Math.random() * 10);

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 4.5;
      const maxLife = 30 + Math.floor(Math.random() * 20);

      newParticles.push({
        id: `particle-${Date.now()}-${i}-${Math.random()}`,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 1.5 + Math.random() * 3,
        color,
        alpha: 1.0,
        life: maxLife,
        maxLife,
      });
    }

    particlesRef.current = [...particlesRef.current, ...newParticles];
  };

  // Trigger floaty floating text alerts (+2s, Excellent!)
  const spawnFloatyText = (text: string, x: number, y: number, type: 'penalty' | 'bonus') => {
    const id = `floaty-${Date.now()}-${Math.random()}`;
    setFloatyTexts(prev => [...prev, { id, text, x, y, type }]);

    // Remove after 1.5 seconds
    setTimeout(() => {
      setFloatyTexts(prev => prev.filter(item => item.id !== id));
    }, 1500);
  };

  // Handle Hover Effects (reduce speed on hover for easier clicks, and add scale nudge)
  const handleWordMouseEnter = (wordId: string) => {
    wordsRef.current = wordsRef.current.map(w => {
      if (w.id === wordId) {
        return {
          ...w,
          scale: 1.12,
          vx: w.vx * 0.4, // Slow down when hovered to make it easier to hit
          vy: w.vy * 0.4
        };
      }
      return w;
    });
  };

  const handleWordMouseLeave = (wordId: string) => {
    wordsRef.current = wordsRef.current.map(w => {
      if (w.id === wordId) {
        return {
          ...w,
          scale: 1.0,
          vx: w.vx * 2.5, // Return to original speed
          vy: w.vy * 2.5
        };
      }
      return w;
    });
  };

  // Track Mouse Movement in Arena
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouseRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseLeaveArena = () => {
    // Hide mouse from repulsion logic when cursor leaves
    mouseRef.current = { x: -1000, y: -1000 };
  };

  // Unified click processor for flying words
  const processWordClick = (clickedWord: FlyingWord, clickX: number, clickY: number) => {
    if (clickedWord.isClicked || !isGameRunning) return;

    setTotalClicks(prev => prev + 1);

    // Get the expected word at the current index
    const expectedWord = words[nextExpectedWordIndex];
    
    // Normalize words for safe matching
    const cleanClicked = clickedWord.text.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").toLowerCase();
    const cleanExpected = expectedWord.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").toLowerCase();

    if (cleanClicked === cleanExpected) {
      // CORRECT CLICK!
      soundManager.playClickCorrect(nextExpectedWordIndex, words.length);
      spawnBurst(clickX, clickY, clickedWord.color);
      spawnFloatyText('Chính xác! ✨', clickX, clickY - 20, 'bonus');

      // Update State of this clicked word
      wordsRef.current = wordsRef.current.map((w) => {
        if (w.id === clickedWord.id) {
          return { ...w, isClicked: true };
        }
        return w;
      });

      const nextSequence = [...clickedSequence, clickedWord.text];
      setClickedSequence(nextSequence);
      
      const nextIdx = nextExpectedWordIndex + 1;
      setNextExpectedWordIndex(nextIdx);

      // Check if complete!
      if (nextIdx === words.length) {
        // VICTORY!
        setIsGameRunning(false);
        soundManager.playVictory();
        
        // Calculate accuracy
        const total = totalClicks + 1; // including this last correct click
        const accuracy = Math.round((words.length / total) * 100);

        // Calculate final elapsed time
        const finalTime = (Date.now() - startTimeRef.current + pausedTimeOffsetRef.current) / 1000;

        setTimeout(() => {
          onLevelComplete(finalTime, accuracy);
        }, 1200);
      }
    } else {
      // INCORRECT CLICK!
      soundManager.playClickIncorrect();
      setIncorrectClicks(prev => prev + 1);
      
      // Trigger a visual screen shake or block shake
      const arenaNode = containerRef.current;
      if (arenaNode) {
        arenaNode.classList.add('animate-shake');
        setTimeout(() => arenaNode.classList.remove('animate-shake'), 400);
      }

      // 2 seconds penalty added to the clock
      pausedTimeOffsetRef.current += 2000; // 2 seconds in ms
      spawnFloatyText('+2.0s Phạt ⚠️', clickX, clickY - 20, 'penalty');

      // Spawn red particles at failure point
      spawnBurst(clickX, clickY, '#ef4444');
    }
  };

  // Direct click on the word element
  const handleWordClick = (clickedWord: FlyingWord, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid double triggering on the background container
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    processWordClick(clickedWord, clickX, clickY);
  };

  // Generous proximity clicking on the arena background
  const handleArenaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || !isGameRunning) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Find the nearest active (unclicked) word
    let bestWord: FlyingWord | null = null;
    let minDistance = Infinity;

    wordsRef.current.forEach((w) => {
      if (w.isClicked) return;

      const wordCenterX = w.x + w.width / 2;
      const wordCenterY = w.y + w.height / 2;
      const dx = clickX - wordCenterX;
      const dy = clickY - wordCenterY;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // We allow a very generous collision box around each word:
      // either center distance is under 90px,
      // OR the click is within its actual bounding box expanded by 40px left/right and 35px top/bottom.
      const marginX = 40;
      const marginY = 35;
      const isWithinExpandedBox = 
        clickX >= w.x - marginX && 
        clickX <= w.x + w.width + marginX && 
        clickY >= w.y - marginY && 
        clickY <= w.y + w.height + marginY;

      if (distance < 90 || isWithinExpandedBox) {
        if (distance < minDistance) {
          minDistance = distance;
          bestWord = w;
        }
      }
    });

    if (bestWord) {
      processWordClick(bestWord, clickX, clickY);
    }
  };

  // Power Up Action: Ice Freeze 🧊
  const handleTriggerFreeze = () => {
    if (isFrozen || !isGameRunning) return;
    setIsFrozen(true);
    setFreezeTimeLeft(4); // 4 seconds of ice freeze duration
    soundManager.playClickUI();
    
    // Play cool chime sweep
    try {
      soundManager.playClickCorrect(8, 10);
    } catch(e) {}
  };

  // Power Up Action: Sentence Hint 💡
  const handleTriggerHint = () => {
    if (isHintActive || !isGameRunning) return;
    setIsHintActive(true);
    setHintTimeLeft(3); // 3 seconds of highlight duration
    soundManager.playClickUI();
  };

  // Format dynamic timer display
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  // Find the word that is expected next
  const expectedNextWord = words[nextExpectedWordIndex];

  return (
    <div className="flex flex-col gap-3 md:gap-4 w-full max-w-4xl mx-auto" id="game-playground">
      
      {/* Top dashboard panel */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3 mb-1">
        
        {/* Left: Stats block */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Level Block */}
          <div className="bg-pink-600 px-3 py-1 rounded-full border-2 border-pink-400 shadow-[0_0_12px_rgba(219,39,119,0.4)] flex flex-col items-center min-w-[70px]">
            <span className="text-[9px] uppercase font-black tracking-widest block opacity-75 text-white leading-none mb-0.5">Tiến Trình</span>
            <span className="text-sm font-black text-white leading-none">{nextExpectedWordIndex} / {words.length}</span>
          </div>
          {/* Score/Mistake Block */}
          <div className={`px-3 py-1 rounded-full border-2 flex flex-col items-center min-w-[70px] ${isDarkMode ? 'bg-indigo-800 border-indigo-400' : 'bg-slate-200 border-slate-300 shadow-sm'}`}>
            <span className={`text-[9px] uppercase font-black tracking-widest block leading-none mb-0.5 ${isDarkMode ? 'text-indigo-200 opacity-75' : 'text-slate-500'}`}>Lỗi Click</span>
            <span className={`text-sm font-black leading-none ${isDarkMode ? 'text-yellow-400' : 'text-rose-600'}`}>{incorrectClicks}</span>
          </div>
        </div>

        {/* Center: Target translation display card */}
        <div className={`flex-1 border py-1.5 px-4 rounded-xl shadow-md text-center flex flex-col justify-center min-w-0 ${isDarkMode ? 'bg-gradient-to-r from-indigo-950/80 to-purple-950/80 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800 shadow-sm'}`}>
          <span className={`text-[9px] font-bold uppercase tracking-widest block leading-none mb-0.5 ${isDarkMode ? 'text-yellow-400' : 'text-indigo-600'}`}>Dịch Nghĩa Tiếng Việt</span>
          <p className={`text-sm md:text-base font-black tracking-wide leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            "{sentence.vietnamese}"
          </p>
        </div>

        {/* Right: Timer & actions */}
        <div className="flex items-center gap-2 shrink-0 justify-between md:justify-end">
          {/* Time block */}
          <div className="bg-cyan-600 px-3.5 py-1 rounded-full border-2 border-cyan-400 shadow-[0_0_12px_rgba(8,145,178,0.4)] flex flex-col items-center min-w-[80px]">
            <span className="text-[9px] uppercase font-black tracking-widest block opacity-75 text-white leading-none mb-0.5">Thời Gian</span>
            <span className="text-sm font-black font-mono text-white leading-none">{formatTimer(time)}</span>
          </div>

          <button
            onClick={() => setShowExplanation(prev => !prev)}
            className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all active:scale-95 ${isDarkMode ? 'bg-white/10 border-white/20 text-white hover:bg-white/20' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm'}`}
            title="Xem giải thích ngữ pháp"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          
          <button
            onClick={onQuit}
            className={`px-3 py-1 rounded-full font-black text-xs uppercase tracking-wider transition-all active:scale-95 border ${isDarkMode ? 'bg-indigo-900/40 hover:bg-indigo-900 border-white/15 text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 hover:text-slate-950 shadow-sm'}`}
          >
            Thoát
          </button>
        </div>

      </div>

      {/* Interactive Physics Arena (Bể Chữ Bay) */}
      <div 
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeaveArena}
        onClick={handleArenaClick}
        className={`relative w-full h-[320px] md:h-[350px] rounded-[24px] md:rounded-[32px] border-4 overflow-hidden cursor-pointer transition-colors duration-300 shadow-2xl ${
          isFrozen 
            ? 'border-cyan-400 shadow-[inset_0_0_40px_rgba(6,182,212,0.35),_0_0_20px_rgba(6,182,212,0.3)]' 
            : isDarkMode ? 'bg-indigo-950 border-white/10' : 'bg-white border-slate-200'
        }`}
        id="game-arena-box"
        style={{
          backgroundImage: `radial-gradient(circle, ${isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)'} 1px, transparent 1px)`,
          backgroundSize: '30px 30px',
        }}
      >
        {/* Spark Canvas Overlay */}
        <canvas 
          ref={canvasRef}
          width={arenaSize.width}
          height={arenaSize.height}
          className="absolute inset-0 pointer-events-none z-10"
        />

        {/* Ice Freeze visual overlay screen overlay */}
        <AnimatePresence>
          {isFrozen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.18 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-cyan-500 pointer-events-none z-0"
              style={{ mixBlendMode: 'color-dodge' }}
            />
          )}
        </AnimatePresence>

        {/* Ice Freeze freeze vignette border */}
        {isFrozen && (
          <div className="absolute inset-0 border-4 border-cyan-400/40 pointer-events-none z-20 rounded-2xl animate-pulse shadow-[inset_0_0_25px_rgba(34,211,238,0.25)]" />
        )}

        {/* Floating text alerts (+2s, Correct) */}
        {floatyTexts.map((txt) => (
          <motion.div
            key={txt.id}
            initial={{ opacity: 1, y: txt.y, x: txt.x - 40 }}
            animate={{ opacity: 0, y: txt.y - 65 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
            className={`absolute z-30 pointer-events-none font-mono font-black text-sm px-2.5 py-1 rounded bg-slate-950/80 border shadow-md ${
              txt.type === 'penalty' 
                ? 'text-red-400 border-red-500/30' 
                : 'text-green-400 border-green-500/30'
            }`}
          >
            {txt.text}
          </motion.div>
        ))}

        {/* Power Up HUD */}
        <div className="absolute top-3 right-3 flex items-center gap-2.5 z-20">
          {/* Freeze Powerup Button */}
          <button
            onClick={handleTriggerFreeze}
            disabled={isFrozen || !isGameRunning}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition border transform active:scale-95 ${
              isFrozen
                ? 'bg-cyan-500/20 text-cyan-400 border-cyan-400/50'
                : 'bg-slate-900/90 text-cyan-300 border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-950/40 hover:shadow-[0_0_10px_rgba(6,182,212,0.25)]'
            }`}
          >
            <Snowflake className={`w-3.5 h-3.5 ${isFrozen ? 'animate-spin' : ''}`} />
            <span>{isFrozen ? `Đóng Băng (${freezeTimeLeft}s)` : 'ĐÓNG BẰNG 🧊'}</span>
          </button>

          {/* Hint Powerup Button */}
          <button
            onClick={handleTriggerHint}
            disabled={isHintActive || !isGameRunning}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition border transform active:scale-95 ${
              isHintActive
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                : 'bg-slate-900/90 text-amber-300 border-amber-500/30 hover:border-amber-400 hover:bg-amber-950/40 hover:shadow-[0_0_10px_rgba(245,158,11,0.25)]'
            }`}
          >
            <Lightbulb className={`w-3.5 h-3.5 ${isHintActive ? 'animate-pulse' : ''}`} />
            <span>{isHintActive ? `Gợi Ý (${hintTimeLeft}s)` : 'GỢI Ý 💡'}</span>
          </button>
        </div>

        {/* Active instructions inside empty arena */}
        {nextExpectedWordIndex === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0 px-6 text-center select-none opacity-45">
            <Sparkles className="w-8 h-8 text-pink-500 animate-pulse mb-2" />
            <p className={`text-sm font-bold max-w-sm ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              Click vào chữ đầu tiên của câu để bắt đầu tính giờ! Chữ sẽ di chuyển và né tránh khi bạn di chuyển chuột đến gần.
            </p>
          </div>
        )}

        {/* Render Flying Word Buttons */}
        {wordsRef.current.map((w) => {
          if (w.isClicked) return null;

          // Check if this word is highlighted by a "Hint" powerup
          const isNextTarget = w.correctIndex === nextExpectedWordIndex;
          const shouldHighlight = isHintActive && isNextTarget;
          const theme = VIBRANT_THEMES[w.correctIndex % VIBRANT_THEMES.length];

          return (
            <div
              key={w.id}
              id={w.id}
              onMouseEnter={() => handleWordMouseEnter(w.id)}
              onMouseLeave={() => handleWordMouseLeave(w.id)}
              onClick={(e) => handleWordClick(w, e)}
              className={`absolute select-none px-4 py-1.5 md:px-5 md:py-2 rounded-full border-2 font-black text-sm md:text-base shadow-lg cursor-pointer transition-all z-20 ${
                shouldHighlight
                  ? 'bg-amber-400 text-slate-950 border-amber-200 scale-110 shadow-[0_0_15px_rgba(245,158,11,0.8)] animate-bounce font-black'
                  : `${theme.bg} ${theme.text} ${theme.border} hover:scale-110`
              }`}
              style={{
                boxShadow: shouldHighlight 
                  ? '0 0 20px rgba(245, 158, 11, 0.8)' 
                  : `0 10px 20px rgba(0,0,0,0.3), 0 0 15px ${theme.color}40`,
                willChange: 'transform',
                transformOrigin: 'center center',
                cursor: 'pointer',
                transform: `translate3d(${w.x}px, ${w.y}px, 0) rotate(${w.angle}rad) scale(${w.scale})`,
              }}
            >
              {w.text}
            </div>
          );
        })}
      </div>

      {/* Grammar explanations card when opened */}
      <AnimatePresence>
        {showExplanation && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`backdrop-blur-md border rounded-2xl p-3 text-xs flex flex-col gap-1 overflow-hidden shadow-inner ${isDarkMode ? 'bg-white/10 border-white/20 text-indigo-100' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
          >
            <div className={`flex items-center gap-1.5 font-bold uppercase tracking-wider ${isDarkMode ? 'text-yellow-400' : 'text-indigo-600'}`}>
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Gợi ý Ngữ pháp & Cấu trúc</span>
            </div>
            <p className="leading-relaxed">
              {sentence.hint || 'Sắp xếp các từ tiếng Anh theo đúng trật tự cú pháp thông thường (Chủ ngữ + Động từ + Tân ngữ...).'}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Area: Sentence Construction Workspace */}
      <div className={`mt-4 h-20 md:h-24 rounded-2xl md:rounded-[24px] border-2 border-dashed p-3 flex items-center justify-center gap-3 overflow-x-auto ${isDarkMode ? 'bg-white/5 border-white/20' : 'bg-slate-50 border-slate-200 shadow-inner'}`}>
        {words.map((targetWord, idx) => {
          const isFilled = idx < clickedSequence.length;
          const wordText = isFilled ? clickedSequence[idx] : '';

          return isFilled ? (
            <div 
              key={`tray-slot-${idx}`}
              className={`px-4 py-1.5 font-black text-sm md:text-base rounded-xl shadow-md transform scale-105 flex-shrink-0 ${isDarkMode ? 'bg-white text-indigo-950' : 'bg-slate-800 text-white'}`}
            >
              <motion.span
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
              >
                {wordText}
              </motion.span>
            </div>
          ) : (
            <div 
              key={`tray-slot-${idx}`}
              className={`w-16 h-1.5 rounded-full flex-shrink-0 ${isDarkMode ? 'bg-white/10' : 'bg-slate-300'}`}
            />
          );
        })}
      </div>

    </div>
  );
}
