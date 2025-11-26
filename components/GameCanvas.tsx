import React, { useState, useRef, useEffect, Suspense, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
// ... (other imports same)
import { PerspectiveCamera, Html, useProgress, Environment as EnvironmentMap } from '@react-three/drei';
import * as THREE from 'three';
import { Truck } from './Truck';
import { Road } from './Road';
import { Environment } from './Environment';
import { TrafficVehicle, RoadSegmentData, PlayerBuffs, M1_LANDMARKS, VehicleType } from '../types';
import { playTruckHorn, stopTruckHorn, initVehicleSound, updateVehicleAudio } from '../services/audioService';


interface GameCanvasProps {
  slogan: string;
  isNight: boolean;
  onSpeedUpdate: (speed: number) => void;
  onStatsUpdate: (nearMisses: number) => void;
  isHornTriggered: boolean;
  aiBillboards: string[];
  onFuelUpdate: (fuel: number) => void;
  onDistUpdate: (dist: number) => void;
}

const Loader = () => {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="text-white font-bold text-xl tracking-widest bg-black/90 p-8 rounded-xl border-2 border-yellow-500/50 flex flex-col items-center gap-4">
        <span className="text-yellow-400">GT ROAD DRIFTER</span>
        <div className="w-48 h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </Html>
  );
};

// === Traffic Mesh Components ===
const TrafficMesh = React.memo(({ type, color, isNight }: { type: VehicleType, color: string, isNight: boolean }) => {
    
    // Helper for lights
    const Lights = ({ width, height, zPos, isRear }: { width: number, height: number, zPos: number, isRear: boolean }) => (
        <>
            <mesh position={[-width/2, height, zPos]}>
                <planeGeometry args={[0.3, 0.15]} />
                <meshStandardMaterial 
                    color={isRear ? "red" : "white"} 
                    emissive={isRear ? "red" : "white"} 
                    emissiveIntensity={isNight ? (isRear ? 3 : 5) : 0} 
                />
            </mesh>
            <mesh position={[width/2, height, zPos]}>
                <planeGeometry args={[0.3, 0.15]} />
                <meshStandardMaterial 
                    color={isRear ? "red" : "white"} 
                    emissive={isRear ? "red" : "white"} 
                    emissiveIntensity={isNight ? (isRear ? 3 : 5) : 0} 
                />
            </mesh>
        </>
    );

    switch(type) {
        case 'mehran': // Iconic Boxy Hatchback with slanted nose
            return (
                <group>
                    {/* Body */}
                    <mesh position={[0, 0.5, 0]} castShadow>
                        <boxGeometry args={[1.5, 0.6, 3]} />
                        <meshStandardMaterial color={color} roughness={0.3} />
                    </mesh>
                    {/* Cabin */}
                    <mesh position={[0, 1.1, -0.2]} castShadow>
                        <boxGeometry args={[1.4, 0.6, 1.8]} />
                        <meshStandardMaterial color={color} roughness={0.3} />
                    </mesh>
                    {/* Slanted Hood */}
                    <mesh position={[0, 0.65, 1.7]} rotation={[0.2, 0, 0]}>
                        <boxGeometry args={[1.45, 0.1, 0.8]} />
                        <meshStandardMaterial color={color} roughness={0.3} />
                    </mesh>
                    {/* Windows (Black) */}
                    <mesh position={[0, 1.1, -0.2]}>
                        <boxGeometry args={[1.42, 0.5, 1.6]} />
                        <meshStandardMaterial color="#111" roughness={0.1} />
                    </mesh>
                    {/* Wheels */}
                    <mesh position={[0.7, 0.3, 1]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.25,0.25,0.2]} /><meshStandardMaterial color="#222"/></mesh>
                    <mesh position={[-0.7, 0.3, 1]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.25,0.25,0.2]} /><meshStandardMaterial color="#222"/></mesh>
                    <mesh position={[0.7, 0.3, -1]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.25,0.25,0.2]} /><meshStandardMaterial color="#222"/></mesh>
                    <mesh position={[-0.7, 0.3, -1]} rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[0.25,0.25,0.2]} /><meshStandardMaterial color="#222"/></mesh>

                    <Lights width={1.0} height={0.6} zPos={1.51} isRear={true} />
                    <Lights width={1.0} height={0.6} zPos={-1.51} isRear={false} />
                </group>
            );

        case 'suv': // Land Cruiser Style
            return (
                <group>
                    {/* Main Body */}
                    <mesh position={[0, 0.8, 0]} castShadow>
                        <boxGeometry args={[1.9, 0.9, 4.5]} />
                        <meshStandardMaterial color={color} roughness={0.2} />
                    </mesh>
                    {/* Top Cabin */}
                    <mesh position={[0, 1.7, -0.2]} castShadow>
                        <boxGeometry args={[1.8, 0.8, 2.8]} />
                        <meshStandardMaterial color={color} roughness={0.2} />
                    </mesh>
                    {/* Roof Rack */}
                    <mesh position={[0, 2.15, -0.2]}>
                        <boxGeometry args={[1.5, 0.1, 2.5]} />
                        <meshStandardMaterial color="#222" />
                    </mesh>
                    {/* Spare Tire on Back */}
                    <mesh position={[0, 1.2, -2.3]} rotation={[Math.PI/2, 0, 0]}>
                        <cylinderGeometry args={[0.4, 0.4, 0.2]} />
                        <meshStandardMaterial color="#222" />
                    </mesh>
                    <mesh position={[0, 1.2, -2.35]} rotation={[Math.PI/2, 0, 0]}>
                        <cylinderGeometry args={[0.2, 0.2, 0.22]} />
                        <meshStandardMaterial color="silver" />
                    </mesh>
                    <Lights width={1.6} height={1.0} zPos={2.26} isRear={false} />
                    <Lights width={1.6} height={1.0} zPos={-2.26} isRear={true} />
                </group>
            );

        case 'rickshaw': // CNG Rickshaw
            return (
                <group>
                    {/* Base Frame */}
                    <mesh position={[0, 0.3, 0]} castShadow>
                        <boxGeometry args={[1.0, 0.2, 2.0]} />
                        <meshStandardMaterial color="#333" />
                    </mesh>
                    {/* Driver Seat Area */}
                    <mesh position={[0, 0.8, 0.6]}>
                        <boxGeometry args={[0.8, 0.8, 0.8]} />
                        <meshStandardMaterial color="#222" />
                    </mesh>
                    {/* Green/Yellow Canopy */}
                    <mesh position={[0, 1.4, -0.2]} rotation={[0, Math.PI/2, 0]} castShadow>
                        <cylinderGeometry args={[0.65, 0.65, 1.4, 3]} /> 
                        <meshStandardMaterial color={color} />
                    </mesh>
                    {/* Rear Cover */}
                    <mesh position={[0, 1.0, -0.6]} castShadow>
                        <boxGeometry args={[1.1, 1.0, 1.2]} />
                        <meshStandardMaterial color={color} />
                    </mesh>
                    {/* Single Front Wheel */}
                    <mesh position={[0, 0.3, 0.8]} rotation={[0, Math.PI/2, Math.PI/2]}>
                        <cylinderGeometry args={[0.25, 0.25, 0.15]} />
                        <meshStandardMaterial color="black" />
                    </mesh>
                    {/* Rear Wheels */}
                    <mesh position={[-0.5, 0.3, -0.8]} rotation={[0, Math.PI/2, Math.PI/2]}>
                        <cylinderGeometry args={[0.25, 0.25, 0.15]} />
                        <meshStandardMaterial color="black" />
                    </mesh>
                    <mesh position={[0.5, 0.3, -0.8]} rotation={[0, Math.PI/2, Math.PI/2]}>
                        <cylinderGeometry args={[0.25, 0.25, 0.15]} />
                        <meshStandardMaterial color="black" />
                    </mesh>
                    {/* Headlight */}
                    <mesh position={[0, 0.7, 1.0]} rotation={[Math.PI/2, 0, 0]}>
                        <cylinderGeometry args={[0.1, 0.1, 0.1]} />
                        <meshStandardMaterial color="white" emissive="white" emissiveIntensity={2} />
                    </mesh>
                </group>
            );

        case 'motorcycle':
            return (
                <group>
                    {/* Rider (Shalwar Kameez) */}
                    <mesh position={[0, 1.1, 0]} rotation={[-0.2, 0, 0]} castShadow>
                        <capsuleGeometry args={[0.25, 0.5]} />
                        <meshStandardMaterial color="#8B4513" /> 
                    </mesh>
                    {/* Head / Helmet */}
                    <mesh position={[0, 1.65, 0.1]} castShadow>
                        <sphereGeometry args={[0.15]} />
                        <meshStandardMaterial color="#111" />
                    </mesh>
                    {/* Bike Body (Tank/Seat) */}
                    <mesh position={[0, 0.7, 0]} castShadow>
                        <boxGeometry args={[0.15, 0.2, 1.2]} />
                        <meshStandardMaterial color={color} />
                    </mesh>
                    {/* Wheels */}
                    <mesh position={[0, 0.35, 0.6]} rotation={[0, Math.PI/2, Math.PI/2]}>
                         <torusGeometry args={[0.3, 0.05, 8, 16]} />
                         <meshStandardMaterial color="#111" />
                    </mesh>
                    <mesh position={[0, 0.35, -0.6]} rotation={[0, Math.PI/2, Math.PI/2]}>
                         <torusGeometry args={[0.3, 0.05, 8, 16]} />
                         <meshStandardMaterial color="#111" />
                    </mesh>
                    <mesh position={[0, 0.7, -0.65]}>
                        <planeGeometry args={[0.1, 0.1]} />
                        <meshStandardMaterial color="red" emissive="red" emissiveIntensity={3} />
                    </mesh>
                </group>
            )

        case 'bus':
            return (
                <group>
                    <mesh position={[0, 1.5, 0]} castShadow>
                        <boxGeometry args={[2.8, 2.8, 9]} />
                        <meshStandardMaterial color={color} roughness={0.2} />
                    </mesh>
                    {/* Windows Strip */}
                    <mesh position={[0, 2.0, 0]}>
                        <boxGeometry args={[2.85, 0.8, 8.5]} />
                        <meshStandardMaterial color="#111" />
                    </mesh>
                    <Lights width={2.0} height={1.0} zPos={4.51} isRear={false} />
                    <Lights width={2.0} height={1.0} zPos={-4.51} isRear={true} />
                </group>
            );
        
        case 'truck':
            return (
                <group>
                    <mesh position={[0, 1.5, 0]} castShadow>
                        <boxGeometry args={[2.5, 2.5, 7]} />
                        <meshStandardMaterial color={color} roughness={0.5} />
                    </mesh>
                    <Lights width={2.0} height={0.8} zPos={3.51} isRear={true} />
                    <Lights width={2.0} height={0.8} zPos={-3.51} isRear={false} />
                </group>
            );

        default: // 'car' (Sedan)
             return (
                <group>
                    <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
                        <boxGeometry args={[1.7, 0.7, 4.0]} />
                        <meshStandardMaterial color={color} roughness={0.3} />
                    </mesh>
                    <mesh position={[0, 1.1, -0.3]} castShadow>
                        <boxGeometry args={[1.5, 0.6, 2.0]} />
                        <meshStandardMaterial color={color} roughness={0.3} />
                    </mesh>
                    <mesh position={[0, 1.1, -0.3]}>
                        <boxGeometry args={[1.52, 0.5, 1.8]} />
                        <meshStandardMaterial color="#111" roughness={0.1} />
                    </mesh>
                    <Lights width={1.3} height={0.7} zPos={2.01} isRear={false} />
                    <Lights width={1.3} height={0.7} zPos={-2.01} isRear={true} />
                </group>
            );
    }
});

// === GPS / Map Component ===
const GPSNavigation = ({ truckZ, segments, totalDistanceKm }: { truckZ: number, segments: RoadSegmentData[], totalDistanceKm: number }) => {
    const [nextCity, setNextCity] = useState(M1_LANDMARKS[0]);
    const [eta, setEta] = useState(0);

    // Update GPS data periodically
    useEffect(() => {
        const interval = setInterval(() => {
            // Find next city
            const next = M1_LANDMARKS.find(l => l.distance > totalDistanceKm) || M1_LANDMARKS[M1_LANDMARKS.length - 1];
            setNextCity(next);
            
            // Calculate ETA based on speed (assume 100km/h avg)
            const distRemaining = next.distance - totalDistanceKm;
            setEta(Math.max(0, Math.round((distRemaining / 100) * 60))); // minutes
        }, 1000);
        return () => clearInterval(interval);
    }, [totalDistanceKm]);

    // Calculate upcoming road features relative to player position on track
    const upcomingFeatures = useMemo(() => {
        // Look ahead 1000m
        return segments
            .filter(s => s.offset > truckZ - 50 && s.offset < truckZ + 1000) 
            .map(s => ({
                type: s.type,
                // Normalized position: 0 (bottom/close) to 1 (top/far)
                // 1000m range view
                relPos: Math.min(Math.max((s.offset - truckZ) / 1000, 0), 1)
            }));
    }, [segments, truckZ]);

    return (
        <Html position={[0,0,0]} style={{ pointerEvents: 'none' }} zIndexRange={[100, 0]}>
            <div className="fixed bottom-4 right-4 w-52 h-64 bg-gray-900 rounded-xl border-4 border-gray-700 shadow-2xl overflow-hidden font-sans flex flex-col pointer-events-auto">
                {/* Header */}
                <div className="bg-green-900 p-2 flex justify-between items-center z-10 border-b border-green-700 shadow-md">
                    <div className="flex flex-col">
                        <span className="text-[9px] text-green-300 font-bold uppercase tracking-wider">Destination</span>
                        <span className="text-xs text-white font-black truncate w-24 animate-pulse">{nextCity.name}</span>
                    </div>
                    <div className="flex flex-col items-end">
                        <span className="text-[9px] text-green-300 font-bold">ETA</span>
                        <span className="text-xs text-white font-mono">{eta} min</span>
                    </div>
                </div>

                {/* Map View */}
                <div className="flex-1 relative bg-[#151515] overflow-hidden">
                    {/* Grid Background */}
                    <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>

                    {/* Road Line */}
                    <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-4 bg-gray-700/80"></div>
                    <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-0.5 border-l-2 border-dashed border-yellow-500/60"></div>

                    {/* Features on Map */}
                    {upcomingFeatures.map((feat, i) => (
                        <div 
                            key={i} 
                            className="absolute left-1/2 w-full transition-all duration-300"
                            style={{ 
                                top: `${(1 - feat.relPos) * 85}%`, // Invert so close is bottom, limit to 85% to keep player arrow visible
                                transform: 'translate(-50%, -50%)',
                                opacity: feat.relPos < 0.05 ? 0 : 1 // Fade out when passed
                            }}
                        >
                             {feat.type === 'SERVICE_AREA' && (
                                <div className="absolute left-[8px] flex items-center gap-1 group">
                                    <div className="bg-blue-600 text-white text-[9px] px-1.5 py-0.5 rounded shadow font-bold border border-blue-400">REST AREA</div>
                                    <div className="w-12 h-0.5 bg-blue-500/50"></div>
                                </div>
                             )}
                        </div>
                    ))}

                    {/* Player Arrow */}
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20">
                         <div className="w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[14px] border-b-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]"></div>
                    </div>
                </div>
                
                {/* Bottom Info */}
                <div className="bg-gray-800 p-1 flex justify-between items-center text-[9px] text-gray-400 px-3 border-t border-gray-700">
                    <span className="font-bold">M1 ISLAMABAD-PESHAWAR</span>
                    <span className="font-mono text-white">{totalDistanceKm.toFixed(1)} km</span>
                </div>
            </div>
        </Html>
    );
};

// === Shop UI Component ===
const ShopUI = ({ onClose, onBuyBuff }: { onClose: () => void, onBuyBuff: (type: keyof PlayerBuffs) => void }) => {
    return (
        <Html center>
            <div className="bg-gray-900/95 p-6 rounded-2xl border-4 border-yellow-500 shadow-2xl w-80 text-center animate-in fade-in zoom-in duration-300">
                <h2 className="text-3xl font-black text-yellow-400 mb-4 tracking-tighter italic">TUCK SHOP</h2>
                <div className="flex flex-col gap-3">
                    <button onClick={() => onBuyBuff('handlingBoost')} className="bg-green-800 hover:bg-green-700 p-3 rounded-lg border border-green-600 group">
                        <div className="font-bold text-white text-lg">KARAK CHAI</div>
                        <div className="text-xs text-green-300">Increases Handling Responsiveness</div>
                    </button>
                    <button onClick={() => onBuyBuff('speedBoost')} className="bg-red-900 hover:bg-red-800 p-3 rounded-lg border border-red-700 group">
                        <div className="font-bold text-white text-lg">HIGH OCTANE</div>
                        <div className="text-xs text-red-300">Increases Top Speed & Power</div>
                    </button>
                    <button onClick={() => onBuyBuff('fuelEfficiency')} className="bg-blue-900 hover:bg-blue-800 p-3 rounded-lg border border-blue-700 group">
                        <div className="font-bold text-white text-lg">ENGINE TUNE</div>
                        <div className="text-xs text-blue-300">Reduces Fuel Consumption</div>
                    </button>
                </div>
                <button onClick={onClose} className="mt-6 text-gray-400 hover:text-white underline text-sm">
                    Drive Away
                </button>
            </div>
        </Html>
    )
}

const NotificationUI = ({ message }: { message: string }) => (
    <Html center position={[0, 5, 0]}>
        <div className="bg-black/80 px-6 py-2 rounded-full border border-white/20 backdrop-blur animate-pulse">
            <span className="text-yellow-400 font-bold tracking-widest text-sm">{message}</span>
        </div>
    </Html>
)

const GameLoop: React.FC<GameCanvasProps> = ({ slogan, isNight, onSpeedUpdate, onStatsUpdate, isHornTriggered, aiBillboards, onFuelUpdate, onDistUpdate }) => {
  const [roadSegments, setRoadSegments] = useState<RoadSegmentData[]>([
      { offset: 0, type: 'HIGHWAY' }, 
      { offset: 200, type: 'HIGHWAY' }, 
      { offset: 400, type: 'HIGHWAY' }, 
      { offset: 600, type: 'HIGHWAY' }
  ]);
  
  const [buffs, setBuffs] = useState<PlayerBuffs>({ fuelEfficiency: false, handlingBoost: false, speedBoost: false });
  const [showShop, setShowShop] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [isRefueling, setIsRefueling] = useState(false);
  const [displayDist, setDisplayDist] = useState(0);

  const maxGeneratedOffset = useRef(600);
  const trafficData = useRef<TrafficVehicle[]>([]);
  const trafficGroupRef = useRef<THREE.Group>(null);
  const initializedTraffic = useRef(false);

  const truckPos = useRef(new THREE.Vector3(0, 0, 0));
  const velocity = useRef(new THREE.Vector3(0, 0, 0));
  const steering = useRef(0);
  const currentThrottle = useRef(0);
  const currentBrake = useRef(0);
  
  const fuel = useRef(100);
  const totalDistance = useRef(0);
  const lastStationDist = useRef(0);
  
  const mode = useRef<'HIGHWAY' | 'SERVICE_AREA'>('HIGHWAY');
  const serviceAreaBounds = useRef({ zStart: 0, zEnd: 0 });

  const keys = useRef<{ [key: string]: boolean }>({});
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const truckRef = useRef<THREE.Group>(null);
  const frameCount = useRef(0);
  const hornStartTime = useRef<number | null>(null);

  useEffect(() => {
    if (!initializedTraffic.current) {
        const tempTraffic: TrafficVehicle[] = [];
        const lanes = [-8, -4, 4, 8];
        
        for(let i=0; i<25; i++) {
            const laneIndex = Math.floor(Math.random() * lanes.length);
            const lane = lanes[laneIndex];
            // Slow vehicles (rickshaws/bikes) in outer lanes (8, -8) in Pakistan (keep left logic doesn't strictly apply to game coords, so outer is safer)
            const isSlowLane = Math.abs(lane) === 8;
            
            let type: VehicleType;
            let speed: number;
            let color: string;

            const r = Math.random();
            if (isSlowLane && r > 0.5) {
                // Rickshaws / Bikes
                if (Math.random() > 0.6) {
                    type = 'rickshaw';
                    color = Math.random() > 0.5 ? '#006400' : '#ffd700'; // Green or Yellow
                    speed = 40 + Math.random() * 20;
                } else {
                    type = 'motorcycle';
                    color = '#cc0000'; // Red bike
                    speed = 50 + Math.random() * 30;
                }
            } else if (r > 0.85) {
                type = 'bus';
                color = '#2233aa'; // Blue bus
                speed = 70 + Math.random() * 20;
            } else if (r > 0.7) {
                type = 'suv'; // Land Cruiser
                color = Math.random() > 0.5 ? 'black' : 'white';
                speed = 100 + Math.random() * 30; // Fast
            } else if (r > 0.4) {
                type = 'mehran'; // The Boss
                color = Math.random() > 0.5 ? 'white' : 'silver';
                speed = 60 + Math.random() * 40; // Unpredictable speed
            } else {
                type = 'car'; // Sedan
                color = ['white', 'black', 'silver', 'gray'][Math.floor(Math.random()*4)];
                speed = 80 + Math.random() * 30;
            }

            tempTraffic.push({
                id: i.toString(),
                x: lane,
                z: 150 + i * 30 + Math.random() * 20, 
                speed: speed, 
                type: type,
                color: color
            });
        }
        trafficData.current = tempTraffic;
        initializedTraffic.current = true;
    }
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent, isDown: boolean) => { 
        keys.current[e.key.toLowerCase()] = isDown; 
        
        // Start engine audio on first user interaction
        if(isDown) {
            initVehicleSound();
        }

        if (e.key.toLowerCase() === 'h') {
            if (isDown) {
                if (hornStartTime.current === null) {
                    hornStartTime.current = Date.now();
                    playTruckHorn('BLAST');
                }
            } else {
                if (hornStartTime.current !== null) {
                    const duration = Date.now() - hornStartTime.current;
                    stopTruckHorn(); 
                    if (duration < 250) {
                        playTruckHorn('MELODY');
                    }
                    hornStartTime.current = null;
                }
            }
        }
    };
    window.addEventListener('keydown', (e) => handleKey(e, true));
    window.addEventListener('keyup', (e) => handleKey(e, false));
    return () => {
        window.removeEventListener('keydown', (e) => handleKey(e, true));
        window.removeEventListener('keyup', (e) => handleKey(e, false));
    };
  }, []);

  const handleBuyBuff = (type: keyof PlayerBuffs) => {
      setBuffs(prev => ({ ...prev, [type]: true }));
      setNotification(`Purchased ${type.replace('Boost', '')} Upgrade!`);
      setTimeout(() => setNotification(null), 3000);
      setShowShop(false);
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const fwd = (keys.current['w'] || keys.current['arrowup']) ? 1 : 0;
    const back = (keys.current['s'] || keys.current['arrowdown']) ? 1 : 0;
    const left = (keys.current['a'] || keys.current['arrowleft']) ? 1 : 0;
    const right = (keys.current['d'] || keys.current['arrowright']) ? 1 : 0;
    const space = keys.current[' '] ? 1 : 0;

    const speedKmh = velocity.current.z * 3.6;

    if (mode.current === 'HIGHWAY') {
        const targetThrottle = fwd ? 1 : 0;
        currentThrottle.current = THREE.MathUtils.lerp(currentThrottle.current, targetThrottle, dt * 1.5); 
        
        const targetBrake = (back || space) ? 1 : 0;
        currentBrake.current = THREE.MathUtils.lerp(currentBrake.current, targetBrake, dt * 5);

        const MASS = 6000;
        const MAX_POWER_WATTS = buffs.speedBoost ? 280000 : 220000; 
        const MAX_STATIC_FORCE = buffs.speedBoost ? 16000 : 14000;
        const DRAG_COEFF = 5.5; 
        const ROLLING_RESISTANCE = 300; 
        
        const currentSpeedMs = velocity.current.z;
        const speedAbs = Math.abs(currentSpeedMs);

        let engineForce = 0;
        if (speedAbs < 15) {
            engineForce = MAX_STATIC_FORCE * currentThrottle.current;
        } else {
            engineForce = (MAX_POWER_WATTS / (speedAbs + 0.1)) * currentThrottle.current;
        }

        const dragForce = 0.5 * 1.2 * DRAG_COEFF * speedAbs * speedAbs;
        const rollingForce = ROLLING_RESISTANCE * (1 + speedAbs * 0.01);
        const brakingForce = currentBrake.current * 25000; 

        let netForce = engineForce - dragForce - rollingForce - brakingForce;

        const acceleration = netForce / MASS;
        velocity.current.z += acceleration * dt;

        if (velocity.current.z < 0) velocity.current.z = 0; 
        const maxSpeed = buffs.speedBoost ? 38 : 33.5;
        if (velocity.current.z > maxSpeed) velocity.current.z = maxSpeed;

        const targetSteer = left - right;
        const steerResponsiveness = buffs.handlingBoost ? 4.0 : 2.0;
        const steerSpeed = steerResponsiveness / (1 + speedAbs * 0.05); 
        steering.current = THREE.MathUtils.lerp(steering.current, targetSteer, dt * steerSpeed);
        
        velocity.current.x = -steering.current * (speedAbs * 0.5 + 5);

        truckPos.current.z += velocity.current.z * dt;
        truckPos.current.x += velocity.current.x * dt;

        if (truckPos.current.x > 11) truckPos.current.x = 11;
        if (truckPos.current.x < -14) truckPos.current.x = -14; 

        const distFromStationStart = truckPos.current.z - serviceAreaBounds.current.zStart;
        if (serviceAreaBounds.current.zStart > 0 && 
            distFromStationStart > -50 && distFromStationStart < 100 && 
            truckPos.current.x < -12 
           ) {
               mode.current = 'SERVICE_AREA';
               velocity.current.multiplyScalar(0.8); 
               setNotification("ENTERING SERVICE AREA");
               setTimeout(() => setNotification(null), 3000);
        }

    } else {
        // SERVICE AREA MODE
        // Decay steering to fix stuck cargo sway
        steering.current = THREE.MathUtils.lerp(steering.current, 0, dt * 2);

        const turnRate = 2.5;
        const moveSpeed = fwd ? 10 : back ? -5 : 0;
        
        if(fwd || back) {
            truckRef.current!.rotation.y += (left - right) * turnRate * dt * (back ? -1 : 1);
        }

        // Simpler movement logic for parking
        velocity.current.z = THREE.MathUtils.lerp(velocity.current.z, Math.abs(moveSpeed), dt * 2);
        
        // Calculate forward vector based on rotation
        const forward = new THREE.Vector3(0, 0, 1).applyEuler(truckRef.current!.rotation);
        const moveVec = forward.multiplyScalar(moveSpeed * dt);
        
        truckPos.current.add(moveVec);
        velocity.current.z = moveSpeed; // hack for audio rpm
        currentThrottle.current = fwd ? 1 : 0;

    // Refuel Logic
    // Updated Pump Location based on new ServiceStation layout (-55, 0, 100 in Road.tsx local, + zStart)
    const globalPumpZ = serviceAreaBounds.current.zStart + 120; // 100 local + 20 offset
    const pumpX = -35; // Based on ServiceStation group position (-55) + Pump offset (20)

    const distToPump = Math.sqrt(
        Math.pow(truckPos.current.x - pumpX, 2) + 
        Math.pow(truckPos.current.z - globalPumpZ, 2)
    );

    if (distToPump < 20 && Math.abs(moveSpeed) < 1) {
        if (!isRefueling) setIsRefueling(true);
        fuel.current = Math.min(100, fuel.current + 25 * dt);
    } else {
        if (isRefueling) setIsRefueling(false);
    }


     // Shop Logic
    const globalShopZ = serviceAreaBounds.current.zStart + 100; // -40 local + 100 offset? Need to check layout
    // ServiceStation is at z=100 relative to segment. Tuck Shop is at local z=-40 relative to station group.
    // So Global Shop Z = segmentZ + 100 - 40 = segmentZ + 60.
    // Let's align detection with visual ring
    
    const shopRealZ = serviceAreaBounds.current.zStart + 60;
    const shopRealX = -55;

    const distToShop = Math.sqrt(
        Math.pow(truckPos.current.x - shopRealX, 2) + 
        Math.pow(truckPos.current.z - shopRealZ, 2) 
    );

    if (distToShop < 15 && Math.abs(moveSpeed) < 1) {
        if (!showShop) setShowShop(true);
    } else if (distToShop > 20) {
        if (showShop) setShowShop(false);
    }

    // Exit Logic - Drive back onto road
    if (truckPos.current.x > -10 && truckPos.current.z > serviceAreaBounds.current.zEnd) {
        mode.current = 'HIGHWAY';
        truckRef.current!.rotation.y = 0;
        velocity.current.set(0, 0, Math.max(10, 15)); 
        setNotification("MERGING HIGHWAY");
        setTimeout(() => setNotification(null), 3000);
    }
}


    // UPDATE AUDIO
    updateVehicleAudio(Math.abs(velocity.current.z * 3.6), currentThrottle.current);

    // SYNC MESH
    if (truckRef.current) {
        truckRef.current.position.copy(truckPos.current);
        if (mode.current === 'HIGHWAY') {
            truckRef.current.rotation.y = -velocity.current.x * 0.015; 
        }
    }

    // CAMERA LOGIC
    if (cameraRef.current) {
        const isHighway = mode.current === 'HIGHWAY';
        
        if (isHighway) {
            const followDist = 14 + (speedKmh * 0.05);
            const height = 5 + (speedKmh * 0.01);
            const targetZ = truckPos.current.z - followDist;
            const targetX = truckPos.current.x * 0.6;
            
            cameraRef.current.position.x = THREE.MathUtils.lerp(cameraRef.current.position.x, targetX, dt * 5);
            cameraRef.current.position.y = THREE.MathUtils.lerp(cameraRef.current.position.y, height, dt * 5);
            cameraRef.current.position.z = THREE.MathUtils.lerp(cameraRef.current.position.z, targetZ, dt * 5);
            cameraRef.current.lookAt(truckPos.current.x * 0.2, 2, truckPos.current.z + 30);
        } else {
            // Service Area: Tighter Follow Cam
            // Calculate ideal camera position behind the truck based on its rotation
            const offset = new THREE.Vector3(0, 4.5, -9); // Up and Behind relative to truck
            offset.applyEuler(truckRef.current!.rotation);
            const targetPos = truckPos.current.clone().add(offset);
            
            cameraRef.current.position.lerp(targetPos, dt * 4);
            
            // Look slightly ahead of the truck
            const lookOffset = new THREE.Vector3(0, 0, 10);
            lookOffset.applyEuler(truckRef.current!.rotation);
            const lookAtTarget = truckPos.current.clone().add(lookOffset);
            
            cameraRef.current.lookAt(lookAtTarget);
        }
    }

    // TRAFFIC LOGIC
    if (trafficGroupRef.current && mode.current === 'HIGHWAY') {
        trafficData.current.forEach((car, i) => {
             const mesh = trafficGroupRef.current!.children[i];
             if (!mesh) return;

             const carSpeedMs = (car.speed / 3.6);
             car.z += carSpeedMs * dt;

             if (car.z < truckPos.current.z - 100) {
                 car.z = truckPos.current.z + 800 + Math.random() * 400;
                 const lanes = [-8, -4, 4, 8];
                 
                 // Respawn Logic
                 const newLane = lanes[Math.floor(Math.random() * lanes.length)];
                 const isSlow = Math.abs(newLane) === 8;
                 
                 car.x = newLane;
                 
                 // Adjust speed/type on respawn
                 if (car.type === 'rickshaw' || car.type === 'motorcycle') {
                     car.speed = 40 + Math.random() * 20;
                     if (!isSlow) car.x = Math.random() > 0.5 ? 8 : -8; // Force slow lane
                 } else if (car.type === 'mehran') {
                     car.speed = 60 + Math.random() * 40;
                 } else {
                     car.speed = 80 + Math.random() * 40;
                 }
             }

             mesh.position.set(car.x, 0, car.z);
             
             // Simple Box Collision Detection
             const width = (car.type === 'motorcycle') ? 0.5 : (car.type === 'rickshaw') ? 1.5 : 2.5;
             if (Math.abs(car.z - truckPos.current.z) < 6 && Math.abs(car.x - truckPos.current.x) < (1.2 + width/2)) {
                 velocity.current.z *= 0.8; 
                 onStatsUpdate(frameCount.current); 
                 truckPos.current.x += (truckPos.current.x - car.x) * 0.5;
             }
        });
    }

    totalDistance.current += velocity.current.z * dt;
    if (fuel.current > 0) {
        const burnRate = buffs.fuelEfficiency ? 0.48 : 0.8; 
        fuel.current -= (velocity.current.length() / 33) * burnRate * dt;
    }
    
    frameCount.current += 1;
    if (frameCount.current % 6 === 0) {
        const distKm = totalDistance.current / 1000;
        onSpeedUpdate(velocity.current.z * 3.6); 
        onFuelUpdate(fuel.current);
        onDistUpdate(distKm); 
        setDisplayDist(distKm);
    }

    const viewDistance = 1200;
    if (truckPos.current.z > maxGeneratedOffset.current - viewDistance) {
        const nextOffset = maxGeneratedOffset.current + 200;
        let nextType: 'HIGHWAY' | 'SERVICE_AREA' = 'HIGHWAY';

        if (nextOffset - lastStationDist.current > 2500) {
            nextType = 'SERVICE_AREA';
            lastStationDist.current = nextOffset;
            serviceAreaBounds.current = { zStart: nextOffset, zEnd: nextOffset + 200 };
        }

        maxGeneratedOffset.current = nextOffset;

        setRoadSegments(prev => {
            const newSegments = [...prev, { offset: nextOffset, type: nextType }];
            return newSegments.filter(seg => seg.offset > truckPos.current.z - 400);
        });
    }
  });

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 5, -10]} fov={60} />
      <Environment isNight={isNight} />
      <EnvironmentMap preset={isNight ? "city" : "sunset"} background={false} blur={0.6} />
      
      {showShop && <ShopUI onClose={() => setShowShop(false)} onBuyBuff={handleBuyBuff} />}
      {notification && <NotificationUI message={notification} />}
      {isRefueling && <NotificationUI message="REFUELING..." />}
      
      {/* NEW: GPS Navigation Unit */}
      <GPSNavigation truckZ={truckPos.current.z} segments={roadSegments} totalDistanceKm={displayDist} />

      <group ref={truckRef}>
        <Truck 
          position={[0, 0, 0]} 
          rotation={[0, 0, 0]} 
          slogan={slogan} 
          steeringRef={steering}
          speedRef={{ current: velocity.current.z * 3.6 }} 
          isBraking={(currentBrake.current > 0.1) && mode.current === 'HIGHWAY'}
          isNight={isNight}
          isHorn={hornStartTime.current !== null || isHornTriggered}
          cargoSway={-steering.current * 0.5} 
        />
        {isNight && (
             <>
                <spotLight position={[1, 2, 3]} angle={0.4} penumbra={0.4} intensity={8} distance={200} castShadow target-position={[2, 0, 80]} />
                <spotLight position={[-1, 2, 3]} angle={0.4} penumbra={0.4} intensity={8} distance={200} castShadow target-position={[-2, 0, 80]} />
             </>
        )}
      </group>

      <group ref={trafficGroupRef}>
          {initializedTraffic.current && trafficData.current.map((car, i) => (
              <TrafficMesh key={i} type={car.type} color={car.color} isNight={isNight} />
          ))}
      </group>

      {roadSegments.map((seg) => (
        <Road key={seg.offset} segment={seg} aiBillboards={aiBillboards} />
      ))}
    </>
  );
};

export const GameCanvas: React.FC<GameCanvasProps> = (props) => {
  return (
    <Canvas shadows dpr={[1, 1.5]} gl={{ toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}>
      <Suspense fallback={<Loader />}>
        <GameLoop {...props} />
      </Suspense>
    </Canvas>
  );
};
