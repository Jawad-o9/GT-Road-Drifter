import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';

interface TruckProps {
  position: [number, number, number];
  rotation: [number, number, number];
  slogan: string;
  steeringRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  isBraking: boolean;
  isNight: boolean;
  isHorn: boolean;
  cargoSway: number; 
}

export const Truck: React.FC<TruckProps> = ({ position, rotation, slogan, steeringRef, speedRef, isBraking, isNight, isHorn, cargoSway }) => {
  const chassisRef = useRef<THREE.Group>(null);
  const cabinRef = useRef<THREE.Group>(null);
  const cargoRef = useRef<THREE.Group>(null);
  
  const chainRefs = useRef<THREE.Object3D[]>([]);

  useFrame((state) => {
    if (chassisRef.current && cabinRef.current && cargoRef.current) {
      let speed = speedRef.current;
      if(isNaN(speed)) speed = 0;

      const rumbleBase = Math.sin(state.clock.elapsedTime * (5 + speed * 0.05)) * 0.001 * speed;
      const hornRumble = isHorn ? Math.sin(state.clock.elapsedTime * 60) * 0.08 : 0;
      
      chassisRef.current.position.y = rumbleBase + hornRumble;
      
      const tilt = steeringRef.current || 0;
      const targetRoll = tilt * 0.05; 
      
      const currentRotZ = cabinRef.current.rotation.z || 0;
      cabinRef.current.rotation.z = THREE.MathUtils.lerp(currentRotZ, targetRoll, 0.05);
      
      const currentCargoRotZ = cargoRef.current.rotation.z || 0;
      cargoRef.current.rotation.z = THREE.MathUtils.lerp(currentCargoRotZ, cargoSway * 1.2, 0.03);

      let targetPitch = 0;
      if (isBraking) targetPitch = -0.05; 
      else if (speed > 5) targetPitch = 0.02; 
      
      const currentRotX = chassisRef.current.rotation.x || 0;
      chassisRef.current.rotation.x = THREE.MathUtils.lerp(currentRotX, targetPitch, 0.02);
      
      chainRefs.current.forEach((chain, i) => {
          if(chain) {
              const sway = Math.sin(state.clock.elapsedTime * 10 + i) * (0.05 + speed * 0.002);
              const centrifugal = -tilt * 0.8;
              chain.rotation.z = THREE.MathUtils.lerp(chain.rotation.z, centrifugal + sway, 0.1);
              chain.rotation.x = THREE.MathUtils.lerp(chain.rotation.x, -(speed * 0.01), 0.1);
          }
      });
    }
  });

  // Procedural Geometry Generation for Bedford Profile
  const cabinShape = useMemo(() => {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(2.2, 0); 
      shape.lineTo(2.2, 0.8); 
      shape.quadraticCurveTo(2.2, 1.4, 1.5, 1.6); 
      shape.lineTo(1.0, 2.2); 
      shape.quadraticCurveTo(0.5, 2.3, 0, 2.3); 
      shape.lineTo(0, 0); 
      return shape;
  }, []);

  const extrudeSettings = {
      steps: 1,
      depth: 2.2,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.1,
      bevelSegments: 3
  };

  const materials = useMemo(() => ({
    // High detail PBR paint with slight metallic flake for truck art effect
    paintRed: new THREE.MeshPhysicalMaterial({ color: '#e60000', roughness: 0.2, metalness: 0.1, clearcoat: 1.0 }),
    paintBlue: new THREE.MeshPhysicalMaterial({ color: '#0044cc', roughness: 0.2, metalness: 0.1, clearcoat: 1.0 }),
    paintGreen: new THREE.MeshPhysicalMaterial({ color: '#008800', roughness: 0.2, metalness: 0.1, clearcoat: 1.0 }),
    paintYellow: new THREE.MeshPhysicalMaterial({ color: '#ffcc00', roughness: 0.3, metalness: 0.1 }),
    wood: new THREE.MeshStandardMaterial({ color: '#5C4033', roughness: 0.9 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#aaaaaa', roughness: 0.1, metalness: 1.0 }), 
    tire: new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: '#cccccc', roughness: 0.3, metalness: 0.8 }),
    chassis: new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.7 }),
    
    glass: new THREE.MeshPhysicalMaterial({ color: '#111', roughness: 0, transmission: 0.2, thickness: 0.5 }),
    lightOn: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 5 }),
    lightOff: new THREE.MeshStandardMaterial({ color: '#888', roughness: 0.2 }),
    brakeOn: new THREE.MeshStandardMaterial({ color: '#f00', emissive: '#f00', emissiveIntensity: 5 }),
    brakeOff: new THREE.MeshStandardMaterial({ color: '#500', roughness: 0.4 }),
    
    chamak: new THREE.MeshStandardMaterial({ color: '#0ff', emissive: '#0ff', emissiveIntensity: 0.5 }),
    slate: new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.9 })
  }), []);

  const wheelPositions: [number, number, number][] = [
    [-1.2, 0.55, 2.2], [1.2, 0.55, 2.2], 
    [-1.2, 0.55, -2], [1.2, 0.55, -2],   
    [-1.2, 0.55, -0.8], [1.2, 0.55, -0.8] 
  ];

  return (
    <group position={position} rotation={rotation}>
      <group ref={chassisRef}>
        
        {/* Chassis Frame */}
        <mesh position={[0.6, 0.6, 0]}>
            <boxGeometry args={[0.15, 0.2, 7.5]} />
            <primitive object={materials.chassis} />
        </mesh>
        <mesh position={[-0.6, 0.6, 0]}>
            <boxGeometry args={[0.15, 0.2, 7.5]} />
            <primitive object={materials.chassis} />
        </mesh>

        {/* Wheels with Colored Hubs */}
        {wheelPositions.map((pos, i) => (
            <group key={i} position={pos} rotation={[0, 0, Math.PI / 2]}>
                <mesh castShadow>
                    <cylinderGeometry args={[0.55, 0.55, 0.5, 32]} />
                    <primitive object={materials.tire} />
                </mesh>
                <mesh position={[0, 0.05, 0]}>
                    <cylinderGeometry args={[0.35, 0.35, 0.45, 16]} />
                    <primitive object={materials.rim} />
                </mesh>
                {/* Decorative Hubcap */}
                <mesh position={[0, 0.26, 0]}>
                    <cylinderGeometry args={[0.1, 0.1, 0.1]} />
                    <primitive object={i % 2 === 0 ? materials.paintRed : materials.paintGreen} />
                </mesh>
            </group>
        ))}

        {/* === SMOOTH CABIN === */}
        <group ref={cabinRef} position={[0, 0.8, 2.2]}>
            <group rotation={[0, Math.PI, 0]} position={[1.1, 0, 1.8]}>
                 <mesh castShadow receiveShadow rotation={[0, 0, 0]}>
                     <extrudeGeometry args={[cabinShape, extrudeSettings]} />
                     <primitive object={materials.paintRed} />
                 </mesh>
            </group>

            {/* Side Decorative Panels on Cabin */}
            <mesh position={[1.15, 0.5, 1.0]} rotation={[0, 0, 0]}>
                <boxGeometry args={[0.1, 1.5, 1.8]} />
                <primitive object={materials.paintYellow} />
            </mesh>
            <mesh position={[-1.15, 0.5, 1.0]} rotation={[0, 0, 0]}>
                <boxGeometry args={[0.1, 1.5, 1.8]} />
                <primitive object={materials.paintYellow} />
            </mesh>

            {/* Grille & Lights */}
            <mesh position={[0, 0.2, 1.7]} rotation={[-0.1, 0, 0]}>
                <boxGeometry args={[1.8, 0.6, 0.2]} />
                <primitive object={materials.chrome} />
            </mesh>
            
            <mesh position={[-0.8, 0.2, 1.75]} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} rotation={[Math.PI/2, 0, 0]} />
                <primitive object={isNight ? materials.lightOn : materials.lightOff} />
            </mesh>
            <mesh position={[0.8, 0.2, 1.75]} rotation={[0, 0, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} rotation={[Math.PI/2, 0, 0]} />
                <primitive object={isNight ? materials.lightOn : materials.lightOff} />
            </mesh>

            <mesh position={[0, 1.4, 1.0]} rotation={[-0.4, 0, 0]}>
                <boxGeometry args={[2.0, 0.8, 0.1]} />
                <primitive object={materials.glass} />
            </mesh>

            {/* THE CROWN (Taj) - Detailed */}
            <group position={[0, 2.2, 0.5]} rotation={[-0.2, 0, 0]}>
                 <mesh>
                     <cylinderGeometry args={[1.5, 0.8, 0.1, 16, 1, false, 0, Math.PI]} rotation={[0, 0, Math.PI/2]} />
                     <primitive object={materials.paintGreen} />
                 </mesh>
                 {/* Layers of Taj */}
                 <mesh position={[0, 0.1, 0]}>
                     <cylinderGeometry args={[1.3, 0.7, 0.1, 16, 1, false, 0, Math.PI]} rotation={[0, 0, Math.PI/2]} />
                     <primitive object={materials.paintRed} />
                 </mesh>
                 {[-0.6, -0.3, 0, 0.3, 0.6].map((x, i) => (
                     <mesh key={i} position={[x * 2, 0.6, 0]} rotation={[0, 0, -x]}>
                         <boxGeometry args={[0.1, 0.8, 0.05]} />
                         <primitive object={materials.chamak} />
                     </mesh>
                 ))}
            </group>
        </group>

        {/* === CARGO BED === */}
        <group ref={cargoRef} position={[0, 2.0, -1]}>
            {/* Main Box */}
            <mesh castShadow receiveShadow position={[0, 0.4, 0]}>
                <boxGeometry args={[2.5, 3.0, 5.5]} />
                <primitive object={materials.wood} />
            </mesh>
            
            {/* Prow/Lut (Overhang) */}
            <mesh position={[0, 1.6, 3.2]}>
                <boxGeometry args={[2.5, 0.8, 1.5]} />
                <primitive object={materials.paintBlue} />
            </mesh>

            {/* Intricate Side Panels (Simulating Painted Wood) */}
            <group position={[1.26, 0.4, 0]}>
                <mesh>
                    <boxGeometry args={[0.1, 2.8, 5.4]} />
                    <primitive object={materials.paintRed} />
                </mesh>
                {/* Patterns */}
                {[0, 1, 2].map(k => (
                    <mesh key={k} position={[0.02, 0, (k-1)*1.5]} rotation={[0,0,Math.PI/4]}>
                        <boxGeometry args={[0.05, 1.5, 1.5]} />
                        <primitive object={materials.paintYellow} />
                    </mesh>
                ))}
            </group>
            
            <group position={[-1.26, 0.4, 0]}>
                <mesh>
                    <boxGeometry args={[0.1, 2.8, 5.4]} />
                    <primitive object={materials.paintRed} />
                </mesh>
                {[0, 1, 2].map(k => (
                    <mesh key={k} position={[-0.02, 0, (k-1)*1.5]} rotation={[0,0,Math.PI/4]}>
                        <boxGeometry args={[0.05, 1.5, 1.5]} />
                        <primitive object={materials.paintYellow} />
                    </mesh>
                ))}
            </group>

            {/* Rear Gate & Poetry */}
            <group position={[0, 0.4, -2.76]}>
                <mesh>
                    <boxGeometry args={[2.4, 2.8, 0.1]} />
                    <primitive object={materials.paintGreen} />
                </mesh>
                
                {/* Slate */}
                <mesh position={[0, 0.5, 0.06]}>
                    <planeGeometry args={[2.0, 1.2]} />
                    <primitive object={materials.slate} />
                </mesh>

                {/* Poetry Text - Moved to Z=0.1 to prevent clipping */}
                <Text
                    position={[0, 0.5, 0.1]} 
                    fontSize={0.35}
                    maxWidth={1.9}
                    textAlign="center"
                    color="#FFFF00"
                    outlineWidth={0.02}
                    outlineColor="#000000"
                    anchorX="center"
                    anchorY="middle"
                    font="https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Mu4mxP.ttf"
                >
                    {slogan ? slogan.replace('/', '\n') : "LOADING..."}
                </Text>

                {/* Chains */}
                {[-1, -0.6, -0.2, 0.2, 0.6, 1].map((x, i) => (
                    <group 
                        key={i} 
                        position={[x, -1.4, 0]} 
                        ref={(el) => { if(el) chainRefs.current[i] = el; }}
                    >
                        <mesh position={[0, -0.25, 0]}>
                            <cylinderGeometry args={[0.02, 0.02, 0.5]} />
                            <primitive object={materials.chrome} />
                        </mesh>
                        <mesh position={[0, -0.5, 0]}>
                            <sphereGeometry args={[0.06]} />
                            <primitive object={materials.paintRed} />
                        </mesh>
                    </group>
                ))}
            </group>
        </group>

      </group>
    </group>
  );
};