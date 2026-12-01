import React, { useEffect, useRef } from 'react';
import { LOGO_PATHS, LOGO_VIEWBOX } from '../LandingReveal/logoPaths';

// Art of Code logosunu SVG'den raster'a çeviren data URL
const [, , VB_W, VB_H] = LOGO_VIEWBOX.split(' ').map(Number);
const LOGO_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" width="${VB_W}" height="${VB_H}">` +
      LOGO_PATHS.map((d) => `<path d="${d}" fill="white"/>`).join('') +
      '</svg>'
  );

const vertexShader = `
precision highp float;
uniform vec2 u_resolution;
attribute vec2 a_position;
attribute vec4 a_color;
varying vec4 v_color;
void main() {
    vec2 zeroToOne = a_position / u_resolution;
    vec2 clipSpace = (zeroToOne * 2.0 - 1.0);
    v_color = a_color;
    gl_Position = vec4(clipSpace * vec2(1.0, -1.0), 0.0, 1.0);
    gl_PointSize = 3.5;
}
`;

const fragmentShader = `
precision highp float;
varying vec4 v_color;
void main() {
    if (v_color.a < 0.01) discard;
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
    gl_FragColor = vec4(v_color.rgb, v_color.a * alpha);
}
`;

interface Config {
    logoPath: string;
    logoSize: number;
    logoColor: string;
    canvasBg: string;
    distortionRadius: number;
    forceStrength: number;
    maxDisplacement: number;
    returnForce: number;
}

interface Particle {
    originalX: number;
    originalY: number;
    velocityX: number;
    velocityY: number;
}

interface Mouse {
    x: number;
    y: number;
}

const ParticleLogo: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const glRef = useRef<WebGLRenderingContext | null>(null);
    const programRef = useRef<WebGLProgram | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const positionArrayRef = useRef<Float32Array | null>(null);
    const colorArrayRef = useRef<Float32Array | null>(null);
    const positionBufferRef = useRef<WebGLBuffer | null>(null);
    const colorBufferRef = useRef<WebGLBuffer | null>(null);
    const mouseRef = useRef<Mouse>({ x: 0, y: 0 });
    const animationCountRef = useRef(0);
    const animationFrameRef = useRef<number | null>(null);

    useEffect(() => {
        const config: Config = {
            logoPath: LOGO_URL,
            logoSize: 1024,
            logoColor: '#ffffff',
            canvasBg: '#0b0b0f',
            distortionRadius: 1000,
            forceStrength: 0.001,
            maxDisplacement: 50,
            returnForce: 0.025,
        };

        if (!canvasRef.current) return;

        const canvas = canvasRef.current;

        const setupCanvas = () => {
            const container = canvas.parentElement;
            const height = container?.clientHeight || window.innerHeight;
            const width = container?.clientWidth || window.innerWidth;
            const dpr = window.devicePixelRatio || 1;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';
        };

        const setupWebGL = () => {
            const gl = canvas.getContext('webgl', {
                alpha: true,
                depth: false,
                stencil: false,
                antialias: true,
                powerPreference: 'high-performance',
                premultipliedAlpha: false,
            });
            if (!gl) {
                console.error('WebGL not supported');
                return null;
            }
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            glRef.current = gl;
            return gl;
        };

        const compileShader = (gl: WebGLRenderingContext, type: number, source: string) => {
            const shader = gl.createShader(type);
            if (!shader) return null;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            return shader;
        };

        const setupShaders = (gl: WebGLRenderingContext) => {
            const vs = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
            const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);

            if (!vs || !fs) {
                console.error('Failed to compile shaders');
                return null;
            }

            const program = gl.createProgram();
            if (!program) return null;
            gl.attachShader(program, vs);
            gl.attachShader(program, fs);
            gl.linkProgram(program);

            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
                console.error('Failed to link program:', gl.getProgramInfoLog(program));
                return null;
            }

            programRef.current = program;
            return program;
        };

        const hexToRgb = (hex: string) => {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result
                ? {
                    r: parseInt(result[1], 16) / 255,
                    g: parseInt(result[2], 16) / 255,
                    b: parseInt(result[3], 16) / 255,
                }
                : { r: 1, g: 1, b: 1 };
        };

        const createParticles = (pixels: Uint8ClampedArray) => {
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const positions: number[] = [];
            const colors: number[] = [];
            const logoTint = hexToRgb(config.logoColor);

            particlesRef.current = [];

            for (let i = 0; i < config.logoSize; i++) {
                for (let j = 0; j < config.logoSize; j++) {
                    const pixelIndex = (i * config.logoSize + j) * 4;
                    const alpha = pixels[pixelIndex + 3];

                    if (alpha > 10) {
                        const particleX = centerX + (j - config.logoSize / 2) * 1.0;
                        const particleY = centerY + (i - config.logoSize / 2) * 1.0;

                        positions.push(particleX, particleY);

                        const originalR = pixels[pixelIndex] / 255;
                        const originalG = pixels[pixelIndex + 1] / 255;
                        const originalB = pixels[pixelIndex + 2] / 255;
                        const originalA = pixels[pixelIndex + 3] / 255;

                        colors.push(
                            originalR * logoTint.r,
                            originalG * logoTint.g,
                            originalB * logoTint.b,
                            originalA
                        );

                        particlesRef.current.push({
                            originalX: particleX,
                            originalY: particleY,
                            velocityX: 0,
                            velocityY: 0,
                        });
                    }
                }
            }

            positionArrayRef.current = new Float32Array(positions);
            colorArrayRef.current = new Float32Array(colors);
            createBuffers();
        };

        const createBuffers = () => {
            const gl = glRef.current;
            if (!gl || !positionArrayRef.current || !colorArrayRef.current) return;

            positionBufferRef.current = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBufferRef.current);
            gl.bufferData(gl.ARRAY_BUFFER, positionArrayRef.current, gl.DYNAMIC_DRAW);

            colorBufferRef.current = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, colorBufferRef.current);
            gl.bufferData(gl.ARRAY_BUFFER, colorArrayRef.current, gl.STATIC_DRAW);
        };

        const updatePhysics = () => {
            if (animationCountRef.current <= 0) return;

            animationCountRef.current--;
            const radiusSquared = config.distortionRadius * config.distortionRadius;
            const particles = particlesRef.current;
            const positionArray = positionArrayRef.current;
            if (!positionArray) return;

            for (let i = 0; i < particles.length; i++) {
                const particle = particles[i];
                const currentX = positionArray[i * 2];
                const currentY = positionArray[i * 2 + 1];

                const deltaX = mouseRef.current.x - currentX;
                const deltaY = mouseRef.current.y - currentY;
                const distanceSquared = deltaX * deltaX + deltaY * deltaY;

                if (distanceSquared < radiusSquared && distanceSquared > 0) {
                    const force = -radiusSquared / distanceSquared;
                    const angle = Math.atan2(deltaY, deltaX);

                    const distFromOrigin = Math.sqrt(
                        (currentX - particle.originalX) ** 2 + (currentY - particle.originalY) ** 2
                    );

                    const forceMultiplier = Math.max(0.1, 1 - distFromOrigin / (config.maxDisplacement * 2));
                    particle.velocityX += force * Math.cos(angle) * config.forceStrength * forceMultiplier;
                    particle.velocityY += force * Math.sin(angle) * config.forceStrength * forceMultiplier;
                }

                particle.velocityX *= 0.82;
                particle.velocityY *= 0.82;

                const targetX =
                    currentX + particle.velocityX + (particle.originalX - currentX) * config.returnForce;
                const targetY =
                    currentY + particle.velocityY + (particle.originalY - currentY) * config.returnForce;

                const offsetX = targetX - particle.originalX;
                const offsetY = targetY - particle.originalY;
                const distFromOrigin = Math.sqrt(offsetX * offsetX + offsetY * offsetY);

                if (distFromOrigin > config.maxDisplacement) {
                    const excess = distFromOrigin - config.maxDisplacement;
                    const scale = config.maxDisplacement / distFromOrigin;
                    const dampedScale = scale + (1 - scale) * Math.exp(-excess * 0.02);

                    positionArray[i * 2] = particle.originalX + offsetX * dampedScale;
                    positionArray[i * 2 + 1] = particle.originalY + offsetY * dampedScale;

                    particle.velocityX *= 0.7;
                    particle.velocityY *= 0.7;
                } else {
                    positionArray[i * 2] = targetX;
                    positionArray[i * 2 + 1] = targetY;
                }
            }

            const gl = glRef.current;
            if (gl && positionBufferRef.current) {
                gl.bindBuffer(gl.ARRAY_BUFFER, positionBufferRef.current);
                gl.bufferSubData(gl.ARRAY_BUFFER, 0, positionArray);
            }
        };

        const render = () => {
            const gl = glRef.current;
            const program = programRef.current;
            if (!gl || !program) return;

            const bgColor = hexToRgb(config.canvasBg);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.clearColor(bgColor.r, bgColor.g, bgColor.b, 1.0);
            gl.clear(gl.COLOR_BUFFER_BIT);

            if (particlesRef.current.length === 0) return;

            gl.useProgram(program);

            const resolutionLoc = gl.getUniformLocation(program, 'u_resolution');
            gl.uniform2f(resolutionLoc, canvas.width, canvas.height);

            gl.bindBuffer(gl.ARRAY_BUFFER, positionBufferRef.current);
            const positionLoc = gl.getAttribLocation(program, 'a_position');
            gl.enableVertexAttribArray(positionLoc);
            gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

            gl.bindBuffer(gl.ARRAY_BUFFER, colorBufferRef.current);
            const colorLoc = gl.getAttribLocation(program, 'a_color');
            gl.enableVertexAttribArray(colorLoc);
            gl.vertexAttribPointer(colorLoc, 4, gl.FLOAT, false, 0, 0);

            gl.drawArrays(gl.POINTS, 0, particlesRef.current.length);
        };

        const animate = () => {
            updatePhysics();
            render();
            animationFrameRef.current = requestAnimationFrame(animate);
        };

        const loadLogo = () => {
            const image = new Image();
            image.onload = () => {
                const tempCanvas = document.createElement('canvas');
                const ctx = tempCanvas.getContext('2d');
                if (!ctx) return;

                tempCanvas.width = config.logoSize;
                tempCanvas.height = config.logoSize;

                ctx.clearRect(0, 0, config.logoSize, config.logoSize);

                const w = config.logoSize;
                const h = (w * VB_H) / VB_W;
                ctx.drawImage(image, 0, (config.logoSize - h) / 2, w, h);

                const imageData = ctx.getImageData(0, 0, config.logoSize, config.logoSize);
                createParticles(imageData.data);
                animate();
            };
            image.src = config.logoPath;
        };

        const handleMouseMove = (event: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            const dpr = window.devicePixelRatio || 1;
            mouseRef.current.x = (event.clientX - rect.left) * dpr;
            mouseRef.current.y = (event.clientY - rect.top) * dpr;
            animationCountRef.current = 300;
        };

        const handleResize = () => {
            setupCanvas();

            if (particlesRef.current.length > 0 && positionArrayRef.current) {
                const centerX = canvas.width / 2;
                const centerY = canvas.height / 2;

                const totalParticles = particlesRef.current.length;

                for (let i = 0; i < totalParticles; i++) {
                    const particle = particlesRef.current[i];

                    const oldCenterX = canvas.width / 2;
                    const oldCenterY = canvas.height / 2;

                    const offsetX = particle.originalX - oldCenterX;
                    const offsetY = particle.originalY - oldCenterY;

                    const newX = centerX + offsetX;
                    const newY = centerY + offsetY;

                    particle.originalX = newX;
                    particle.originalY = newY;
                    positionArrayRef.current[i * 2] = newX;
                    positionArrayRef.current[i * 2 + 1] = newY;
                }

                const gl = glRef.current;
                if (gl && positionBufferRef.current && positionArrayRef.current) {
                    gl.bindBuffer(gl.ARRAY_BUFFER, positionBufferRef.current);
                    gl.bufferSubData(gl.ARRAY_BUFFER, 0, positionArrayRef.current);
                }
            }
        };

        setupCanvas();
        const gl = setupWebGL();
        if (gl) {
            setupShaders(gl);
            loadLogo();
        }

        document.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('resize', handleResize);

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('resize', handleResize);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, []);

    return (
      <div className="relative h-screen w-full bg-[#0b0b0f]">
        <canvas
            ref={canvasRef}
            style={{
                display: 'block',
                width: '100%',
                height: '100%',
                margin: 0,
                padding: 0,
            }}
        />
        <p className="pointer-events-none absolute bottom-8 w-full text-center text-sm text-neutral-500">Move your cursor over the logo</p>
      </div>
    );
};


export default ParticleLogo;
