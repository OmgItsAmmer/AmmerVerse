import { Component } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import CoreJelly from './CoreJelly.jsx';
import Modules from './Modules.jsx';
import Captives from './Captives.jsx';
import ApproachRig from './ApproachRig.jsx';
import { store } from '../state/store.js';

/**
 * Phones and low-end machines draw the 3D layer at 1x with no anti-aliasing:
 * it covers the whole screen, so every extra pixel is GPU work each frame.
 */
const lowEnd =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ||
    (navigator.hardwareConcurrency ?? 8) <= 4 ||
    (navigator.deviceMemory ?? 8) <= 4);

function markOff() {
  store.setState({ webgl: 'off' });
}

class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err) {
    console.warn('[jelly] 3D scene failed, using the static fallback.', err);
    markOff();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * One persistent, transparent, full-viewport canvas. It never takes pointer
 * events itself: R3F listens on #root, so DOM content stays fully usable and
 * only hits on the jelly meshes start a drag.
 */
export default function JellyCanvas() {
  return (
    <SceneBoundary>
      <Canvas
        className="jf-canvas"
        orthographic
        camera={{ position: [0, 0, 1200], near: 1, far: 4000, zoom: 1 }}
        dpr={lowEnd ? 1 : [1, 1.5]}
        gl={{ antialias: !lowEnd, alpha: true, powerPreference: 'high-performance' }}
        eventSource={document.getElementById('root')}
        eventPrefix="client"
        style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 1 }}
        aria-hidden="true"
        onCreated={({ gl }) => {
          store.setState({ webgl: 'on' });
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            markOff();
          });
        }}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[300, 700, 900]} intensity={1.7} />
        <directionalLight position={[-600, -250, 500]} intensity={0.55} color="#dfe8ff" />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={5} position={[0, 5, -1]} scale={[10, 2.5, 1]} rotation-x={Math.PI / 2} />
          <Lightformer form="rect" intensity={3} position={[-5, 1.5, 1]} scale={[2.5, 6, 1]} rotation-y={Math.PI / 2} />
          <Lightformer form="rect" intensity={2} position={[5, -0.5, 1.5]} scale={[1.5, 4, 1]} rotation-y={-Math.PI / 2} />
          <Lightformer form="ring" intensity={1.2} position={[0, 0, 8]} scale={5} />
          <Lightformer form="rect" intensity={1.4} position={[0, -5, 0]} scale={[10, 2, 1]} rotation-x={-Math.PI / 2} color="#ffe9f4" />
        </Environment>
        <CoreJelly />
        <Captives />
        <Modules />
        <ApproachRig />
      </Canvas>
    </SceneBoundary>
  );
}
