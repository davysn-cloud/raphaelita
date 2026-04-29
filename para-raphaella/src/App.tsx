import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'motion/react';
import { Heart, Volume2, VolumeX, Music } from 'lucide-react';

const FONTS = [
  'Caveat, cursive',
  'Dancing Script, cursive',
  'Great Vibes, cursive',
  'Indie Flower, cursive',
  'Pacifico, cursive',
];

const CAT_IMAGES = {
  default: '/cat-default.png',
  open: '/cat-open.png',
  happy: '/cat-happy.png'
};

// Web Audio API simple music box
class MusicBox {
  ctx: AudioContext | null = null;
  isPlaying = false;
  timerId: number | null = null;
  notes = [
    52, 55, 59, 64, 59, 55, // C E G C G E
    53, 57, 60, 65, 60, 57, // F A C F C A
    50, 55, 59, 62, 59, 55, // G B D G D B
    52, 55, 60, 64, 60, 55, // C E G C G E
  ];
  step = 0;

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }

  playNote(midiNote: number) {
    if (!this.ctx) return;
    const freq = 440 * Math.pow(2, (midiNote - 69) / 12);
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.5);
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.start();
    osc.stop(this.ctx.currentTime + 1.5);
  }

  start() {
    this.init();
    if (this.ctx?.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.isPlaying) return;
    this.isPlaying = true;
    
    const loop = () => {
      if (!this.isPlaying) return;
      this.playNote(this.notes[this.step % this.notes.length]);
      this.step++;
      this.timerId = window.setTimeout(loop, 400);
    };
    loop();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) clearTimeout(this.timerId);
  }

  toggle() {
    if (this.isPlaying) this.stop();
    else this.start();
    return this.isPlaying;
  }
}

const musicBox = new MusicBox();

interface FlyingItem {
  id: number;
  x: number;
  y: number;
  font?: string;
  type: 'text' | 'heart';
}

const Kibble = ({ id, onFeed, catMouthRef, setCatState, notifyInteraction }: any) => {
  const isOverRef = useRef(false);

  const handleDragStart = () => {
    notifyInteraction();
  };

  const handleDrag = (_: any, info: PanInfo) => {
    if (!catMouthRef.current) return;
    const rect = catMouthRef.current.getBoundingClientRect();
    
    // Check if pointer is over the cat's mouth bounding box
    const isOver = (
      info.point.x >= rect.left &&
      info.point.x <= rect.right &&
      info.point.y >= rect.top &&
      info.point.y <= rect.bottom
    );
    
    if (isOver !== isOverRef.current) {
      isOverRef.current = isOver;
      setCatState(isOver ? 'open' : 'default');
    }
  };

  const handleDragEnd = () => {
     if (isOverRef.current) {
       onFeed(id);
       isOverRef.current = false;
     } else {
       setCatState('default');
     }
  };

  return (
    <motion.div
      drag
      dragSnapToOrigin={true}
      onDragStart={handleDragStart}
      onDrag={handleDrag}
      onDragEnd={handleDragEnd}
      whileDrag={{ scale: 1.3, rotate: 15, zIndex: 50 }}
      whileHover={{ scale: 1.1 }}
      className="cursor-grab active:cursor-grabbing p-2"
    >
      {/* Visual representation of the 'ração' (kibble) */}
      <svg width="48" height="48" viewBox="0 0 24 24" fill="#A0522D" style={{ filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))'}}>
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
      </svg>
    </motion.div>
  );
};

export default function App() {
  const [items, setItems] = useState<FlyingItem[]>([]);
  const [bgHearts, setBgHearts] = useState<{id: number, left: number, size: number, duration: number, delay: number}[]>([]);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [interactions, setInteractions] = useState(0);
  
  // Game state
  const [catState, setCatState] = useState<'default' | 'open' | 'happy'>('default');
  const [kibbles, setKibbles] = useState([
    { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }
  ]);
  
  const catMouthRef = useRef<HTMLDivElement>(null);
  const happyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    const hearts = Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.random() * 15 + 10,
      duration: Math.random() * 10 + 10,
      delay: Math.random() * 10,
    }));
    setBgHearts(hearts);
    
    return () => musicBox.stop();
  }, []);

  const triggerLove = (x: number, y: number) => {
    const font = FONTS[Math.floor(Math.random() * FONTS.length)];
    const newItemId = Date.now();

    setItems((prev) => [...prev, {
      id: newItemId,
      x: x + (Math.random() * 60 - 30),
      y: y - 40,
      font,
      type: 'text'
    }]);

    setItems((prev) => [...prev, {
      id: newItemId + 1,
      x: x,
      y: y - 20,
      type: 'heart'
    }]);

    setTimeout(() => {
      setItems((prev) => prev.filter(item => item.id !== newItemId && item.id !== newItemId + 1));
    }, 3000);
  };

  const notifyInteraction = () => {
    if (interactions === 0 && !isMusicPlaying) {
      musicBox.start();
      setIsMusicPlaying(true);
    }
    setInteractions(prev => prev + 1);
  };

  const handleCatClick = (e: React.MouseEvent) => {
    notifyInteraction();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    triggerLove(centerX, centerY);
  };

  const handleFeed = (id: number) => {
    // Remove the kibble
    setKibbles(prev => prev.filter(k => k.id !== id));
    
    // Set cat state to satisfied
    setCatState('happy');
    
    if (catMouthRef.current) {
      const rect = catMouthRef.current.getBoundingClientRect();
      triggerLove(rect.left + rect.width / 2, rect.top);
    }
    
    // Revert state after a few seconds
    if (happyTimeoutRef.current) clearTimeout(happyTimeoutRef.current);
    happyTimeoutRef.current = window.setTimeout(() => {
       setCatState('default');
    }, 2500);
  };

  const toggleMusic = () => {
    notifyInteraction();
    const isPlaying = musicBox.toggle();
    setIsMusicPlaying(isPlaying);
  };

  const resetGame = () => {
    setKibbles([{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }]);
    setCatState('default');
  };

  return (
    <div className="relative min-h-screen bg-white overflow-hidden flex flex-col items-center justify-center font-sans selection:bg-pink-300">
      
      {/* Background Hearts */}
      {bgHearts.map((h) => (
        <motion.div
          key={h.id}
          className="absolute bottom-[-50px] opacity-20 pointer-events-none"
          style={{ left: `${h.left}%` }}
          animate={{
            y: ['0vh', '-120vh'],
            rotate: [0, 90, -90, 0],
            opacity: [0, 0.4, 0]
          }}
          transition={{
            duration: h.duration,
            delay: h.delay,
            repeat: Infinity,
            ease: "linear"
          }}
        >
          <Heart className="text-pink-500 fill-pink-500" size={h.size} />
        </motion.div>
      ))}

      {/* Music Toggle */}
      <button 
        onClick={toggleMusic}
        className="absolute top-6 right-6 z-50 p-3 bg-pink-200/50 hover:bg-pink-300/80 rounded-full text-pink-700 transition-colors backdrop-blur-sm shadow-sm hover:shadow-md"
        title="Tocar música"
      >
        {isMusicPlaying ? <Volume2 size={24} /> : <VolumeX size={24} />}
      </button>

      {/* Title */}
      <motion.h1 
        className="absolute top-12 text-4xl md:text-5xl text-pink-600 drop-shadow-md text-center px-4"
        style={{ fontFamily: "'Pacifico', cursive" }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        Para minha amada, Raphaella
      </motion.h1>

      <AnimatePresence>
        {interactions === 0 && (
          <motion.div 
            className="absolute top-32 text-pink-500 text-lg flex items-center gap-2 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 1 }}
          >
            <Music size={16} className="animate-bounce" /> Interaja para ouvir a música 🎶
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Cat Component */}
      <div className="relative mt-12">
        <div className="relative w-72 h-72 mx-auto select-none">
          
          {/* Missing Image Warning Bubble - visible if images are not uploaded yet */}
          <div className="absolute inset-0 bg-pink-50/80 backdrop-blur-sm rounded-[3rem] border-4 border-dashed border-pink-300 flex items-center justify-center -z-10 shadow-inner px-6 text-center">
             <span className="text-pink-500 font-medium">
                Por favor,<br />coloque as 3 imagens<br />na pasta "public"
             </span>
          </div>

          {/* Preload images secretly */}
          <img src={CAT_IMAGES.default} className="hidden" aria-hidden="true" alt="preload" />
          <img src={CAT_IMAGES.open} className="hidden" aria-hidden="true" alt="preload" />
          <img src={CAT_IMAGES.happy} className="hidden" aria-hidden="true" alt="preload" />

          {/* Main Display Image */}
          <motion.img 
            src={CAT_IMAGES[catState]} 
            className="w-full h-full object-contain pointer-events-auto cursor-pointer relative z-10 drop-shadow-xl"
            alt="Gatinha"
            onClick={handleCatClick}
            draggable={false}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onError={(e) => {
               // Soft fallback if image is totally broken
               e.currentTarget.style.opacity = '0';
            }}
            onLoad={(e) => {
               e.currentTarget.style.opacity = '1';
            }}
          />
          
          {/* Mouth Drop Zone (Invisible) */}
          <div 
            ref={catMouthRef} 
            className="absolute bottom-10 left-1/2 -translate-x-1/2 w-40 h-40 bg-transparent z-20 pointer-events-none"
            style={{ borderRadius: '50%' }}
          />
        </div>
      </div>

      {/* Floating Items Animation Layer (Text and Hearts) */}
      <AnimatePresence>
        {items.map(item => (
          <motion.div
            key={item.id}
            initial={{ opacity: 1, scale: 0.5, x: item.x, y: item.y }}
            animate={{ 
              opacity: 0, 
              scale: item.type === 'text' ? 1.5 : 1, 
              y: item.y - (item.type === 'text' ? 200 : 300),
              x: item.x + (Math.random() * 100 - 50)
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.5, ease: "easeOut" }}
            className="absolute pointer-events-none z-50 flex items-center justify-center drop-shadow-md"
            style={{ 
              left: 0, 
              top: 0,
              marginLeft: '-50px',
              width: '100px',
            }}
          >
            {item.type === 'text' ? (
              <span 
                className="text-pink-600 text-3xl md:text-4xl whitespace-nowrap drop-shadow-lg"
                style={{ fontFamily: item.font }}
              >
                Eu te amo!
              </span>
            ) : (
              <Heart className="text-red-500 fill-red-500 shadow-red-200" size={32} />
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Kibbles Floor Area */}
      <div className="absolute bottom-8 w-full max-w-2xl px-6 z-30">
         <AnimatePresence>
         </AnimatePresence>

         <div className="flex justify-center gap-4 md:gap-8 flex-wrap items-center min-h-[60px]">
            <AnimatePresence>
              {kibbles.map((k) => (
                 <motion.div 
                   key={k.id}
                   initial={{ scale: 0, y: 30 }}
                   animate={{ scale: 1, y: 0 }}
                   exit={{ scale: 0, opacity: 0 }}
                   transition={{ type: "spring", bounce: 0.4 }}
                 >
                   <Kibble 
                     id={k.id} 
                     onFeed={handleFeed} 
                     catMouthRef={catMouthRef} 
                     setCatState={setCatState} 
                     notifyInteraction={notifyInteraction}
                   />
                 </motion.div>
              ))}
            </AnimatePresence>
         </div>

         <AnimatePresence>
            {kibbles.length === 0 && (
               <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-center mt-6"
               >
                  <button 
                     onClick={resetGame}
                     className="px-6 py-3 bg-pink-400 hover:bg-pink-500 text-white rounded-full font-semibold shadow-md transition-all hover:shadow-lg active:scale-95"
                  >
                     Dar mais ração na boquinha dela! ❤️
                  </button>
               </motion.div>
            )}
         </AnimatePresence>
      </div>

    </div>
  );
}


