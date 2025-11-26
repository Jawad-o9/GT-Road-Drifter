import React, { useMemo, useRef } from 'react';
import { Text, shaderMaterial } from '@react-three/drei';
import { extend, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoadSegmentData, M1_LANDMARKS } from '../types';

interface RoadProps {
  segment: RoadSegmentData;
  aiBillboards: string[];
}

// ... (AsphaltMaterial & WheatMaterial shaders remain the same)
// ... (shader declarations remain the same)

// === Custom Asphalt Shader ===
const AsphaltMaterial = shaderMaterial(
  { 
      time: 0, 
      color: new THREE.Color('#2a2a2a'),
      uGlobalZ: 0,
      uLength: 200
  },
  `
    varying vec2 vUv;
    varying vec3 vWorldPosition;
    void main() {
      vUv = uv;
      vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vWorldPosition = worldPosition.xyz;
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }
  `,
  `
    uniform float time;
    uniform vec3 color;
    uniform float uGlobalZ;
    uniform float uLength;
    varying vec2 vUv;
    varying vec3 vWorldPosition;

    float hash(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }

    float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    void main() {
      float worldZ = vWorldPosition.z;
      float grain = noise(vec2(vUv.x * 100.0, worldZ * 0.5));
      float patches = noise(vec2(vUv.x * 5.0, worldZ * 0.05));
      float oil = noise(vec2(vUv.x * 2.0 + 10.0, worldZ * 0.02 + 5.0));
      
      vec3 finalColor = color;
      finalColor *= (0.8 + 0.3 * grain);
      finalColor = mix(finalColor, finalColor * 1.2, smoothstep(0.4, 0.6, patches));
      finalColor = mix(finalColor, finalColor * 0.7, smoothstep(0.6, 0.8, oil));
      
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `
);

const WheatMaterial = shaderMaterial(
    {
        time: 0,
        colorBase: new THREE.Color('#e0c068'),
        colorTip: new THREE.Color('#ffebb0'),
        uLayer: 0, 
    },
    `
      varying vec2 vUv;
      varying vec3 vPos;
      uniform float time;
      uniform float uLayer;
      
      void main() {
        vUv = uv;
        vPos = position;
        vec3 pos = position;
        float wind = sin(time * 1.5 + pos.x * 0.1 + pos.z * 0.1) * 0.5;
        float windGust = sin(time * 0.8 + pos.x * 0.05) * 1.0;
        float sway = (wind + windGust) * (uLayer * uLayer) * 2.0;
        pos.x += sway;
        pos.z += sway * 0.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    `
      uniform vec3 colorBase;
      uniform vec3 colorTip;
      uniform float uLayer;
      varying vec2 vUv;
      
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        float n = hash(vUv * vec2(200.0, 200.0));
        float threshold = 0.2 + (uLayer * 0.75);
        if (n < threshold) discard;
        vec3 color = mix(colorBase, colorTip, uLayer);
        if (uLayer < 0.2) color *= 0.7;
        gl_FragColor = vec4(color, 1.0);
      }
    `
);

extend({ AsphaltMaterial, WheatMaterial });

declare module "@react-three/fiber" {
  interface ThreeElements {
    asphaltMaterial: any;
    wheatMaterial: any;
  }
}

const seededRandom = (seed: number) => {
    const x = Math.sin(seed) * 10000;
    return x - Math.floor(x);
}

// === Components ===

const SideBarrier = ({ position, length }: { position: [number, number, number], length: number }) => {
    return (
        <group position={position}>
            <mesh position={[0, 0.6, length/2]} castShadow receiveShadow>
                <boxGeometry args={[0.5, 1.2, length]} />
                <meshStandardMaterial color="#b0b0b0" roughness={0.8} />
            </mesh>
        </group>
    )
}

const CatEyes = ({ position, length }: { position: [number, number, number], length: number }) => {
    return (
        <group position={position}>
            {Array.from({ length: Math.floor(length / 10) }).map((_, i) => (
                <mesh key={i} position={[0, 0.08, i * 10 + 5]}>
                    <boxGeometry args={[0.15, 0.05, 0.15]} />
                    <meshStandardMaterial color="white" emissive="white" emissiveIntensity={2} />
                </mesh>
            ))}
        </group>
    )
}

const WheatField = ({ position, width, length }: { position: [number, number, number], width: number, length: number }) => {
    const materialsRef = useRef<THREE.ShaderMaterial[]>([]);
    useFrame((state) => {
        materialsRef.current.forEach(mat => {
            if (mat) mat.uniforms.time.value = state.clock.elapsedTime;
        });
    });
    const layers = 8; 
    return (
        <group position={position}>
            <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, -0.1, 0]}>
                <planeGeometry args={[width, length]} />
                <meshStandardMaterial color="#594d38" roughness={1} />
            </mesh>
            {Array.from({length: layers}).map((_, i) => (
                 <mesh key={i} position={[0, i * 0.25, 0]} rotation={[-Math.PI/2, 0, 0]}>
                    <planeGeometry args={[width, length]} />
                    <wheatMaterial 
                        ref={(el: THREE.ShaderMaterial) => materialsRef.current[i] = el}
                        uLayer={i / (layers - 1)} 
                        colorBase="#7d6e43" 
                        colorTip="#d4b85e" 
                        transparent 
                        depthWrite={false} 
                        side={THREE.DoubleSide}
                    />
                 </mesh>
            ))}
        </group>
    )
}

const RoadsideVendor = ({ position, seed }: { position: [number, number, number], seed: number }) => {
    const type = Math.floor(seededRandom(seed) * 3);
    const color = ["#ff0000", "#00ff00", "#0000ff"][type];
    return (
        <group position={position} rotation={[0, seededRandom(seed+1) * 0.5, 0]}>
            <mesh position={[0, 0.5, 0]} castShadow>
                <boxGeometry args={[3, 1, 1.5]} />
                <meshStandardMaterial color="#8b4513" />
            </mesh>
            <mesh position={[0, 2.2, 0]}>
                 <coneGeometry args={[2, 1.2, 4]} />
                 <meshStandardMaterial color={color} />
            </mesh>
            <Text position={[0, 2.8, 0]} fontSize={0.6} color="white" outlineWidth={0.05} outlineColor="black">
                {type === 0 ? "CHAI" : type === 1 ? "FRUIT" : "TIRES"}
            </Text>
        </group>
    )
}

// === UPDATED SERVICE STATION AREA ===
const ServiceStation = ({ position }: { position: [number, number, number] }) => {
    const ringRef = useRef<THREE.Mesh>(null);
    useFrame((state) => {
        if(ringRef.current) {
            ringRef.current.rotation.z += 0.01;
            const s = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
            ringRef.current.scale.set(s, s, 1);
        }
    });

    return (
        <group position={position}>
            {/* Main Asphalt Parking Lot */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
                <planeGeometry args={[80, 150]} />
                <meshStandardMaterial color="#333" roughness={0.9} />
            </mesh>

            {/* Perimeter Curb */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
                <planeGeometry args={[82, 152]} />
                <meshStandardMaterial color="#888" />
            </mesh>

            {/* Main Building (Tuck Shop) */}
            <group position={[0, 0, -40]}>
                <mesh position={[0, 4, 0]} castShadow>
                    <boxGeometry args={[40, 8, 15]} />
                    <meshStandardMaterial color="#f0f0f0" />
                </mesh>
                <mesh position={[0, 5, 7.6]}>
                    <planeGeometry args={[30, 3]} />
                    <meshStandardMaterial color="#003366" />
                </mesh>
                <Text position={[0, 5, 7.7]} fontSize={1.5} color="white">SERVICE AREA & MASJID</Text>
                
                {/* Shop Door */}
                <mesh position={[0, 1.5, 7.6]}>
                    <planeGeometry args={[4, 3]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
                
                {/* Interaction Zone */}
                <group position={[0, 0.1, 12]}>
                     <mesh rotation={[-Math.PI/2, 0, 0]} ref={ringRef}>
                        <ringGeometry args={[3, 3.5, 32]} />
                        <meshBasicMaterial color="#00ff00" transparent opacity={0.6} />
                    </mesh>
                    <Text position={[0, 2, 0]} fontSize={0.8} color="#00ff00" outlineWidth={0.05} outlineColor="black">
                        SHOP HERE
                    </Text>
                </group>
            </group>

            {/* Masjid (Small Mosque) */}
            <group position={[-25, 0, -20]}>
                <mesh position={[0, 3, 0]} castShadow>
                    <boxGeometry args={[10, 6, 10]} />
                    <meshStandardMaterial color="white" />
                </mesh>
                <mesh position={[0, 7, 0]} castShadow>
                    <sphereGeometry args={[3.5]} />
                    <meshStandardMaterial color="white" />
                </mesh>
                <mesh position={[4, 6, 4]} castShadow>
                    <cylinderGeometry args={[0.5, 0.5, 12]} />
                    <meshStandardMaterial color="white" />
                </mesh>
            </group>

            {/* Fuel Pumps Island */}
            <group position={[20, 0, 20]}>
                <mesh position={[0, 6, 0]} castShadow>
                    <boxGeometry args={[20, 1, 10]} />
                    <meshStandardMaterial color="#006600" />
                </mesh>
                <mesh position={[-8, 3, 0]}><cylinderGeometry args={[0.5, 0.5, 6]} /><meshStandardMaterial color="#ccc" /></mesh>
                <mesh position={[8, 3, 0]}><cylinderGeometry args={[0.5, 0.5, 6]} /><meshStandardMaterial color="#ccc" /></mesh>
                
                {[-5, 0, 5].map((x, i) => (
                    <group key={i} position={[x, 0, 0]}>
                        <mesh position={[0, 1.5, 0]} castShadow>
                             <boxGeometry args={[1.5, 3, 1]} />
                             <meshStandardMaterial color="#f0f0f0" />
                        </mesh>
                        <Text position={[0, 2.5, 0.52]} fontSize={0.3} color="yellow">DIESEL</Text>
                    </group>
                ))}
            </group>

            {/* Parking Lines */}
            {[-1, 0, 1].map(i => (
                <mesh key={i} rotation={[-Math.PI/2, 0, 0]} position={[-15, 0.06, i * 10 + 40]}>
                    <planeGeometry args={[8, 4]} />
                    <meshBasicMaterial color="black" /> 
                </mesh>
            ))}
            {[-1, 0, 1].map(i => (
                <mesh key={i} rotation={[-Math.PI/2, 0, 0]} position={[-15, 0.07, i * 10 + 40]}>
                    <ringGeometry args={[0, 3, 4, 1, 0, 6.28]} />
                    <meshBasicMaterial color="white" wireframe />
                </mesh>
            ))}

            {/* Street Lights */}
            {[ [-30, -30], [30, -30], [-30, 50], [30, 50] ].map((pos, i) => (
                <group key={i} position={[pos[0], 0, pos[1]]}>
                    <mesh position={[0, 6, 0]}><cylinderGeometry args={[0.2, 0.2, 12]} /><meshStandardMaterial color="#555" /></mesh>
                    <mesh position={[2, 11, 0]}><boxGeometry args={[4, 0.5, 1]} /><meshStandardMaterial color="#555" /></mesh>
                    <pointLight position={[3, 10, 0]} intensity={5} distance={30} color="#ffaa00" />
                </group>
            ))}
        </group>
    )
}

// ... (Billboard, HighwaySign, PoliceCar, Minar, RockFormation, Vegetation remain the same)
// ... (but ensure correct imports/exports if truncated in chat, assume they exist from previous context)

// Re-declare these for file completeness if they were in previous file content
const Billboard = ({ position, text, color, textureUrl }: { position: [number, number, number], text: string, color: string, textureUrl?: string }) => {
    const texture = useMemo(() => {
        if (!textureUrl) return null;
        const t = new THREE.TextureLoader().load(textureUrl);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }, [textureUrl]);
    
    return (
        <group position={position} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 4, 0]} castShadow>
                <cylinderGeometry args={[0.3, 0.3, 8]} />
                <meshStandardMaterial color="#444" />
            </mesh>
            <mesh position={[0, 7, 0.4]} >
                <boxGeometry args={[7, 4, 0.2]} />
                <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0, 7, 0.52]} >
                <planeGeometry args={[6.6, 3.6]} />
                {texture ? <meshBasicMaterial map={texture} /> : <meshStandardMaterial color={color} />}
            </mesh>
            {!texture && <Text position={[0, 7, 0.53]} fontSize={0.5} color="white">{text}</Text>}
        </group>
    );
};

const HighwaySign = ({ position, text, subText }: { position: [number, number, number], text: string, subText: string }) => {
    return (
        <group position={position} rotation={[0, Math.PI, 0]}>
            <mesh position={[-10, 4, 0]} castShadow>
                <cylinderGeometry args={[0.4, 0.4, 9]} />
                <meshStandardMaterial color="#555" />
            </mesh>
            <mesh position={[10, 4, 0]} castShadow>
                <cylinderGeometry args={[0.4, 0.4, 9]} />
                <meshStandardMaterial color="#555" />
            </mesh>
            <mesh position={[0, 7.5, 0]}>
                <boxGeometry args={[22, 0.8, 0.8]} />
                <meshStandardMaterial color="#444" />
            </mesh>
            <mesh position={[0, 6.5, 0.4]}>
                <boxGeometry args={[14, 3.5, 0.1]} />
                <meshStandardMaterial color="#006400" roughness={0.4} /> 
            </mesh>
            <mesh position={[0, 6.5, 0.46]}>
                 <planeGeometry args={[13.8, 3.3]} />
                 <meshStandardMaterial color="#006400" roughness={0.4} />
            </mesh>
            <mesh position={[0, 6.5, 0.455]}>
                 <planeGeometry args={[13.9, 3.4]} />
                 <meshBasicMaterial color="white" />
            </mesh>
            <Text position={[0, 7.2, 0.5]} fontSize={1.1} color="white" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="black">
                {text}
            </Text>
            <Text position={[0, 6, 0.5]} fontSize={0.7} color="white" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="black">
                {subText}
            </Text>
        </group>
    );
};

const PoliceCar = ({ position, rotation }: { position: [number, number, number], rotation: [number, number, number] }) => {
    return (
        <group position={position} rotation={rotation}>
            <mesh position={[0, 0.5, 0]} castShadow>
                <boxGeometry args={[1.8, 0.8, 4.2]} />
                <meshStandardMaterial color="white" />
            </mesh>
            {/* ... (Detailed Police Car geometry) */}
            <mesh position={[0, 1.1, -0.2]}>
                <boxGeometry args={[1.6, 0.7, 2]} />
                <meshStandardMaterial color="white" />
            </mesh>
            <mesh position={[0, 1.1, -0.2]}>
                 <boxGeometry args={[1.62, 0.6, 1.8]} />
                 <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0, 0.91, 1.2]} rotation={[-0.1, 0, 0]}>
                 <planeGeometry args={[1.4, 1.2]} />
                 <meshStandardMaterial color="#FFD700" />
            </mesh>
             <mesh position={[0, 0.91, -1.6]} rotation={[0.1, 0, 0]}>
                 <planeGeometry args={[1.4, 1.0]} />
                 <meshStandardMaterial color="#FFD700" />
            </mesh>
            <mesh position={[0, 1.5, 0]}>
                <boxGeometry args={[1.2, 0.15, 0.3]} />
                <meshStandardMaterial color="#333" />
            </mesh>
            <mesh position={[-0.4, 1.5, 0]}>
                <boxGeometry args={[0.4, 0.16, 0.31]} />
                <meshStandardMaterial color="blue" emissive="blue" emissiveIntensity={2} />
            </mesh>
            <mesh position={[0.4, 1.5, 0]}>
                <boxGeometry args={[0.4, 0.16, 0.31]} />
                <meshStandardMaterial color="red" emissive="red" emissiveIntensity={2} />
            </mesh>
        </group>
    )
}

const Minar = ({ position }: { position: [number, number, number] }) => (
    <group position={position}>
        <mesh position={[0, 10, 0]} castShadow>
            <cylinderGeometry args={[1, 3, 20]} />
            <meshStandardMaterial color="#f0f0f0" />
        </mesh>
        <mesh position={[0, 20, 0]}>
             <sphereGeometry args={[2]} />
             <meshStandardMaterial color="white" />
        </mesh>
        <mesh position={[0, 2, 0]}>
             <cylinderGeometry args={[4, 5, 4, 6]} />
             <meshStandardMaterial color="#004400" />
        </mesh>
    </group>
)

const RockFormation = ({ position, seed }: { position: [number, number, number], seed: number }) => {
    const rocks = useMemo(() => {
        const arr = [];
        for(let i=0; i<5; i++) {
            arr.push({
                x: (seededRandom(seed+i) - 0.5) * 20,
                y: seededRandom(seed+i*2) * 5,
                z: (seededRandom(seed+i*3) - 0.5) * 20,
                scale: 2 + seededRandom(seed+i*4) * 4
            })
        }
        return arr;
    }, [seed]);

    return (
        <group position={position}>
            {rocks.map((r, i) => (
                <mesh key={i} position={[r.x, r.y, r.z]}>
                    <dodecahedronGeometry args={[r.scale]} />
                    <meshStandardMaterial color="#6e5e4e" roughness={1} />
                </mesh>
            ))}
        </group>
    )
}

const Vegetation = ({ offsetZ, width }: { offsetZ: number, width: number }) => {
    const trees = useMemo(() => {
        const items = [];
        const count = 16; 
        const seedBase = offsetZ * 0.1;
        for(let i=0; i<count; i++) {
            const r1 = seededRandom(seedBase + i * 1.1);
            const side = r1 > 0.5 ? 1 : -1;
            const x = side * (width/2 + 25 + seededRandom(seedBase + i) * 60); 
            const z = seededRandom(seedBase + i * 3.3) * 200;
            const scale = 0.8 + seededRandom(seedBase + i*4) * 3.5; 
            const type = seededRandom(seedBase + i * 2) > 0.7 ? 'bush' : 'tree';
            items.push({ x, z, scale, type });
        }
        return items;
    }, [width, offsetZ]);

    return (
        <group>
            {trees.map((t, i) => (
                <group key={i} position={[t.x, 0, t.z]}>
                    {t.type === 'tree' ? (
                        <>
                            <mesh position={[0, 1 * t.scale, 0]} castShadow>
                                <cylinderGeometry args={[0.2 * t.scale, 0.4 * t.scale, 2 * t.scale]} />
                                <meshStandardMaterial color="#5d4037" />
                            </mesh>
                            <mesh position={[0, 3 * t.scale, 0]}>
                                <sphereGeometry args={[1.5 * t.scale, 8, 8]} />
                                <meshStandardMaterial color="#1a472a" roughness={0.9} />
                            </mesh>
                        </>
                    ) : (
                        <mesh position={[0, 0.5 * t.scale, 0]}>
                             <sphereGeometry args={[1 * t.scale, 6, 6, 0, Math.PI * 2, 0, Math.PI/1.5]} />
                             <meshStandardMaterial color="#2d4c1e" roughness={1} />
                        </mesh>
                    )}
                </group>
            ))}
        </group>
    )
}

export const Road: React.FC<RoadProps> = ({ segment, aiBillboards }) => {
  const { offset, type } = segment;
  const length = 200;
  const width = 30; // 4 lanes
  const safeOffset = Math.max(0, offset);
  const seed = Math.floor(safeOffset / 200);
  
  const isServiceArea = type === 'SERVICE_AREA';
  const hasBillboard = !isServiceArea && seededRandom(seed + 2) > 0.6;
  const hasVendor = !isServiceArea && seededRandom(seed + 4) > 0.65;
  const vendorSide = seededRandom(seed + 5) > 0.5 ? 1 : -1;

  const hasSign = !isServiceArea && seededRandom(seed + 10) > 0.3; 
  let signText = "";
  let signSub = "";

  if (hasSign) {
    const locIndex = Math.floor(seededRandom(seed + 11) * M1_LANDMARKS.length);
    const loc = M1_LANDMARKS[locIndex];
    const distVar = Math.floor(seededRandom(seed) * 20);
    if (seededRandom(seed + 12) > 0.4) { 
        signText = loc.name;
        signSub = `${Math.abs(loc.distance - (offset / 1000) - distVar).toFixed(0)} KM`;
    } else {
         const msgs = [["SPEED LIMIT", "120"], ["WEAR SEATBELT", "SAVE LIVES"], ["M1 MOTORWAY", "ISLAMABAD"]];
         const msg = msgs[Math.floor(seededRandom(seed + 13) * msgs.length)];
         signText = msg[0];
         signSub = msg[1];
    }
  }

  const hasPolice = !isServiceArea && seededRandom(seed + 15) > 0.6; 
  const policeSide = seededRandom(seed + 16) > 0.5 ? 1 : -1;

  let landmark = null;
  if (!isServiceArea) {
      const landmarkRoll = Math.floor(seededRandom(seed + 3) * 10);
      if (landmarkRoll === 2) landmark = <Minar position={[50, 0, 120]} />;
      else if (landmarkRoll === 3 || landmarkRoll === 4) landmark = <RockFormation position={[45, 0, 100]} seed={seed} />;
  }

  const billboardTexture = aiBillboards.length > 0 ? aiBillboards[seed % aiBillboards.length] : undefined;
  const adText = ["ZONG 4G", "JAZZ", "TARINDA", "ASKARI", "SEATBELT"][seed % 5];
  const adColor = ["#e6007e", "#6f00ff", "#ff9900", "#008000", "#cc0000"][seed % 5];

  const asphaltRef = useRef<any>(null);
  useFrame((state) => {
    if (asphaltRef.current) {
        asphaltRef.current.uniforms.time.value = state.clock.elapsedTime;
        asphaltRef.current.uniforms.uGlobalZ.value = offset;
    }
  });

  return (
    <group position={[0, 0, offset]}>
        {/* Main Road */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, length / 2]} receiveShadow>
            <planeGeometry args={[width, length, 32, 32]} />
            <asphaltMaterial ref={asphaltRef} color="#333333" uLength={length} />
        </mesh>
        
        {/* Shoulders */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, length / 2]} receiveShadow>
            <planeGeometry args={[width + 12, length]} />
            <meshStandardMaterial color="#2d4c1e" roughness={1} />
        </mesh>

        {!isServiceArea && (
            <>
                <WheatField position={[-150, 0, length/2]} width={250} length={length} />
                <WheatField position={[150, 0, length/2]} width={250} length={length} />
                <SideBarrier position={[width/2 + 1, 0, 0]} length={length} />
                <SideBarrier position={[-(width/2 + 1), 0, 0]} length={length} />
                <CatEyes position={[3.75, 0, 0]} length={length} />
                <CatEyes position={[-3.75, 0, 0]} length={length} />
                <CatEyes position={[11.25, 0, 0]} length={length} />
                <CatEyes position={[-11.25, 0, 0]} length={length} />
            </>
        )}

        {isServiceArea && (
            <group>
                 {/* Exit Ramp Surface */}
                 <mesh rotation={[-Math.PI / 2, 0, -0.2]} position={[-22, 0.05, 20]}>
                     <planeGeometry args={[8, 80]} />
                     <meshStandardMaterial color="#333" />
                </mesh>
                {/* Chevron Markings */}
                <mesh rotation={[-Math.PI / 2, 0, -0.2]} position={[-22, 0.06, 20]}>
                     <planeGeometry args={[0.5, 70]} />
                     <meshBasicMaterial color="white" />
                </mesh>
                
                {/* The Service Station Complex */}
                <ServiceStation position={[-55, 0, 100]} />
            </group>
        )}

        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[200, -0.5, length / 2]} receiveShadow>
            <planeGeometry args={[300, length]} />
            <meshStandardMaterial color="#d4b85e" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-200, -0.5, length / 2]} receiveShadow>
            <planeGeometry args={[300, length]} />
            <meshStandardMaterial color="#d4b85e" roughness={1} />
        </mesh>

        <Vegetation offsetZ={offset} width={width} />
        {hasVendor && <RoadsideVendor position={[vendorSide * 22, 0, 50]} seed={seed} />}
        
        {Array.from({ length: 10 }).map((_, i) => (
            <group key={`mark-${i}`}>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, i * 20 + 10]}>
                    <planeGeometry args={[0.2, 6]} />
                    <meshBasicMaterial color="white" />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-7.5, 0.12, i * 20 + 10]}>
                    <planeGeometry args={[0.2, 6]} />
                    <meshBasicMaterial color="white" />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7.5, 0.12, i * 20 + 10]}>
                    <planeGeometry args={[0.2, 6]} />
                    <meshBasicMaterial color="white" />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[15, 0.12, i * 20 + 10]}>
                    <planeGeometry args={[0.3, 20]} />
                    <meshBasicMaterial color="#fab005" />
                </mesh>
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-15, 0.12, i * 20 + 10]}>
                    <planeGeometry args={[0.3, 20]} />
                    <meshBasicMaterial color="#fab005" />
                </mesh>
            </group>
        ))}

        {landmark}
        {hasSign && <HighwaySign position={[0, 0, 100]} text={signText} subText={signSub} />}
        {hasPolice && <PoliceCar position={[policeSide * 20, 0, 80]} rotation={[0, policeSide === 1 ? -0.2 : 0.2, 0]} />}
        {hasBillboard && <Billboard position={[((seed % 2 === 0 ? 1 : -1) * 40), 0, 150]} text={adText} color={adColor} textureUrl={billboardTexture} />}
    </group>
  );
};