import { useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, MeshDistortMaterial, Sparkles, Environment } from '@react-three/drei';
import * as THREE from 'three';

/* ============================================================
   LOGIN SCENE — 100% UNCHANGED ORIGINAL 3D CRYSTAL GLOBE
   ============================================================ */
const PopInCrystalGlobe = ({ is2FA }) => {
  const outerCrystalRef = useRef();
  const innerCoreRef = useRef();
  const wireframeCageRef = useRef();
  const { viewport } = useThree();

  const isMobile = viewport.width < 5.5;
  const isTablet = viewport.width >= 5.5 && viewport.width < 8;

  const posX = isMobile ? 0 : isTablet ? 0.2 : 0.45;
  const posY = isMobile ? 0.15 : -0.05;
  const baseScale = isMobile ? 1.4 : isTablet ? 1.75 : 2.1;

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    if (outerCrystalRef.current) {
      outerCrystalRef.current.rotation.x = THREE.MathUtils.lerp(
        outerCrystalRef.current.rotation.x,
        t * 0.22 + state.pointer.y * 0.45,
        0.05
      );
      outerCrystalRef.current.rotation.y = THREE.MathUtils.lerp(
        outerCrystalRef.current.rotation.y,
        t * 0.32 + state.pointer.x * 0.45,
        0.05
      );
    }

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y = -t * 0.45;
      innerCoreRef.current.rotation.z = t * 0.25;
    }

    if (wireframeCageRef.current) {
      wireframeCageRef.current.rotation.x = -t * 0.15;
      wireframeCageRef.current.rotation.y = t * 0.2;
    }
  });

  return (
    <Float speed={2.2} rotationIntensity={0.65} floatIntensity={1.3}>
      <group position={[posX, posY, 0]}>
        <mesh ref={outerCrystalRef} scale={baseScale}>
          <icosahedronGeometry args={[1, 5]} />
          <MeshDistortMaterial
            color={is2FA ? '#9333ea' : '#3b0764'}
            emissive={is2FA ? '#581c87' : '#1e0538'}
            emissiveIntensity={0.5}
            roughness={0.06}
            metalness={0.92}
            clearcoat={1}
            clearcoatRoughness={0.04}
            reflectivity={1}
            flatShading={true}
            distort={is2FA ? 0.58 : 0.44}
            speed={is2FA ? 3.0 : 1.7}
          />
        </mesh>

        <mesh ref={innerCoreRef} scale={baseScale * 0.72}>
          <octahedronGeometry args={[1, 2]} />
          <MeshDistortMaterial
            color="#e879f9"
            emissive="#c026d3"
            emissiveIntensity={1.2}
            roughness={0.1}
            metalness={0.7}
            flatShading={true}
            distort={0.35}
            speed={2.4}
          />
        </mesh>

        <mesh ref={wireframeCageRef} scale={baseScale * 1.04}>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial
            color="#f0abfc"
            emissive="#d946ef"
            emissiveIntensity={0.8}
            wireframe={true}
            transparent={true}
            opacity={0.14}
          />
        </mesh>

        <Sparkles
          count={45}
          scale={baseScale * 2.2}
          size={2.2}
          speed={0.4}
          opacity={0.6}
          color="#f5d0fe"
        />
      </group>
    </Float>
  );
};

/* ============================================================
   HOME SCENE — ULTRA-LIGHT CONNECTED-STRINGS 3D CONSTELLATION
   ============================================================ */
const NODE_COUNT = 38;
const MAX_CONNECT_DIST = 1.38;
const MAX_CONNECT_DIST_SQ = MAX_CONNECT_DIST * MAX_CONNECT_DIST;

const CONSTELLATION_NODES = Array.from({ length: NODE_COUNT }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  const radius = 0.45 + ((i * 7) % 11) * 0.125;

  return {
    baseX: Math.sin(phi) * Math.cos(theta) * radius * 1.25,
    baseY: Math.cos(phi) * radius * 0.9,
    baseZ: Math.sin(phi) * Math.sin(theta) * radius * 0.85,
    speedX: 0.25 + (i % 5) * 0.08,
    speedY: 0.22 + (i % 7) * 0.06,
    speedZ: 0.18 + (i % 4) * 0.07,
    phase: i * 1.13,
    scale: i % 6 === 0 ? 1.55 : i % 3 === 0 ? 1.1 : 0.75,
  };
});

const HomeConstellation = () => {
  const clusterGroupRef = useRef();
  const nodesMeshRef = useRef();
  const nodesMatRef = useRef();
  const lineGeoRef = useRef();
  const scratchRef = useRef(null);
  const scrollRef = useRef(0);
  const fadeRef = useRef(1);
  const { viewport } = useThree();

  const isMobile = viewport.width < 5.5;
  const isTablet = viewport.width >= 5.5 && viewport.width < 8;

  // Anchored cleanly in the open upper-right Hero space above the Spatial Network card
  const posX = isMobile ? 0 : isTablet ? 0.95 : Math.min(viewport.width * 0.21, 1.85);
  const posY = isMobile ? 0.45 : isTablet ? 0.35 : 0.32;
  const clusterScale = isMobile ? 0.78 : isTablet ? 0.95 : 1.08;
  const visibilityMult = isMobile ? 0.45 : isTablet ? 0.7 : 1;

  useEffect(() => {
    const geometry = lineGeoRef.current;
    if (!geometry) return;
    const maxPairs = (NODE_COUNT * (NODE_COUNT - 1)) / 2;
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(maxPairs * 2 * 3), 3)
    );
    geometry.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(maxPairs * 2 * 3), 3)
    );
    geometry.setDrawRange(0, 0);
  }, []);

  // Passive scroll listener (zero React re-renders)
  useEffect(() => {
    const handleScroll = () => {
      scrollRef.current = window.scrollY || 0;
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // Smoothly dissolve hero constellation as user scrolls down into room cards
    const targetFade = 1 - THREE.MathUtils.clamp(scrollRef.current / 420, 0, 1);
    fadeRef.current = THREE.MathUtils.lerp(fadeRef.current, targetFade, 0.08);
    const fade = fadeRef.current * visibilityMult;

    if (!clusterGroupRef.current) return;

    if (fade <= 0.01) {
      clusterGroupRef.current.visible = false;
      return;
    }

    const geometry = lineGeoRef.current;
    const positionAttribute = geometry?.getAttribute('position');
    const colorAttribute = geometry?.getAttribute('color');
    if (!positionAttribute || !colorAttribute) return;

    if (!scratchRef.current) {
      scratchRef.current = {
        livePositions: new Float32Array(NODE_COUNT * 3),
        dummy: new THREE.Object3D(),
      };
    }

    const { livePositions, dummy } = scratchRef.current;
    const posArray = positionAttribute.array;
    const colArray = colorAttribute.array;

    clusterGroupRef.current.visible = true;
    clusterGroupRef.current.position.x = posX;
    clusterGroupRef.current.position.y = posY + (1 - fadeRef.current) * 0.75;
    clusterGroupRef.current.scale.setScalar(clusterScale);

    // Subtle mouse parallax + slow ambient drift
    clusterGroupRef.current.rotation.y = THREE.MathUtils.lerp(
      clusterGroupRef.current.rotation.y,
      t * 0.07 + state.pointer.x * 0.28,
      0.04
    );
    clusterGroupRef.current.rotation.x = THREE.MathUtils.lerp(
      clusterGroupRef.current.rotation.x,
      -state.pointer.y * 0.2,
      0.04
    );

    // 1. Update drifting node positions
    for (let i = 0; i < NODE_COUNT; i++) {
      const n = CONSTELLATION_NODES[i];
      const x = n.baseX + Math.sin(t * n.speedX + n.phase) * 0.22;
      const y = n.baseY + Math.cos(t * n.speedY + n.phase) * 0.18;
      const z = n.baseZ + Math.sin(t * n.speedZ + n.phase * 0.7) * 0.18;

      const idx3 = i * 3;
      livePositions[idx3] = x;
      livePositions[idx3 + 1] = y;
      livePositions[idx3 + 2] = z;

      if (nodesMeshRef.current) {
        dummy.position.set(x, y, z);
        dummy.scale.setScalar(n.scale);
        dummy.updateMatrix();
        nodesMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
    }

    if (nodesMeshRef.current) {
      nodesMeshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (nodesMatRef.current) {
      nodesMatRef.current.opacity = 0.88 * fade;
    }

    // 2. Connect nearby nodes with thin luminous amethyst strings
    let ptr = 0;
    let vertexCount = 0;

    for (let i = 0; i < NODE_COUNT; i++) {
      const i3 = i * 3;
      const ax = livePositions[i3];
      const ay = livePositions[i3 + 1];
      const az = livePositions[i3 + 2];

      for (let j = i + 1; j < NODE_COUNT; j++) {
        const j3 = j * 3;
        const bx = livePositions[j3];
        const by = livePositions[j3 + 1];
        const bz = livePositions[j3 + 2];

        const dx = ax - bx;
        const dy = ay - by;
        const dz = az - bz;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < MAX_CONNECT_DIST_SQ) {
          const proximity = 1 - Math.sqrt(distSq) / MAX_CONNECT_DIST;
          const intensity = proximity * proximity * fade * 0.62;

          // Vertex A
          posArray[ptr] = ax;
          posArray[ptr + 1] = ay;
          posArray[ptr + 2] = az;
          colArray[ptr] = 0.91 * intensity;     // R (#e879f9)
          colArray[ptr + 1] = 0.47 * intensity; // G
          colArray[ptr + 2] = 0.98 * intensity; // B

          // Vertex B
          posArray[ptr + 3] = bx;
          posArray[ptr + 4] = by;
          posArray[ptr + 5] = bz;
          colArray[ptr + 3] = 0.66 * intensity; // R (#a855f7)
          colArray[ptr + 4] = 0.33 * intensity; // G
          colArray[ptr + 5] = 0.97 * intensity; // B

          ptr += 6;
          vertexCount += 2;
        }
      }
    }

    geometry.setDrawRange(0, vertexCount);
    positionAttribute.needsUpdate = true;
    colorAttribute.needsUpdate = true;
  });

  return (
    <>
      {/* Subtle Ambient Aura Particle Field (remains softly behind cards on scroll) */}
      <Sparkles
        count={42}
        scale={[12, 7, 4]}
        size={1.8}
        speed={0.2}
        opacity={0.34}
        color="#f0abfc"
      />

      {/* Dynamic Hero Constellation (Nodes + Connected Strings) */}
      <group ref={clusterGroupRef} position={[posX, posY, 0]} scale={clusterScale}>
        <instancedMesh
          ref={nodesMeshRef}
          args={[undefined, undefined, NODE_COUNT]}
          frustumCulled={false}
        >
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshBasicMaterial
            ref={nodesMatRef}
            color="#f5d0fe"
            transparent={true}
            opacity={0.88}
            depthWrite={false}
          />
        </instancedMesh>

        <lineSegments frustumCulled={false}>
          <bufferGeometry ref={lineGeoRef} />
          <lineBasicMaterial
            vertexColors={true}
            transparent={true}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      </group>
    </>
  );
};

const Canvas3D = ({ is2FA = false, variant = 'login' }) => {
  const isHome = variant === 'home';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 1,
        pointerEvents: 'none',
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        {isHome ? (
          <HomeConstellation />
        ) : (
          <>
            <ambientLight intensity={0.5} />
            <directionalLight position={[5, 6, 4]} intensity={4.5} color="#ffffff" />
            <directionalLight position={[-5, -4, 3]} intensity={3.2} color="#e879f9" />
            <pointLight position={[0, 4, 3]} intensity={3.8} color="#c084fc" />
            <pointLight position={[3, -5, 2]} intensity={4.0} color="#7e22ce" />
            <Environment preset="city" />
            <PopInCrystalGlobe is2FA={is2FA} />
          </>
        )}
      </Canvas>
    </div>
  );
};

export default Canvas3D;