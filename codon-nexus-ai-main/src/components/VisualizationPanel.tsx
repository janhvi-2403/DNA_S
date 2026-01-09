import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

interface VisualizationPanelProps {
  optimizedSequence: string; 
}

export const VisualizationPanel: React.FC<VisualizationPanelProps> = ({ optimizedSequence }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    // --- CRITICAL CHECK: Ensure the container has dimensions ---
    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    if (width === 0 || height === 0) {
        console.error("3D VISUALIZATION ERROR: Container dimensions are zero. Check parent CSS.");
        return; // Stop initialization if the div has no size
    }
    
    // Standard Three.js setup
    const camera = new THREE.PerspectiveCamera(70, width / height, 1, 1000);
    camera.position.z = 50;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000); 

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    
    // Cleanup old canvas and append new one
    while (mountRef.current.firstChild) {
      mountRef.current.removeChild(mountRef.current.firstChild);
    }
    mountRef.current.appendChild(renderer.domElement);

    // --- Add a simple rotating cube (The Test Object) ---
    const geometry = new THREE.BoxGeometry(10, 10, 10);
    const material = new THREE.MeshBasicMaterial({ color: 0x00f3ff, wireframe: true });
    const cube = new THREE.Mesh(geometry, material);
    scene.add(cube);

    const animate = () => {
      cube.rotation.x += 0.01;
      cube.rotation.y += 0.01;
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
    };
  }, [optimizedSequence]);

  return (
    // Ensure this container is attached to the ref and covers 100% of the parent
    <div 
      ref={mountRef} 
      className="w-full h-full" 
      style={{ width: '100%', height: '100%' }}
    />
  );
};