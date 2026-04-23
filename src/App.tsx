/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const TRACKS = [
  { id: 1, title: 'NEON HORIZON // SEQ_01', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'CYBERNETIC SUNSET // SEQ_02', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'DIGITAL DRIFT // SEQ_03', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [staticNoiseOn, setStaticNoiseOn] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  // Focus board to capture keys
  useEffect(() => {
    if (boardRef.current) {
      boardRef.current.focus();
    }
  }, []);

  // Random glitch effect
  useEffect(() => {
    const glitchInterval = setInterval(() => {
      if (Math.random() > 0.8) {
        setStaticNoiseOn(true);
        setTimeout(() => setStaticNoiseOn(false), 150 + Math.random() * 200);
      }
    }, 3000);
    return () => clearInterval(glitchInterval);
  }, []);

  // --- Music Player Logic ---
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio(TRACKS[currentTrackIndex].url);
      audioRef.current.loop = false;
      audioRef.current.addEventListener('timeupdate', () => {
        if (audioRef.current) {
          setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100);
        }
      });
      audioRef.current.addEventListener('ended', handleNextTrack);
    } else {
      audioRef.current.src = TRACKS[currentTrackIndex].url;
    }

    audioRef.current.volume = isMuted ? 0 : volume;

    if (isPlaying) {
      audioRef.current.play().catch((e) => console.log('Audio play failed:', e));
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch((e) => {
          console.log('Audio play failed:', e);
          setIsPlaying(false);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying]);

  const handlePlayPause = () => setIsPlaying(!isPlaying);
  
  const handleNextTrack = useCallback(() => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  }, []);
  
  const handlePrevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const toggleMute = () => setIsMuted(!isMuted);

  // --- Game Logic ---
  const generateFood = useCallback((currentSnake: { x: number; y: number }[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setFood(generateFood(INITIAL_SNAKE));
    if (boardRef.current) boardRef.current.focus();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd'].includes(e.key)) {
        e.preventDefault(); // Prevent scrolling
      }

      if (gameOver) {
        if (e.key === 'Enter' || e.key === ' ') resetGame();
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (direction.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (direction.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (direction.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (direction.x !== -1) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
        case 'p':
        case 'P':
          setIsPaused(p => !p);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameOver]);


  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };

        // Check Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          handleGameOver();
          return prevSnake;
        }

        // Check Self Collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          handleGameOver();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => {
            const newScore = s + 10;
            if (newScore > highScore) setHighScore(newScore);
            return newScore;
          });
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - Math.floor(score / 50) * 10);
    gameLoopRef.current = setTimeout(moveSnake, speed);

    return () => {
      if (gameLoopRef.current) clearTimeout(gameLoopRef.current);
    };
  }, [snake, direction, gameOver, isPaused, food, generateFood, score, highScore]);

  const handleGameOver = () => {
    setGameOver(true);
    // Force a glitch on game over
    setStaticNoiseOn(true);
    setTimeout(() => setStaticNoiseOn(false), 500);
    
    if (score > highScore) {
      setHighScore(score);
    }
  };

  return (
    <div className="h-screen w-full flex flex-col bg-[#000] text-[#0ff] font-terminal relative overflow-hidden">
      
      {/* Visual Glitch Overlays */}
      <div className="scanlines" />
      <div className="crt-flicker" />
      {staticNoiseOn && (
        <div className="absolute inset-0 z-50 pointer-events-none mix-blend-screen opacity-30 bg-repeat bg-center" style={{ backgroundImage: 'url("https://upload.wikimedia.org/wikipedia/commons/3/36/Television_static.gif")', opacity: 0.2 }} />
      )}

      {/* Header */}
      <header className="px-4 py-4 md:px-8 border-b-4 border-[#f0f] border-dashed flex justify-between items-end shrink-0 bg-transparent z-10">
        <div>
          <h1 className="font-pixel text-sm md:text-xl glitch text-white" data-text="SYS.CORRUPTION.PROTOCOL">
            SYS.CORRUPTION.PROTOCOL
          </h1>
          <span className="text-[#f0f] text-xs font-pixel animate-pulse tracking-widest mt-2 block">
            STATUS: {isPlaying ? 'ACTIVE_LINK' : 'AWAITING_INPUT'}
          </span>
        </div>
        
        <div className="hidden md:flex flex-col items-end font-pixel text-[10px] md:text-xs gap-2 leading-none">
          <div className="text-[#0ff]">
            DATA_YIELD: <span className="text-black bg-[#0ff] px-1">{score.toString().padStart(4, '0')}</span>
          </div>
          <div className="text-gray-400">
            PEAK_YIELD: <span className="text-black bg-[#f0f] px-1">{highScore.toString().padStart(4, '0')}</span>
          </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 flex flex-col items-center justify-center z-10 w-full relative">
        
        {/* Mobile scores */}
        <div className="md:hidden flex justify-between w-full px-4 mb-4 font-pixel text-[10px]">
          <div>
            YIELD: <span className="text-[#f0f]">{score}</span>
          </div>
          <div>
            PEAK: <span className="text-[#fff]">{highScore}</span>
          </div>
        </div>

        <div className="glitch-block">
          <div 
            ref={boardRef}
            className="grid bg-[#000] border-4 border-[#0ff] outline-none shadow-[8px_8px_0_#f0f] relative"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: 'min(90vw, 500px)',
              height: 'min(90vw, 500px)',
              padding: '2px'
            }}
            tabIndex={0}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              
              const isSnakeHead = snake[0].x === x && snake[0].y === y;
              const isSnakeBody = snake.some((segment, idx) => idx !== 0 && segment.x === x && segment.y === y);
              const isFood = food.x === x && food.y === y;

              let cellClasses = 'w-full h-full ';
              if (isSnakeHead) {
                cellClasses += 'bg-[#0ff] z-10';
              } else if (isSnakeBody) {
                cellClasses += 'bg-[#0ff]/40 border border-[#0ff]/80';
              } else if (isFood) {
                cellClasses += 'bg-[#f0f] animate-pulse shadow-[0_0_8px_#f0f] border border-white';
              } else {
                // Grid pattern
                cellClasses += 'border-b border-r border-[#111]';
              }

              return (
                <div key={i} className="flex flex-col items-center justify-center overflow-hidden">
                  <div className={cellClasses} />
                </div>
              );
            })}

            {/* Overlays */}
            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center p-4 text-center z-20 border-[6px] border-[#f0f]">
                <h2 className="text-xl md:text-2xl font-pixel text-[#f0f] mb-4 text-center glitch" data-text="CRITICAL FAILURE">
                  CRITICAL FAILURE
                </h2>
                <p className="font-terminal text-[#0ff] mb-8 text-lg">NEURAL LINK SEVERED. DATA CLUSTER LOST.</p>
                <div className="mb-8 font-pixel text-xs text-white">YIELD RECOVERED: {score}</div>
                <button 
                  onClick={resetGame}
                  className="cmd-btn p-4 border border-[#0ff] uppercase tracking-widest text-sm"
                >
                  [ REBOOT_SYSTEM ]
                </button>
              </div>
            )}

            {isPaused && !gameOver && (
              <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-20">
                <h2 className="text-2xl font-pixel text-[#0ff] tracking-widest bg-black px-4 py-2 border-2 border-[#f0f] animate-pulse">
                  SYS.PAUSED
                </h2>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Music Player Bar - Bottom */}
      <footer className="border-t-4 border-[#0ff] border-double bg-[#000] p-4 md:p-6 z-20 shrink-0 select-none">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          
          {/* Info */}
          <div className="flex flex-col w-full md:w-1/3">
            <span className="text-[10px] md:text-xs font-pixel text-[#f0f] mb-2 uppercase break-all">
              &gt; SYS.AUDIO_LINK
            </span>
            <span className="font-terminal text-lg md:text-xl truncate text-white w-full border-b border-[#333] pb-1">
              {TRACKS[currentTrackIndex].title}
            </span>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center w-full md:w-1/3 gap-4">
            <div className="flex items-center gap-6 font-pixel text-xl">
              <button onClick={handlePrevTrack} className="cmd-btn p-2 text-sm text-[#f0f] border border-[#f0f]">
                &lt;&lt;
              </button>
              
              <button 
                onClick={handlePlayPause} 
                className="cmd-btn p-3 px-6 text-sm text-black bg-[#0ff] border-2 border-[#000] outline outline-2 outline-[#0ff] shadow-[4px_4px_0_#f0f]"
              >
                {isPlaying ? 'PAUSE' : 'PLAY'}
              </button>
              
              <button onClick={handleNextTrack} className="cmd-btn p-2 text-sm text-[#f0f] border border-[#f0f]">
                &gt;&gt;
              </button>
            </div>
            
            {/* Progress */}
            <div className="w-full h-3 border border-[#0ff] bg-black p-0.5 mt-2">
              <div 
                className="h-full bg-[#f0f] transition-all duration-300 relative overflow-hidden"
                style={{ width: `${progress}%` }}
              >
                 {isPlaying && (
                   <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI4IiBmaWxsPSJyZ2JhKDI1NSwyNTUsMjU1LDAuMikiLz4KPC9zdmc+')] opacity-50"></div>
                 )}
              </div>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center justify-end w-full md:w-1/3 gap-4">
            <button onClick={toggleMute} className="font-pixel text-[10px] sm:text-xs text-[#0ff] hover:text-[#f0f] transition-colors">
              [ {isMuted || volume === 0 ? 'MUTE' : 'VOL'} ]
            </button>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 h-2 bg-black border border-[#f0f] outline-none appearance-none cursor-pointer"
              style={{
                 accentColor: '#0ff'
              }}
            />
          </div>

        </div>
      </footer>
    </div>
  );
}


