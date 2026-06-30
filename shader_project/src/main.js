import gsap from "gsap";
import "./style.css";
import * as THREE from "three";


// VIEWPORT SETUP

const viewer = document.querySelector(".viewer");

const size = {
  width: window.innerWidth,
  height: window.innerHeight,
};


// SCENE

const scene = new THREE.Scene();
const clock = new THREE.Clock();


// TEXTURES

const textureLoader = new THREE.TextureLoader();

const imageUrls = [
  "https://images.unsplash.com/photo-1782313809673-c106aeb7b3a9?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1782231723866-854d7407607a?w=1200&auto=format&fit=crop&q=80",
  "https://plus.unsplash.com/premium_photo-1778225230791-d3db0678a8da?w=1200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1777565461373-65be206137a0?w=1200&auto=format&fit=crop&q=80",
];

const textures = imageUrls.map((url) => {
  const tex = textureLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
});


// CAMERA (FULLSCREEN FIX)

const camera = new THREE.PerspectiveCamera(
  75,
  size.width / size.height,
  0.1,
  100
);

camera.position.z = 1;

// fullscreen plane calculation
function getViewSize() {
  const distance = camera.position.z;
  const vFov = THREE.MathUtils.degToRad(camera.fov);

  const height = 2 * Math.tan(vFov / 2) * distance;
  const width = height * camera.aspect;

  return { width, height };
}

let { width: planeW, height: planeH } = getViewSize();


// PLANE (FULLSCREEN)

let geometry = new THREE.PlaneGeometry(planeW, planeH, 1, 1);

const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uTexA: { value: textures[0] },
    uTexB: { value: textures[0] },
    uProgress: { value: 0.0 },
  },

  vertexShader: `
  uniform float uTime;
    varying vec2 vUv;
    void main() {
     vec3 pos = position;
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,

  fragmentShader: `
    varying vec2 vUv;

    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform float uProgress;

    // Simplex 2D noise
//
vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
    dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

    void main() {

      vec2 uv = vUv;

       vec2 dir = normalize(vec2(0.0,1.0));

        float ripple = sin(uProgress * 3.14) * 0.05;

        float gradient = dot(uv - 0.5 , dir) + 0.5;

        float n = snoise(uv * 6.0) * 0.25;

        float localGradient = gradient + n;

        float edge = 0.15;

        float sweep = uProgress * (1.0 + edge * 2.0) - edge;

        float mixer = smoothstep(localGradient - edge, localGradient + edge, sweep);

        vec2 uvA = uv - dir * ripple;
        vec2 uvB = uv + dir * ripple;

      vec4 colorA = texture2D(uTexA , uvA);
        vec4 colorB = texture2D(uTexB , uvB);
        vec4 finalColor = mix(colorA , colorB , mixer);

      gl_FragColor = finalColor;
    }
  `,
});

const mesh = new THREE.Mesh(geometry, material);
scene.add(mesh);


// RENDERER

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector("canvas"),
  antialias: true,
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(size.width, size.height);


// THUMBNAILS

const thumbs = document.querySelector(".thumbs");

imageUrls.forEach((url, index) => {
  const img = document.createElement("img");
  img.src = url;
  img.dataset.index = index;
  thumbs.appendChild(img);
});

let currentIndex = 0;
let isAnimating = false;

document.querySelectorAll(".thumbs img").forEach((img) => {
  img.addEventListener("mouseenter", () => {
    const nextIndex = Number(img.dataset.index);

    if (nextIndex === currentIndex) return;
    if (isAnimating) return;

    isAnimating = true;

    material.uniforms.uTexB.value = textures[nextIndex];
    material.uniforms.uProgress.value = 0;

    gsap.to(material.uniforms.uProgress, {
      value: 1,
      duration: 1.2,
      ease: "power2.out",
      onComplete: () => {
        material.uniforms.uTexA.value = textures[nextIndex];
        material.uniforms.uProgress.value = 0;
        currentIndex = nextIndex;
        isAnimating = false;
      },
    });
  });
});


// RESIZE (IMPORTANT FIX)

window.addEventListener("resize", () => {
  size.width = window.innerWidth;
  size.height = window.innerHeight;

  camera.aspect = size.width / size.height;
  camera.updateProjectionMatrix();

  renderer.setSize(size.width, size.height);

  const { width, height } = getViewSize();

  mesh.geometry.dispose();
  mesh.geometry = new THREE.PlaneGeometry(width, height, 1, 1);
});


// ANIMATION LOOP

function animate() {
  material.uniforms.uTime.value = clock.getElapsedTime();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();