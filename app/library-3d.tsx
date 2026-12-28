"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import { Color, PerspectiveCamera, type Group } from "three";
import { scenePalettes, type SearchSpot } from "../data/scene.ts";
import type { Phase } from "../lib/game.ts";

type Vec3 = [number, number, number];
type Palette = typeof scenePalettes[number];
type Props = {
  room: number; phase: Phase; suspicion: number; onSpot: (spot: SearchSpot) => void;
  onUnavailable: () => void; onReady: () => void; reducedMotion: boolean; speaking: boolean;
};

const bookColors = ["#a7654e", "#b79a63", "#576d63", "#898594", "#8d5c54", "#758574"];
const floorboards = ["#30281f", "#453629", "#3a3027", "#503d2b"];

function Box({ at, size, color, rotation }: { at: Vec3; size: Vec3; color: string; rotation?: Vec3 }) {
  return <mesh position={at} rotation={rotation}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.9} /></mesh>;
}

function ObjectTarget({ onActivate, children }: { onActivate?: () => void; children: ReactNode }) {
  const gl = useThree(state => state.gl);
  useEffect(() => () => { gl.domElement.style.cursor = ""; }, [gl, onActivate]);
  return <group
    onClick={onActivate ? event => { event.stopPropagation(); onActivate(); } : undefined}
    onPointerOver={onActivate ? event => { event.stopPropagation(); gl.domElement.style.cursor = "pointer"; } : undefined}
    onPointerOut={onActivate ? () => { gl.domElement.style.cursor = ""; } : undefined}>
    {children}
  </group>;
}

function Shelf({ at, rotation = 0, palette }: { at: Vec3; rotation?: number; palette: Palette }) {
  return <group position={at} rotation-y={rotation}>
    <Box at={[0, 1.27, -.27]} size={[1.87, 2.55, .13]} color={palette.wood} />
    {[-.92, .92].map(x => <Box key={x} at={[x, 1.28, 0]} size={[.14, 2.56, .67]} color={palette.trim} />)}
    {[.12, .72, 1.32, 1.92, 2.55].map(y => <Box key={y} at={[0, y, 0]} size={[1.96, .085, .66]} color={palette.trim} />)}
    {[.17, .77, 1.37, 1.97].map((bottom, row) => bookColors.map((_, index) => {
      const height = .23 + ((index + row * 2) % 4) * .065;
      return <Box key={`${row}-${index}`} at={[-.69 + index * .25, bottom + height / 2, ((index % 3) - 1) * .045]}
        size={[.15 + (index % 3) * .02, height, .34]} color={bookColors[(index + row) % bookColors.length]}
        rotation={[0, 0, index % 3 === 1 ? -.065 : 0]} />;
    }))}
  </group>;
}

function Door({ open, reducedMotion, palette, onActivate }: {
  open: boolean; reducedMotion: boolean; palette: Palette; onActivate?: () => void;
}) {
  const pivot = useRef<Group>(null);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => { invalidate(); }, [open, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    if (!pivot.current) return;
    const goal = open ? Math.PI * .52 : 0;
    const current = pivot.current.rotation.y;
    if (reducedMotion || Math.abs(goal - current) < .008) {
      pivot.current.rotation.y = goal;
      return;
    }
    pivot.current.rotation.y += (goal - current) * Math.min(1, delta * 8);
    state.invalidate();
  });

  return <group position={[1.65, 0, -2.78]}>
    <Box at={[0, 1.13, -.13]} size={[1.61, 2.26, .09]} color={open ? "#b9844c" : "#1c1916"} />
    {[-.79, .79].map(x => <Box key={x} at={[x, 1.18, 0]} size={[.17, 2.36, .24]} color={palette.trim} />)}
    <Box at={[0, 2.31, 0]} size={[1.75, .18, .24]} color={palette.trim} />
    <ObjectTarget onActivate={onActivate}>
      <group ref={pivot} position={[-.72, 0, .12]}>
        <Box at={[.72, 1.12, 0]} size={[1.43, 2.23, .13]} color={palette.wood} />
        {[.39, 1.54].map(y => <Box key={y} at={[.72, y, .085]} size={[1.17, y < 1 ? .48 : .90, .06]} color={palette.trim} />)}
        <mesh position={[1.25, 1.08, .16]}>
          <sphereGeometry args={[.065, 8, 5]} /><meshStandardMaterial color="#d5aa58" roughness={.4} />
        </mesh>
      </group>
    </ObjectTarget>
  </group>;
}

function Table({ palette, room, phase, onSpot }: {
  palette: Palette; room: number; phase: Phase; onSpot: Props["onSpot"];
}) {
  const searching = phase === "find";
  return <group position={[-.43, 0, .76]}>
    <ObjectTarget onActivate={searching ? () => onSpot("under-table") : undefined}>
      <Box at={[0, .89, 0]} size={[2.36, .15, 1.28]} color={palette.wood} />
      <Box at={[0, .79, 0]} size={[2.28, .09, 1.19]} color={palette.trim} />
      {[-.96, .96].flatMap(x => [-.46, .46].map(z =>
        <Box key={`${x}-${z}`} at={[x, .4, z]} size={[.135, .81, .14]} color={palette.wood} />))}
      <mesh position={[0, .34, 0]}>
        <boxGeometry args={[2.25, .67, 1.17]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </ObjectTarget>
    <ObjectTarget onActivate={searching ? () => onSpot("book") : undefined}>
      <group position={[.61, 1.02, .24]} rotation-y={-.28}>
        <Box at={[0, 0, 0]} size={[.57, .08, .34]} color="#c4a984" />
        <Box at={[0, .052, 0]} size={[.61, .025, .37]} color={searching ? "#c77f55" : "#687d67"} />
        <Box at={[0, -.053, 0]} size={[.61, .025, .37]} color="#6f4737" />
      </group>
    </ObjectTarget>
    <group position={[-.66, .97, -.24]}>
      <mesh position={[0, .035, 0]}><cylinderGeometry args={[.19, .22, .07, 9]} /><meshStandardMaterial color="#997132" /></mesh>
      <mesh position={[0, .2, 0]}><cylinderGeometry args={[.03, .045, .36, 7]} /><meshStandardMaterial color="#ad8245" /></mesh>
      <mesh position={[0, .42, 0]}><cylinderGeometry args={[.14, .28, .24, 9]} /><meshStandardMaterial color={palette.accent} emissive={palette.accent} emissiveIntensity={.34} /></mesh>
    </group>
    {room === 0 && <group position={[-.15, .95, .39]}>
      <mesh position={[0, .18, 0]}><cylinderGeometry args={[.12, .135, .35, 8]} /><meshStandardMaterial color="#577d77" /></mesh>
      <mesh position={[0, .39, 0]}><cylinderGeometry args={[.075, .10, .10, 8]} /><meshStandardMaterial color="#a1c0ad" /></mesh>
      {phase === "cleared" && <Box at={[0, .19, .121]} size={[.16, .12, .02]} color="#f0d5a7" />}
    </group>}
  </group>;
}

function Watchman({ speaking, reducedMotion }: Pick<Props, "speaking" | "reducedMotion">) {
  const head = useRef<Group>(null);
  const arm = useRef<Group>(null);
  const motion = useRef({ elapsed: 0, strength: 0 });
  const invalidate = useThree(state => state.invalidate);

  useEffect(() => { invalidate(); }, [speaking, reducedMotion, invalidate]);

  useFrame((state, delta) => {
    if (!head.current || !arm.current) return;
    const active = speaking && !reducedMotion;
    const step = Math.min(delta, .05);
    const pose = motion.current;
    pose.strength = reducedMotion ? 0 : active
      ? Math.min(1, pose.strength + step * 4)
      : Math.max(0, pose.strength - step * 5);
    pose.elapsed = pose.strength ? pose.elapsed + step : 0;
    const nod = Math.sin(pose.elapsed * 5.5);
    head.current.rotation.x = nod * .10 * pose.strength;
    arm.current.rotation.z = (.62 + .20 * Math.sin(pose.elapsed * 4)) * pose.strength;
    arm.current.rotation.x = -.30 * pose.strength;
    if (active || pose.strength > 0) state.invalidate();
  });
  const uniform = "#484d39";
  const cap = "#353e30";
  const skin = "#bd8969";
  const hair = "#513a34";

  return <group position={[.65, 0, -.57]} rotation-y={.57}>
    <mesh position={[0, .75, 0]} scale={[1, 1, .63]}>
      <cylinderGeometry args={[.31, .42, .84, 7]} />
      <meshStandardMaterial color={uniform} flatShading />
    </mesh>
    <Box at={[-.10, 1.11, .19]} size={[.14, .17, .075]} color="#8c7755" rotation={[0, 0, -.32]} />
    <Box at={[.10, 1.11, .19]} size={[.14, .17, .075]} color="#8c7755" rotation={[0, 0, .32]} />
    <Box at={[-.316, .87, .025]} size={[.16, .37, .17]} color={uniform} rotation={[0, 0, -.15]} />
    <group ref={arm} position={[.315, 1.035, .025]}>
      <Box at={[.04, -.17, 0]} size={[.16, .32, .17]} color={uniform} rotation={[0, 0, .15]} />
      <Box at={[.063, -.365, 0]} size={[.13, .105, .13]} color={skin} />
    </group>
    <group ref={head} position-y={1.25}>
      <mesh position={[0, .22, .018]} scale={[.285, .36, .27]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color={skin} flatShading />
      </mesh>
      {[-1, 1].map(side => <group key={side}>
        <Box at={[side * .266, .21, .025]} size={[.07, .13, .105]} color="#a97356" />
        <Box at={[side * .105, .285, .241]} size={[.044, .032, .026]} color={hair} />
        <Box at={[side * .068, .157, .263]} size={[.15, .042, .027]} color={hair} rotation={[0, 0, side * .18]} />
      </group>)}
      <Box at={[0, .22, .278]} size={[.067, .102, .070]} color="#cf9b75" />
      <mesh position={[0, .515, 0]} scale={[1, 1, .83]}>
        <cylinderGeometry args={[.271, .317, .185, 9]} />
        <meshStandardMaterial color={cap} flatShading />
      </mesh>
      <mesh position={[0, .44, .106]} scale={[1, 1, .85]}>
        <cylinderGeometry args={[.347, .347, .045, 10]} />
        <meshStandardMaterial color={cap} flatShading />
      </mesh>
      <Box at={[0, .51, .252]} size={[.07, .057, .03]} color="#c29856" />
    </group>
  </group>;
}

function SceneContents({ room, phase, suspicion, onSpot, onUnavailable, onReady, reducedMotion, speaking }: Props) {
  const palette = scenePalettes[room];
  const gl = useThree(state => state.gl);
  const camera = useThree(state => state.camera);
  const { width, height } = useThree(state => state.size);
  const invalidate = useThree(state => state.invalidate);
  const searching = phase === "find";
  const heat = Math.min(1, Math.max(0, suspicion / 100));
  const light = new Color(palette.accent).lerp(new Color("#ff593b"), heat);
  const groundTone = new Color(palette.backdrop).lerp(new Color("#361b19"), heat);

  useEffect(() => {
    camera.lookAt(.02, 1.07, -.15);
    if (camera instanceof PerspectiveCamera) {
      const aspect = width / Math.max(1, height);
      camera.fov = aspect >= 1.45 ? 37 : Math.min(57, 37 * 1.45 / Math.max(.75, aspect));
      camera.updateProjectionMatrix();
    }
    invalidate();
  }, [camera, height, invalidate, width]);

  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => { event.preventDefault(); onUnavailable(); };
    canvas.addEventListener("webglcontextlost", lost);
    onReady();
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onReady, onUnavailable]);

  return <>
    <color attach="background" args={[groundTone]} />
    <hemisphereLight args={["#fff2d6", "#514943", 1.92 - heat * .7]} />
    <directionalLight position={[4, 7, 5]} color={light} intensity={2.7} />
    <pointLight position={[-1.1, 1.6, .5]} color={light} intensity={13} distance={5} decay={2} />
    <Box at={[0, -.22, 0]} size={[8.05, .40, 5.9]} color={palette.floor} />
    {Array.from({ length: 13 }, (_, index) =>
      <Box key={index} at={[-3.7 + index * .615, -.018, 0]} size={[.60, .034, 5.84]} color={floorboards[(index + room) % floorboards.length]} />)}
    <Box at={[-3.95, 1.34, 0]} size={[.15, 2.68, 5.94]} color={palette.wall} />
    <Box at={[-1.53, 1.34, -2.92]} size={[4.86, 2.68, .19]} color={palette.wall} />
    <Box at={[3.24, 1.34, -2.92]} size={[1.43, 2.68, .19]} color={palette.wall} />
    <Box at={[1.65, 2.53, -2.92]} size={[1.64, .30, .19]} color={palette.wall} />
    <Box at={[-3.83, .12, 0]} size={[.10, .21, 5.90]} color={palette.trim} />
    <Box at={[-1.52, .12, -2.77]} size={[4.82, .21, .10]} color={palette.trim} />
    <Box at={[3.21, .12, -2.77]} size={[1.45, .21, .10]} color={palette.trim} />
    <Shelf at={[-2.42, 0, -2.43]} palette={palette} />
    <Shelf at={[-3.51, 0, -.49]} rotation={Math.PI / 2} palette={palette} />
    <Box at={[2.92, 1.67, -2.78]} size={[.61, .70, .08]} color={palette.trim} />
    <Box at={[2.92, 1.67, -2.72]} size={[.48, .54, .05]} color={palette.accent} />
    <Door open={phase === "escaped"} palette={palette} reducedMotion={reducedMotion} onActivate={searching ? () => onSpot("door") : undefined} />
    <Watchman speaking={speaking} reducedMotion={reducedMotion} />
    <Table room={room} phase={phase} palette={palette} onSpot={onSpot} />
    {room === 1 && phase === "cleared" && <group position={[.37, 1, .8]}>
      <mesh rotation-x={Math.PI / 2}><torusGeometry args={[.075, .024, 5, 10]} /><meshStandardMaterial color="#e5bb59" /></mesh>
      <Box at={[.17, 0, 0]} size={[.25, .05, .042]} color="#e5bb59" />
      <Box at={[.25, 0, .035]} size={[.04, .05, .10]} color="#e5bb59" />
    </group>}
  </>;
}

export default function Library3D(props: Props) {
  return <div className="library-canvas" aria-hidden="true">
    <Canvas frameloop="demand" dpr={[1, 1.3]} gl={{ antialias: true, powerPreference: "low-power", alpha: false }}
      camera={{ position: [7.4, 5.75, 9.7], fov: 37, near: .1, far: 45 }}>
      <SceneContents {...props} />
    </Canvas>
  </div>;
}
