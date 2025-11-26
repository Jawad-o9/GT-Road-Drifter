
import React, { useState, useEffect, useRef } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { generateTruckPoetry, generateBillboardImage } from './services/geminiService';
import { speakRadio, stopRadio, playStatic, playTruckHorn, toggleMusic } from './services/audioService';
import { RadioStation } from './types';
import { GameContext } from './services/geminiService';

// Icons
const PaintIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18.375 2.625a3.875 3.875 0 0 0-5.48 5.48l1.43 1.43L2.25 21.625h5.5l12.095-12.095 1.43 1.43a3.875 3.875 0 0 0 5.48-5.48z"/></svg>
);
const HornIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M2 10v4h4l5 4v-12l-5 4h-4zm15.5 2c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.02 1.5-3.34zm2.5 0c0 2.72-1.36 5.06-3.5 6.44v-12.89c2.14 1.38 3.5 3.72 3.5 6.45z"/></svg>
);
const MoonIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
);
const SunIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><path d="M12 1v2"/><path d="M12 21v2"/><path d="M4.22 4.22l1.42 1.42"/><path d="M18.36 18.36l1.42 1.42"/><path d="M1 12h2"/><path d="M21 12h2"/><path d="M4.22 19.78l1.42-1.42"/><path d="M18.36 5.64l1.42-1.42"/></svg>
);
const PlayIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>;
const PauseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>;

const STATIONS: RadioStation[] = [
    { name: 'FM 100 Lahore', frequency: '100.0', style: 'Pop & Energy', lang: 'ur-PK', pitch: 1.2, rate: 1.1 },
    { name: 'FM 101 Traffic', frequency: '101.0', style: 'News & Info', lang: 'en-US', pitch: 0.9, rate: 1.0 },
    { name: 'Mast FM 103', frequency: '103.0', style: 'Folk Punjabi', lang: 'ur-PK', pitch: 1.1, rate: 1.2 },
    { name: 'City FM 89', frequency: '89.0', style: 'Chill Vibes', lang: 'en-US', pitch: 1.0, rate: 0.9 },
];

const CassettePlayer = ({ isPlaying, onToggle }: { isPlaying: boolean, onToggle: () => void }) => {
    return (
        <div className="bg-[#1a1d24] p-3 rounded-xl border-2 border-[#2a2e36] w-64 shadow-2xl relative overflow-hidden">
            <div className="bg-[#0f1115] h-20 rounded-lg mb-3 relative flex items-center justify-center border border-[#2a2e36] overflow-hidden">
                 {/* Reels */}
                 <div className="absolute left-6 w-12 h-12 rounded-full border-4 border-[#2a2e36] flex items-center justify-center opacity-50">
                     <div className={`w-10 h-10 bg-[#1a1d24] rounded-full border-2 border-dashed border-[#3a3f4a] ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '3s' }}></div>
                 </div>
                 <div className="absolute right-6 w-12 h-12 rounded-full border-4 border-[#2a2e36] flex items-center justify-center opacity-50">
                     <div className={`w-10 h-10 bg-[#1a1d24] rounded-full border-2 border-dashed border-[#3a3f4a] ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '3s' }}></div>
                 </div>
                 {/* Tape Label */}
                 <div className="bg-[#a04020] z-10 px-4 py-1 rotate-1 shadow-lg border border-[#b05030]">
                     <span className="text-[10px] font-black text-[#301005] tracking-tight">ATTAULLAH HITS</span>
                 </div>
            </div>
            <button 
                onClick={onToggle}
                className={`w-full py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-all shadow-lg 
                ${isPlaying ? 'bg-red-600 hover:bg-red-500 text-white' : 'bg-green-600 hover:bg-green-500 text-white'}`}
            >
                {isPlaying ? "STOP" : "PLAY"}
            </button>
        </div>
    )
}

const App: React.FC = () => {
  const [speed, setSpeed] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [distance, setDistance] = useState(0);
  const [nearMisses, setNearMisses] = useState(0);
  
  // Poetry State
  const [truckPoetry, setTruckPoetry] = useState("Fasla rakhen / Warna pyaar hojayega");
  const [hudSlogan, setHudSlogan] = useState("");
  
  const [isNight, setIsNight] = useState(false);
  const [loadingSlogan, setLoadingSlogan] = useState(false);
  const [isHorn, setIsHorn] = useState(false);
  const [aiBillboards, setAiBillboards] = useState<string[]>([]);
  
  const speedRef = useRef(0);
  const nearMissesRef = useRef(0);
  const sloganTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Radio State
  const [currentStationIndex, setCurrentStationIndex] = useState(0);
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);
  const [radioText, setRadioText] = useState("RADIO OFF");
  const radioIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Music State
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { nearMissesRef.current = nearMisses; }, [nearMisses]);

  useEffect(() => {
     handleNewPoetry();
     generateBillboardImage().then(img => { if(img) setAiBillboards(prev => [...prev, img]) });
     setTimeout(() => generateBillboardImage().then(img => { if(img) setAiBillboards(prev => [...prev, img]) }), 4000);
  }, []);

  useEffect(() => {
      if (hudSlogan) {
          if (sloganTimeoutRef.current) clearTimeout(sloganTimeoutRef.current);
          sloganTimeoutRef.current = setTimeout(() => setHudSlogan(""), 5000);
      }
      return () => { if (sloganTimeoutRef.current) clearTimeout(sloganTimeoutRef.current); }
  }, [hudSlogan]);

  const handleNewPoetry = async () => {
    if (loadingSlogan) return;
    setLoadingSlogan(true);
    const newPoetry = await generateTruckPoetry();
    if (newPoetry) {
        setTruckPoetry(newPoetry);
        setHudSlogan(newPoetry);
    }
    setLoadingSlogan(false);
  };

  const triggerRadioBroadcast = async () => {
      setRadioText("BUFFERING...");
      playStatic(); 
      const context: GameContext = {
          speed: speedRef.current,
          nearMisses: nearMissesRef.current,
          trafficDensity: 'medium',
          isNight: isNight
      };
      const status = await speakRadio(STATIONS[currentStationIndex], isNight, context);
      if (nearMissesRef.current > 0) setNearMisses(0); 
      setRadioText(status === "ON AIR" ? STATIONS[currentStationIndex].name.toUpperCase() : status.toUpperCase());
  };

  const playRadio = () => {
      setIsRadioPlaying(true);
      setRadioText(`TUNING...`);
      triggerRadioBroadcast();
      if (radioIntervalRef.current) clearInterval(radioIntervalRef.current);
      radioIntervalRef.current = setInterval(() => triggerRadioBroadcast(), 25000); 
  };

  const stopRadioPlayback = () => {
      setIsRadioPlaying(false);
      stopRadio();
      if (radioIntervalRef.current) clearInterval(radioIntervalRef.current);
      setRadioText("RADIO OFF");
  };

  const toggleRadio = () => {
      if (isRadioPlaying) stopRadioPlayback();
      else {
          if (isMusicPlaying) toggleMusicPlayback();
          playRadio();
      }
  };

  const nextStation = () => {
      const nextIndex = (currentStationIndex + 1) % STATIONS.length;
      setCurrentStationIndex(nextIndex);
      if (isRadioPlaying) {
          setRadioText(`SCANNING...`);
          stopRadio(); 
          playStatic(); 
          setTimeout(() => triggerRadioBroadcast(), 500);
      } else {
           setRadioText("RADIO OFF");
      }
  };

  const toggleMusicPlayback = () => {
      const newState = !isMusicPlaying;
      setIsMusicPlaying(newState);
      toggleMusic(newState);
      if (newState && isRadioPlaying) stopRadioPlayback();
  };

  const triggerHorn = () => {
      setIsHorn(true);
      playTruckHorn(); 
      setTimeout(() => setIsHorn(false), 300);
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
        if(e.key.toLowerCase() === 'h') triggerHorn();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-sans text-white select-none">
      <div className="absolute inset-0 z-0">
        <GameCanvas 
            slogan={truckPoetry} 
            isNight={isNight} 
            onSpeedUpdate={setSpeed}
            onStatsUpdate={setNearMisses}
            onFuelUpdate={setFuel}
            onDistUpdate={setDistance}
            isHornTriggered={isHorn}
            aiBillboards={aiBillboards}
        />
      </div>

      {/* Notification Toast */}
      <div className={`absolute bottom-32 left-1/2 -translate-x-1/2 w-full max-w-lg text-center pointer-events-none px-4 transition-opacity duration-1000 ${hudSlogan ? 'opacity-100' : 'opacity-0'}`}>
        <div className="bg-black/60 backdrop-blur-sm p-4 rounded-xl border border-yellow-500/30 transform transition-transform duration-500 hover:scale-105">
            <p className="text-yellow-300 font-bold italic text-lg drop-shadow-md whitespace-pre-wrap leading-relaxed">
                "{hudSlogan}"
            </p>
            <p className="text-gray-400 text-xs mt-2 uppercase tracking-widest">- New Truck Poetry -</p>
        </div>
      </div>

      {/* TOP LEFT DASHBOARD */}
      <div className="absolute top-4 left-4 z-10 flex flex-col gap-3">
        
        {/* Header Card */}
        <div className="bg-[#0f1115] p-3 rounded-xl border border-[#2a2e36] w-64 shadow-xl flex justify-between items-center">
            <div>
                <div className="h-1.5 w-16 bg-gradient-to-r from-yellow-500 to-red-500 rounded-full mb-1"></div>
                <div className="text-[10px] font-bold text-gray-400 tracking-widest uppercase bg-[#1a1d24] px-2 py-0.5 rounded inline-block">
                    M1 Motorway
                </div>
            </div>
            <button onClick={() => setIsNight(!isNight)} className="bg-[#1a1d24] hover:bg-[#2a2e36] p-2 rounded-lg transition-colors">
                {isNight ? <SunIcon /> : <MoonIcon />}
            </button>
        </div>

        <CassettePlayer isPlaying={isMusicPlaying} onToggle={toggleMusicPlayback} />

        {/* Stats Card */}
        <div className="bg-[#1a1d24] p-3 rounded-xl border border-[#2a2e36] w-64 shadow-xl">
             <div className="flex justify-between items-end mb-1">
                 <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Fuel</span>
                 <span className="text-xs font-mono font-bold text-white">{Math.round(fuel)}%</span>
             </div>
             <div className="w-full h-1.5 bg-[#0f1115] rounded-full overflow-hidden mb-3">
                 <div 
                    className={`h-full transition-all duration-300 ${fuel < 20 ? 'bg-red-500' : 'bg-green-500'}`} 
                    style={{ width: `${fuel}%` }} 
                 />
             </div>
             
             <div className="bg-[#0f1115] p-2 rounded flex justify-between items-center">
                 <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Odometer</span>
                 <span className="font-mono text-yellow-500 font-bold tracking-widest text-sm">{distance.toFixed(1).padStart(5, '0')} KM</span>
             </div>
        </div>
      </div>

      {/* TOP RIGHT RADIO */}
      <div className="absolute top-4 right-4 z-10">
        <div className="bg-[#0f1115] p-1 rounded-xl border border-[#2a2e36] shadow-2xl w-72">
            <div className="bg-[#1a1d24] rounded-lg p-3">
                {/* Frequency Display */}
                <div className="bg-[#2a3b2a] h-10 rounded mb-3 border border-[#3a4b3a] flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_1px,#000_2px)] opacity-20"></div>
                    <span className="font-mono text-green-400 text-lg font-bold tracking-widest drop-shadow-[0_0_5px_rgba(74,222,128,0.5)]">
                        {STATIONS[currentStationIndex].frequency} <span className="text-[10px] text-green-600">MHz</span>
                    </span>
                </div>

                {/* Controls */}
                <div className="flex justify-between items-center">
                    <button 
                        onClick={nextStation} 
                        className="w-10 h-10 rounded-full bg-[#2a2e36] flex items-center justify-center text-[9px] font-bold text-gray-400 hover:bg-[#3a3f4a] transition-colors shadow-md"
                    >
                        SEEK
                    </button>
                    
                    <div className="flex-1 text-center px-2 overflow-hidden">
                        <div className="text-[9px] text-gray-400 font-bold uppercase truncate">{STATIONS[currentStationIndex].name}</div>
                        <div className="text-[8px] text-green-500 font-bold uppercase truncate">{radioText}</div>
                    </div>

                    <button 
                        onClick={toggleRadio} 
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-md ${isRadioPlaying ? 'bg-green-600 text-white hover:bg-green-500' : 'bg-[#2a2e36] text-gray-400 hover:bg-[#3a3f4a]'}`}
                    >
                        {isRadioPlaying ? <PauseIcon /> : <PlayIcon />}
                    </button>
                </div>
            </div>
        </div>
      </div>

      {/* BOTTOM CONTROLS */}
      <div className="absolute bottom-4 left-4 z-10 flex gap-3">
            <button onClick={handleNewPoetry} disabled={loadingSlogan} className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg border border-white/10 hover:scale-105 transition-transform active:scale-95">
                <PaintIcon />
            </button>
            <button onMouseDown={triggerHorn} className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center shadow-lg border border-white/10 active:scale-95 transition-transform">
                <HornIcon />
            </button>
      </div>

      {/* SPEEDOMETER BOTTOM RIGHT */}
      <div className="absolute bottom-4 right-4 z-10">
          <div className="relative w-40 h-40 flex items-end justify-end">
                {/* Arc BG */}
                <svg className="w-full h-full transform rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="#1a1d24" strokeWidth="10" strokeDasharray="200" strokeDashoffset="50" strokeLinecap="round" />
                    {/* Speed Arc */}
                    <circle 
                        cx="50" cy="50" r="45" fill="none" 
                        stroke="url(#speedGradient)" 
                        strokeWidth="10" 
                        strokeDasharray="200" 
                        strokeDashoffset={200 - (Math.min(speed, 140) / 140) * 200} 
                        strokeLinecap="round"
                        className="transition-all duration-300 ease-out"
                    />
                    <defs>
                        <linearGradient id="speedGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#22c55e" />
                            <stop offset="50%" stopColor="#eab308" />
                            <stop offset="100%" stopColor="#ef4444" />
                        </linearGradient>
                    </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pt-8">
                    <span className="text-6xl font-black text-white tracking-tighter tabular-nums leading-none">
                        {Math.abs(Math.round(speed))}
                    </span>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">KM/H</span>
                </div>
          </div>
      </div>

    </div>
  );
};

export default App;
