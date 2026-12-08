import { useEffect, useRef } from "react";

const BG_VS = `
  attribute vec2 aPos;
  varying vec2 vUV;
  void main() {
    vUV = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.999, 1.0);
  }
`;

const BG_FS = `
  precision highp float;
  varying vec2 vUV;
  uniform vec2 uRes;
  uniform float uActive;
  uniform float uCompact;
  void main() {
    vec2 p = (vUV - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float dist = length(p);

    vec3 white = vec3(1.0, 1.0, 1.0);
    float edgeGuard = mix(1.0, 1.0 - smoothstep(0.28, 0.46, dist), uCompact);
    float penumbra = exp(-dist * dist * mix(3.8, 4.2, uCompact)) * edgeGuard;
    vec3 smoke = mix(vec3(0.875, 0.875, 0.895), vec3(0.79, 0.87, 1.0), uActive * 0.65);
    vec3 col = mix(white, smoke, penumbra * 0.34);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const MESH_VS = `
  attribute vec3 aPos;
  attribute vec3 aNorm;
  attribute float aSpine;
  uniform mat4 uProj;
  uniform vec2 uTilt;
  uniform vec2 uOffset;
  varying vec3 vNorm;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying float vSpine;

  mat2 rot(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c, -s, s, c);
  }

  void main() {
    vec3 p = aPos;
    vec3 n = aNorm;

    p.yz *= rot(uTilt.y);
    n.yz *= rot(uTilt.y);
    p.xz *= rot(uTilt.x);
    n.xz *= rot(uTilt.x);

    p.xy += uOffset;

    vec3 camPos = vec3(0.0, 0.0, 3.45);
    vWorldPos = p;
    vNorm = normalize(n);
    vViewDir = normalize(camPos - p);
    vSpine = aSpine;

    gl_Position = uProj * vec4(p.x, p.y, p.z - 3.45, 1.0);
  }
`;

const MESH_FS = `
  precision highp float;
  varying vec3 vNorm;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying float vSpine;
  uniform float uActive;

  void main() {
    vec3 N = normalize(vNorm);
    vec3 V = normalize(vViewDir);
    if (dot(N, V) < 0.0) N = -N;

    float ndotv = clamp(dot(N, V), 0.0, 1.0);

    // Deep warm-obsidian matte core (Augen studio silhouette tone)
    vec3 coreDark = vec3(0.088, 0.080, 0.090);

    // Studio softbox top-left fill for internal 3D ribbon curvature
    vec3 softKey = normalize(vec3(-0.55, 0.65, 0.52));
    float diff = pow(max(dot(N, softKey), 0.0), 1.35);
    vec3 midTone = vec3(0.24, 0.225, 0.245) * diff;

    // Intense white cyclorama Fresnel rim backlight
    float fresnelSoft = pow(1.0 - ndotv, 2.1);
    float fresnelBright = pow(1.0 - ndotv, 4.4);

    vec3 rimTint = mix(vec3(0.99, 0.99, 1.0), vec3(0.20, 0.54, 1.0), uActive * 0.68);

    vec3 col = coreDark + midTone;

    // Subtle satin optical whisper along the twisted center spine
    float spineGlow = exp(-vSpine * vSpine * 18.0) * (0.06 + uActive * 0.30);
    col += mix(vec3(0.5, 0.52, 0.58), vec3(0.05, 0.45, 1.0), uActive) * spineGlow * (0.4 + 0.6 * diff);

    col = mix(col, rimTint, fresnelSoft * 0.64);
    col += vec3(1.0) * fresnelBright * 0.46;

    // Seamless pure-white studio mist dissolve at the base
    float bottomDissolve = smoothstep(-1.15, -0.36, vWorldPos.y);
    col = mix(vec3(1.0), col, bottomDissolve);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileProgram(gl, vsSrc, fsSrc) {
  const prog = gl.createProgram();
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, vsSrc);
  gl.compileShader(vs);

  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, fsSrc);
  gl.compileShader(fs);

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  return { prog, vs, fs };
}

function perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, (2 * far * near) * nf, 0,
  ]);
}

function centerline(u, t) {
  const R = 0.82;
  const wave = Math.sin(u * 3.0 + t * 1.15) * 0.12;
  const r = R + wave;
  return [
    r * Math.cos(u),
    r * Math.sin(u),
    Math.cos(u * 2.0 - t * 0.85) * 0.20,
  ];
}

export default function MobiusRibbonCanvas({
  isActive = false,
  mouseTargetRef,
  compactLoader = false,
}) {
  const containerRef = useRef(null);
  const glCanvasRef = useRef(null);
  const bloomCanvasRef = useRef(null);
  const activeRef = useRef(isActive);

  useEffect(() => {
    activeRef.current = isActive;
  }, [isActive]);

  useEffect(() => {
    const container = containerRef.current;
    const glCanvas = glCanvasRef.current;
    const bloomCanvas = bloomCanvasRef.current;
    if (!container || !glCanvas || !bloomCanvas) return;

    const gl = glCanvas.getContext("webgl", {
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    const bloomCtx = bloomCanvas.getContext("2d");
    if (!gl || !bloomCtx) return;

    const bg = compileProgram(gl, BG_VS, BG_FS);
    const mesh = compileProgram(gl, MESH_VS, MESH_FS);

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const U_STEPS = 200;
    const J_STEPS = 26;
    const HALF_J = J_STEPS / 2;
    const vertCount = U_STEPS * J_STEPS;

    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const spines = new Float32Array(vertCount);
    const indices = [];

    for (let i = 0; i < U_STEPS; i++) {
      const nextI = (i + 1) % U_STEPS;
      const wrapFlip = i === U_STEPS - 1;
      for (let j = 0; j < J_STEPS; j++) {
        const nextJ = (j + 1) % J_STEPS;
        const a = i * J_STEPS + j;
        const b = i * J_STEPS + nextJ;
        const c = nextI * J_STEPS + (wrapFlip ? (j + HALF_J) % J_STEPS : j);
        const d = nextI * J_STEPS + (wrapFlip ? (nextJ + HALF_J) % J_STEPS : nextJ);
        indices.push(a, c, b, b, c, d);
      }
    }

    const posBuf = gl.createBuffer();
    const normBuf = gl.createBuffer();
    const spineBuf = gl.createBuffer();
    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const profCos = new Float32Array(J_STEPS);
    const profSin = new Float32Array(J_STEPS);
    for (let j = 0; j < J_STEPS; j++) {
      const phi = (j / J_STEPS) * Math.PI * 2;
      profCos[j] = Math.cos(phi);
      profSin[j] = Math.sin(phi);
    }

    function updateRibbonGeometry(t) {
      const halfW = 0.31;
      const halfThick = 0.038;
      const eps = 0.01;

      for (let i = 0; i < U_STEPS; i++) {
        const u = (i / U_STEPS) * Math.PI * 2;
        const c0 = centerline(u, t);
        const cPlus = centerline(u + eps, t);
        const cMinus = centerline(u - eps, t);

        let tx = cPlus[0] - cMinus[0];
        let ty = cPlus[1] - cMinus[1];
        let tz = cPlus[2] - cMinus[2];
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tx /= tLen;
        ty /= tLen;
        tz /= tLen;

        let n1x = ty;
        let n1y = -tx;
        const n1z = 0;
        const n1Len = Math.hypot(n1x, n1y) || 1;
        n1x /= n1Len;
        n1y /= n1Len;

        const n2x = ty * n1z - tz * n1y;
        const n2y = tz * n1x - tx * n1z;
        const n2z = tx * n1y - ty * n1x;

        const twist = u * 1.5 + t * 0.55;
        const ct = Math.cos(twist);
        const st = Math.sin(twist);

        const ux = ct * n1x + st * n2x;
        const uy = ct * n1y + st * n2y;
        const uz = ct * n1z + st * n2z;

        const wx = -st * n1x + ct * n2x;
        const wy = -st * n1y + ct * n2y;
        const wz = -st * n1z + ct * n2z;

        for (let j = 0; j < J_STEPS; j++) {
          const idx = (i * J_STEPS + j) * 3;
          const cPhi = profCos[j];
          const sPhi = profSin[j];

          const vOff = halfW * cPhi;
          const wOff = halfThick * sPhi;

          positions[idx] = c0[0] + vOff * ux + wOff * wx;
          positions[idx + 1] = c0[1] + vOff * uy + wOff * wy;
          positions[idx + 2] = c0[2] + vOff * uz + wOff * wz;

          let nx = halfThick * cPhi * ux + halfW * sPhi * wx;
          let ny = halfThick * cPhi * uy + halfW * sPhi * wy;
          let nz = halfThick * cPhi * uz + halfW * sPhi * wz;
          const nl = Math.hypot(nx, ny, nz) || 1;
          normals[idx] = nx / nl;
          normals[idx + 1] = ny / nl;
          normals[idx + 2] = nz / nl;

          spines[i * J_STEPS + j] = cPhi;
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, normals, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, spineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, spines, gl.DYNAMIC_DRAW);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = container.getBoundingClientRect();
      glCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      glCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      bloomCanvas.width = Math.max(1, Math.floor(rect.width * 0.5));
      bloomCanvas.height = Math.max(1, Math.floor(rect.height * 0.5));
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    const bgLocs = {
      aPos: gl.getAttribLocation(bg.prog, "aPos"),
      uRes: gl.getUniformLocation(bg.prog, "uRes"),
      uActive: gl.getUniformLocation(bg.prog, "uActive"),
      uCompact: gl.getUniformLocation(bg.prog, "uCompact"),
    };

    const meshLocs = {
      aPos: gl.getAttribLocation(mesh.prog, "aPos"),
      aNorm: gl.getAttribLocation(mesh.prog, "aNorm"),
      aSpine: gl.getAttribLocation(mesh.prog, "aSpine"),
      uProj: gl.getUniformLocation(mesh.prog, "uProj"),
      uTilt: gl.getUniformLocation(mesh.prog, "uTilt"),
      uOffset: gl.getUniformLocation(mesh.prog, "uOffset"),
      uActive: gl.getUniformLocation(mesh.prog, "uActive"),
    };

    let rafId = 0;
    let activeSmooth = 0;
    let simTime = 0;
    let mx = 0;
    let my = 0;

    const render = () => {
      activeSmooth += ((activeRef.current ? 1.0 : 0.0) - activeSmooth) * 0.06;
      simTime += 0.01 + activeSmooth * (compactLoader ? 0.032 : 0.018);

      const target = mouseTargetRef?.current || { x: 0, y: 0 };
      mx += (target.x - mx) * 0.06;
      my += (target.y - my) * 0.06;

      updateRibbonGeometry(simTime);

      gl.clearColor(1, 1, 1, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // 1. Studio white cyclorama + smoky backlight halo
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(bg.prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(bgLocs.aPos);
      gl.vertexAttribPointer(bgLocs.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(bgLocs.uRes, glCanvas.width, glCanvas.height);
      gl.uniform1f(bgLocs.uActive, activeSmooth);
      gl.uniform1f(bgLocs.uCompact, compactLoader ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // 2. Solid backlit obsidian 3D Twisted Ribbon
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(mesh.prog);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(meshLocs.aPos);
      gl.vertexAttribPointer(meshLocs.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.enableVertexAttribArray(meshLocs.aNorm);
      gl.vertexAttribPointer(meshLocs.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, spineBuf);
      gl.enableVertexAttribArray(meshLocs.aSpine);
      gl.vertexAttribPointer(meshLocs.aSpine, 1, gl.FLOAT, false, 0, 0);

      const aspect = glCanvas.width / Math.max(1, glCanvas.height);
      gl.uniformMatrix4fv(meshLocs.uProj, false, perspective(0.72, aspect, 0.1, 20.0));
      gl.uniform2f(meshLocs.uTilt, -0.32 + mx * 0.45 + simTime * 0.16, 0.52 - my * 0.32);
      gl.uniform2f(meshLocs.uOffset, 0.0, 0.0);
      gl.uniform1f(meshLocs.uActive, activeSmooth);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

      // 3. Soft photographic halation bloom overlay
      bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
      bloomCtx.drawImage(glCanvas, 0, 0, bloomCanvas.width, bloomCanvas.height);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(normBuf);
      gl.deleteBuffer(spineBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteProgram(bg.prog);
      gl.deleteShader(bg.vs);
      gl.deleteShader(bg.fs);
      gl.deleteProgram(mesh.prog);
      gl.deleteShader(mesh.vs);
      gl.deleteShader(mesh.fs);
    };
  }, [mouseTargetRef, compactLoader]);

  if (compactLoader) {
    return (
      <div ref={containerRef} className="pointer-events-none relative w-full h-full">
        <canvas
          ref={glCanvasRef}
          className="frameless-radial-mask absolute inset-0 w-full h-full"
        />
        <canvas
          ref={bloomCanvasRef}
          className="frameless-radial-mask absolute inset-0 w-full h-full opacity-30"
          style={{ filter: "blur(16px)" }}
        />
      </div>
    );
  }

  return (
    <div ref={containerRef} className="pointer-events-none relative w-full h-full">
      <canvas ref={glCanvasRef} className="absolute inset-0 w-full h-full" />
      <canvas
        ref={bloomCanvasRef}
        className="absolute inset-0 w-full h-full opacity-30"
        style={{ filter: "blur(16px)" }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-24"
        style={{
          background:
            "linear-gradient(to top, #ffffff 10%, rgba(255,255,255,0.72) 52%, rgba(255,255,255,0) 100%)",
        }}
      />
    </div>
  );
}
