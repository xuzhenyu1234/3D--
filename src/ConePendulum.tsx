import {ThreeCanvas} from '@remotion/three';
import {Line} from '@react-three/drei';
import {Activity, Gauge, Orbit, Ruler} from 'lucide-react';
import React from 'react';
import * as THREE from 'three';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const MASS_KG = 0.8;
const STRING_LENGTH_M = 3.5;
const GRAVITY = 9.81;
const OMEGA_START = 1.75;
const OMEGA_END = 2.55;

const smoothstep = (x: number) => x * x * (3 - 2 * x);

const integralSmoothstep = (x: number) => x * x * x - 0.5 * x * x * x * x;

const format = (value: number, digits = 2) => value.toFixed(digits);

const usePhysics = () => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const duration = durationInFrames / fps;
  const t = frame / fps;
  const progress = Math.min(1, t / duration);
  const eased = smoothstep(progress);
  const omega = OMEGA_START + (OMEGA_END - OMEGA_START) * eased;
  const phase =
    OMEGA_START * t +
    (OMEGA_END - OMEGA_START) * duration * integralSmoothstep(progress);
  const cosTheta = Math.min(0.98, GRAVITY / (STRING_LENGTH_M * omega * omega));
  const theta = Math.acos(cosTheta);
  const radius = STRING_LENGTH_M * Math.sin(theta);
  const verticalDrop = STRING_LENGTH_M * cosTheta;
  const tension = (MASS_KG * GRAVITY) / cosTheta;
  const centripetal = MASS_KG * omega * omega * radius;
  const speed = omega * radius;

  return {
    centripetal,
    phase,
    progress,
    radius,
    speed,
    tension,
    theta,
    t,
    verticalDrop,
    omega,
  };
};

const CylinderBetween: React.FC<{
  from: THREE.Vector3;
  to: THREE.Vector3;
  radius: number;
  color: string;
}> = ({from, to, radius, color}) => {
  const direction = new THREE.Vector3().subVectors(to, from);
  const length = direction.length();
  const midpoint = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.clone().normalize(),
  );

  return (
    <mesh position={midpoint} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 24]} />
      <meshStandardMaterial color={color} metalness={0.1} roughness={0.42} />
    </mesh>
  );
};

const Arrow: React.FC<{
  origin: THREE.Vector3;
  vector: THREE.Vector3;
  color: string;
  label?: string;
}> = ({origin, vector, color}) => {
  const end = origin.clone().add(vector);
  const shaftEnd = origin.clone().add(vector.clone().multiplyScalar(0.82));
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    vector.clone().normalize(),
  );

  return (
    <>
      <CylinderBetween from={origin} to={shaftEnd} radius={0.025} color={color} />
      <mesh position={end} quaternion={quaternion}>
        <coneGeometry args={[0.09, 0.24, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.12} />
      </mesh>
    </>
  );
};

const PendulumScene: React.FC = () => {
  const physics = usePhysics();
  const pivot = new THREE.Vector3(0, 1.65, 0);
  const bob = new THREE.Vector3(
    physics.radius * Math.cos(physics.phase),
    pivot.y - physics.verticalDrop,
    physics.radius * Math.sin(physics.phase),
  );
  const radial = new THREE.Vector3(bob.x, 0, bob.z).normalize();
  const inward = radial.clone().multiplyScalar(-0.9);
  const tangent = new THREE.Vector3(-radial.z, 0, radial.x).multiplyScalar(0.85);
  const tensionDir = pivot.clone().sub(bob).normalize().multiplyScalar(1.25);
  const weight = new THREE.Vector3(0, -1.05, 0);

  return (
    <>
      <color attach="background" args={['#0d1117']} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[5, 7, 4]} intensity={1.4} />
      <pointLight position={[-4, 3, -5]} color="#5eead4" intensity={20} />
      <group rotation={[0.16, -0.52, 0]}>
        <mesh position={[0, -2.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[physics.radius - 0.015, physics.radius + 0.015, 160]} />
          <meshStandardMaterial color="#67e8f9" emissive="#0891b2" emissiveIntensity={0.55} />
        </mesh>
        <mesh position={[0, -2.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[2.8, 80]} />
          <meshStandardMaterial color="#172033" transparent opacity={0.45} />
        </mesh>
        <gridHelper args={[7, 14, '#334155', '#1f2937']} position={[0, -2.04, 0]} />
        <CylinderBetween from={pivot} to={bob} radius={0.018} color="#cbd5e1" />
        <CylinderBetween
          from={new THREE.Vector3(0, pivot.y, 0)}
          to={new THREE.Vector3(0, pivot.y - physics.verticalDrop, 0)}
          radius={0.008}
          color="#64748b"
        />
        <Line
          points={[
            [0, bob.y, 0],
            [bob.x, bob.y, bob.z],
          ]}
          color="#fbbf24"
          lineWidth={2}
          dashed={false}
        />
        <mesh position={pivot}>
          <sphereGeometry args={[0.1, 32, 32]} />
          <meshStandardMaterial color="#f8fafc" emissive="#94a3b8" emissiveIntensity={0.2} />
        </mesh>
        <mesh position={bob}>
          <sphereGeometry args={[0.22, 48, 48]} />
          <meshStandardMaterial color="#f97316" metalness={0.25} roughness={0.25} />
        </mesh>
        <Arrow origin={bob} vector={tensionDir} color="#22c55e" />
        <Arrow origin={bob} vector={weight} color="#ef4444" />
        <Arrow origin={bob} vector={inward} color="#38bdf8" />
        <Arrow origin={bob} vector={tangent} color="#f59e0b" />
      </group>
    </>
  );
};

const Metric: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: string;
}> = ({icon, label, value, accent}) => (
  <div className="metric">
    <div className="metric-icon" style={{color: accent}}>
      {icon}
    </div>
    <div>
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value}</div>
    </div>
  </div>
);

const ForceDiagram: React.FC<ReturnType<typeof usePhysics>> = (physics) => {
  const thetaDeg = (physics.theta * 180) / Math.PI;
  const tensionHeight = interpolate(physics.tension, [10, 22], [46, 92], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const centripetalWidth = interpolate(physics.centripetal, [4, 16], [44, 102], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div className="force-panel">
      <div className="panel-title">受力分析</div>
      <div className="diagram">
        <div className="bob-dot" />
        <div className="force tension" style={{height: tensionHeight, transform: `rotate(${-thetaDeg}deg)`}} />
        <div className="force gravity" />
        <div className="force centripetal" style={{width: centripetalWidth}} />
        <div className="force-label tension-label">T</div>
        <div className="force-label gravity-label">mg</div>
        <div className="force-label centripetal-label">mω²r</div>
      </div>
      <div className="equation">T cosθ = mg · T sinθ = mω²r</div>
      <div className="equation">cosθ = g / (Lω²)</div>
    </div>
  );
};

const Chart: React.FC<ReturnType<typeof usePhysics>> = ({progress, omega}) => {
  const samples = Array.from({length: 48}, (_, index) => {
    const x = index / 47;
    const w = OMEGA_START + (OMEGA_END - OMEGA_START) * smoothstep(x);
    const y = 1 - (w - OMEGA_START) / (OMEGA_END - OMEGA_START);
    return `${x * 100},${10 + y * 72}`;
  }).join(' ');
  const currentX = progress * 100;
  const currentY = 10 + (1 - (omega - OMEGA_START) / (OMEGA_END - OMEGA_START)) * 72;

  return (
    <div className="chart-panel">
      <div className="panel-title">角速度随时间缓慢增大</div>
      <svg viewBox="0 0 100 100" className="chart">
        <polyline points="0,88 100,88" className="axis" />
        <polyline points="4,5 4,92" className="axis" />
        <polyline points={samples} className="curve" />
        <circle cx={currentX} cy={currentY} r="2.7" className="chart-dot" />
      </svg>
      <div className="chart-caption">ω(t): {format(omega)} rad/s</div>
    </div>
  );
};

export const ConePendulum: React.FC = () => {
  const physics = usePhysics();
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const reveal = spring({frame, fps, config: {damping: 18, stiffness: 80}});
  const thetaDeg = (physics.theta * 180) / Math.PI;

  return (
    <AbsoluteFill className="stage">
      <style>{styles}</style>
      <ThreeCanvas width={width} height={height} camera={{position: [0, 2.1, 7.2], fov: 42}}>
        <PendulumScene />
      </ThreeCanvas>
      <div className="vignette" />
      <div className="title" style={{opacity: reveal, transform: `translateY(${(1 - reveal) * 18}px)`}}>
        <div className="kicker">3D Conical Pendulum</div>
        <h1>圆锥摆：角速度驱动半径增大</h1>
        <p>准静态模型：摆长 L 固定，角速度 ω 缓慢上升，摆角 θ 与圆周半径 r 实时响应。</p>
      </div>
      <div className="hud">
        <Metric icon={<Gauge size={30} />} label="角速度 ω" value={`${format(physics.omega)} rad/s`} accent="#67e8f9" />
        <Metric icon={<Ruler size={30} />} label="圆周半径 r" value={`${format(physics.radius)} m`} accent="#fbbf24" />
        <Metric icon={<Orbit size={30} />} label="摆角 θ" value={`${format(thetaDeg, 1)}°`} accent="#a7f3d0" />
        <Metric icon={<Activity size={30} />} label="切向速度 v" value={`${format(physics.speed)} m/s`} accent="#fb923c" />
      </div>
      <div className="side">
        <ForceDiagram {...physics} />
        <Chart {...physics} />
        <div className="readout">
          <span>张力 T = {format(physics.tension)} N</span>
          <span>向心力 Fc = {format(physics.centripetal)} N</span>
          <span>摆长 L = {format(STRING_LENGTH_M)} m</span>
        </div>
      </div>
      <div className="timebar">
        <div className="timebar-fill" style={{width: `${physics.progress * 100}%`}} />
        <span>{format(physics.t, 1)} s</span>
      </div>
    </AbsoluteFill>
  );
};

const styles = `
.stage {
  background: #0d1117;
  color: #e5eefb;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  overflow: hidden;
}
.vignette {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, rgba(13,17,23,0.94) 0%, rgba(13,17,23,0.34) 38%, rgba(13,17,23,0.76) 100%),
    radial-gradient(circle at 52% 44%, transparent 0%, rgba(4,8,14,0.28) 56%, rgba(4,8,14,0.78) 100%);
  pointer-events: none;
}
.title {
  position: absolute;
  left: 72px;
  top: 58px;
  width: 800px;
}
.kicker {
  color: #67e8f9;
  font-size: 25px;
  font-weight: 700;
  letter-spacing: 0;
  margin-bottom: 18px;
}
h1 {
  font-size: 60px;
  line-height: 1.04;
  margin: 0;
  letter-spacing: 0;
}
p {
  color: #b6c6d9;
  font-size: 25px;
  line-height: 1.45;
  margin: 24px 0 0;
}
.hud {
  position: absolute;
  left: 72px;
  bottom: 86px;
  display: grid;
  grid-template-columns: repeat(2, 320px);
  gap: 14px;
}
.metric {
  display: grid;
  grid-template-columns: 52px 1fr;
  align-items: center;
  min-height: 94px;
  padding: 18px 20px;
  border: 1px solid rgba(148,163,184,0.24);
  background: rgba(15,23,42,0.72);
  backdrop-filter: blur(12px);
  border-radius: 8px;
}
.metric-icon {
  display: grid;
  place-items: center;
}
.metric-label {
  color: #94a3b8;
  font-size: 19px;
}
.metric-value {
  color: #f8fafc;
  font-size: 31px;
  font-weight: 800;
  margin-top: 5px;
  letter-spacing: 0;
}
.side {
  position: absolute;
  right: 66px;
  top: 76px;
  width: 430px;
  display: grid;
  gap: 16px;
}
.force-panel,
.chart-panel,
.readout {
  border: 1px solid rgba(148,163,184,0.24);
  background: rgba(15,23,42,0.76);
  backdrop-filter: blur(12px);
  border-radius: 8px;
  padding: 22px;
}
.panel-title {
  font-size: 24px;
  font-weight: 800;
  margin-bottom: 16px;
}
.diagram {
  position: relative;
  height: 250px;
  border-radius: 8px;
  background: rgba(2,6,23,0.52);
  border: 1px solid rgba(148,163,184,0.14);
}
.bob-dot {
  position: absolute;
  left: 193px;
  top: 108px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #f97316;
  box-shadow: 0 0 28px rgba(249,115,22,0.55);
}
.force {
  position: absolute;
  transform-origin: bottom center;
  border-radius: 999px;
}
.force::after {
  content: "";
  position: absolute;
  left: 50%;
  top: -9px;
  width: 0;
  height: 0;
  transform: translateX(-50%);
  border-left: 8px solid transparent;
  border-right: 8px solid transparent;
}
.tension {
  left: 203px;
  bottom: 131px;
  width: 7px;
  background: #22c55e;
}
.tension::after { border-bottom: 14px solid #22c55e; }
.gravity {
  left: 203px;
  top: 130px;
  width: 7px;
  height: 76px;
  background: #ef4444;
  transform-origin: top center;
}
.gravity::after {
  top: auto;
  bottom: -9px;
  border-top: 14px solid #ef4444;
}
.centripetal {
  left: 96px;
  top: 117px;
  height: 7px;
  background: #38bdf8;
  transform-origin: right center;
}
.centripetal::after {
  left: -7px;
  top: 50%;
  transform: translateY(-50%) rotate(-90deg);
  border-bottom: 14px solid #38bdf8;
}
.force-label {
  position: absolute;
  font-size: 21px;
  font-weight: 800;
}
.tension-label { left: 238px; top: 35px; color: #86efac; }
.gravity-label { left: 220px; top: 188px; color: #fca5a5; }
.centripetal-label { left: 42px; top: 88px; color: #7dd3fc; }
.equation {
  color: #cbd5e1;
  font-size: 19px;
  margin-top: 12px;
}
.chart {
  width: 100%;
  height: 172px;
  background: rgba(2,6,23,0.52);
  border: 1px solid rgba(148,163,184,0.14);
  border-radius: 8px;
}
.axis {
  fill: none;
  stroke: rgba(148,163,184,0.44);
  stroke-width: 0.9;
}
.curve {
  fill: none;
  stroke: #67e8f9;
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.chart-dot {
  fill: #f97316;
  stroke: #fff7ed;
  stroke-width: 1;
}
.chart-caption {
  color: #e2e8f0;
  font-size: 21px;
  font-weight: 750;
  margin-top: 12px;
}
.readout {
  display: grid;
  gap: 12px;
  color: #dbeafe;
  font-size: 21px;
  font-weight: 700;
}
.timebar {
  position: absolute;
  left: 72px;
  right: 72px;
  bottom: 34px;
  height: 12px;
  border-radius: 999px;
  background: rgba(148,163,184,0.2);
  overflow: hidden;
}
.timebar-fill {
  height: 100%;
  background: linear-gradient(90deg, #67e8f9, #f97316);
  border-radius: inherit;
}
.timebar span {
  position: absolute;
  right: 0;
  top: -34px;
  color: #cbd5e1;
  font-size: 20px;
  font-weight: 700;
}
`;
