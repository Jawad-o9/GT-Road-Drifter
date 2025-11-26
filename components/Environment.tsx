import React, { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sky, Stars, Cloud } from '@react-three/drei';
import * as THREE from 'three';

interface EnvironmentProps {
  isNight: boolean;
}

const MovingGround = ({ isNight }: { isNight: boolean }) => {
    const groupRef = useRef<THREE.Group>(null);
    const { camera } = useThree();

    // Procedural placement of distant mountains only
    const scenery = useMemo(() => {
        const items = [];
        // Mountains
        for(let i=0; i<30; i++) {
             const angle = (i / 30) * Math.PI * 2;
             const dist = 600 + Math.random() * 200;
             items.push({
                 position: [Math.cos(angle) * dist, 50, Math.sin(angle) * dist] as [number, number, number],
                 scale: [100 + Math.random() * 200, 100 + Math.random() * 150, 100] as [number, number, number]
             });
        }
        return items;
    }, []);

    useFrame(() => {
        if (groupRef.current) {
            groupRef.current.position.z = camera.position.z;
        }
    });

    return (
        <group ref={groupRef}>
             {/* Main Ground */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]} receiveShadow>
                <planeGeometry args={[2000, 2000]} />
                <meshStandardMaterial color={isNight ? "#050a05" : "#e0cda8"} roughness={1} />
            </mesh>
            
            {/* Distant Vegetation Patches */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
                 <planeGeometry args={[2000, 2000]} />
                 <meshStandardMaterial color={isNight ? "#0a1f0a" : "#5d6e5a"} transparent opacity={0.6} />
            </mesh>

            {scenery.map((item, i) => (
                <mesh key={i} position={item.position}>
                    <coneGeometry args={[item.scale[0], item.scale[1], 5]} />
                    <meshStandardMaterial color={isNight ? "#020205" : "#8b7e66"} />
                </mesh>
            ))}
        </group>
    )
}

export const Environment: React.FC<EnvironmentProps> = ({ isNight }) => {
  return (
    <>
      <fog attach="fog" args={[isNight ? '#050a10' : '#d4e4ff', 50, 600]} />
      
      <Sky
        distance={450000}
        sunPosition={isNight ? [0, -10, -100] : [100, 40, 50]}
        inclination={0}
        azimuth={0.25}
        turbidity={10}
        rayleigh={isNight ? 0.1 : 2}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
      />
      
      {isNight && <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />}
      {!isNight && <Cloud opacity={0.5} speed={0.4} bounds={[100, 10, 100]} segments={20} position={[0, 40, -100]} />}

      {/* Lights */}
      <ambientLight intensity={isNight ? 0.2 : 0.7} />
      
      <directionalLight 
        position={[50, 100, 50]} 
        intensity={isNight ? 0.2 : 1.5} 
        castShadow 
        shadow-mapSize={[2048, 2048]} 
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-bias={-0.0005}
      />
      
      <MovingGround isNight={isNight} />
    </>
  );
};