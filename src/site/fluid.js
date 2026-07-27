/**
 * GPU fluid simulation — the actual heart of the buttermax "molten" effect.
 * -------------------------------------------------------------------------
 * buttermax.net (Active Theory, "Hydra" engine) drives its liquid-metal surface
 * with Pavel Dobryakov's Stable-Fluids GPU solver (MIT). Its bundle uses the exact
 * config we mirror here (SIM 128², DYE 512², CURL 30, PRESSURE_ITERATIONS 20,
 * VELOCITY_DISSIPATION .98, DENSITY_DISSIPATION .97, SPLAT_RADIUS .25). Cursor
 * movement injects velocity + dye "splats"; the resulting VELOCITY field is what
 * makes the reflection flow like liquid.
 *
 * This is a self-contained three.js port (no external deps): ping-pong float
 * render targets + fullscreen-quad passes. It exposes `velocity` and `dye`
 * textures for the plaque material and the final composite to sample.
 *
 * Per frame:  curl → vorticity → divergence → clear(pressure decay) →
 *             pressure×N (Jacobi) → gradientSubtract → advect(velocity) → advect(dye)
 */
import * as THREE from 'three';

const BASE_VERT = /* glsl */`
  varying vec2 vUv, vL, vR, vT, vB;
  uniform vec2 texelSize;
  void main(){
    vUv = uv;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const F = {
  clear: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv; uniform sampler2D uTexture; uniform float value;
    void main(){ gl_FragColor = value * texture2D(uTexture, vUv); }
  `,
  splat: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv; uniform sampler2D uTarget; uniform float aspectRatio;
    uniform vec3 color; uniform vec2 point; uniform float radius;
    void main(){
      vec2 p = vUv - point.xy; p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / radius) * color;
      vec3 base = texture2D(uTarget, vUv).xyz;
      gl_FragColor = vec4(base + splat, 1.0);
    }
  `,
  advection: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv; uniform sampler2D uVelocity, uSource;
    uniform vec2 texelSize; uniform float dt; uniform float dissipation;
    void main(){
      vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
      vec4 result = texture2D(uSource, coord);
      float decay = 1.0 + dissipation * dt;   // Dobryakov: frame-rate-independent decay (divide)
      gl_FragColor = result / decay;
    }
  `,
  divergence: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVelocity;
    void main(){
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) { L = -C.x; }
      if (vR.x > 1.0) { R = -C.x; }
      if (vT.y > 1.0) { T = -C.y; }
      if (vB.y < 0.0) { B = -C.y; }
      float div = 0.5 * (R - L + T - B);
      gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
  `,
  curl: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVelocity;
    void main(){
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      float vorticity = R - L - T + B;
      gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
  `,
  vorticity: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uVelocity, uCurl;
    uniform float curl; uniform float dt;
    void main(){
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      force /= length(force) + 0.0001;
      force *= curl * C;
      force.y *= -1.0;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity += force * dt;
      velocity = min(max(velocity, -1000.0), 1000.0);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
  `,
  pressure: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uPressure, uDivergence;
    void main(){
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float divergence = texture2D(uDivergence, vUv).x;
      float pressure = (L + R + B + T - divergence) * 0.25;
      gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
  `,
  gradientSubtract: /* glsl */`
    precision highp float; precision highp sampler2D;
    varying vec2 vUv, vL, vR, vT, vB; uniform sampler2D uPressure, uVelocity;
    void main(){
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity.xy -= vec2(R - L, T - B);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
  `,
};

export class FluidSim {
  constructor(renderer, opts = {}) {
    this.renderer = renderer;
    this.config = {
      SIM: opts.sim ?? 128,
      DYE: opts.dye ?? 512,
      DENSITY_DISSIPATION: opts.densityDissipation ?? 1.0,   // divide-decay convention (higher = fades faster)
      VELOCITY_DISSIPATION: opts.velocityDissipation ?? 0.3, // low = the molten flow lingers after the cursor
      PRESSURE: opts.pressure ?? 0.8,
      PRESSURE_ITERATIONS: opts.pressureIterations ?? 20,
      CURL: opts.curl ?? 30,
      SPLAT_RADIUS: opts.splatRadius ?? 0.25,
      SPLAT_FORCE: opts.splatForce ?? 6000,
      aspect: opts.aspect ?? 1,
    };

    const gl = renderer.getContext();
    // half-float linear filtering is needed for smooth advection
    this.halfFloat = THREE.HalfFloatType;
    this.linearOK = !!(gl.getExtension('OES_texture_half_float_linear') || renderer.capabilities.isWebGL2);

    // fullscreen quad
    this.scene = new THREE.Scene();
    this.cam = new THREE.Camera();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.scene.add(this.quad);

    this.mats = {};
    for (const key of Object.keys(F)) {
      this.mats[key] = new THREE.ShaderMaterial({
        vertexShader: BASE_VERT, fragmentShader: F[key], depthTest: false, depthWrite: false,
        uniforms: this._uniformsFor(key),
      });
    }

    this._initFBOs();
  }

  _uniformsFor(key) {
    const u = { texelSize: { value: new THREE.Vector2() } };
    const add = (o) => Object.assign(u, o);
    if (key === 'clear') add({ uTexture: { value: null }, value: { value: 0 } });
    if (key === 'splat') add({ uTarget: { value: null }, aspectRatio: { value: 1 }, color: { value: new THREE.Vector3() }, point: { value: new THREE.Vector2() }, radius: { value: 0.0001 } });
    if (key === 'advection') add({ uVelocity: { value: null }, uSource: { value: null }, dt: { value: 0.016 }, dissipation: { value: 1 } });
    if (key === 'divergence') add({ uVelocity: { value: null } });
    if (key === 'curl') add({ uVelocity: { value: null } });
    if (key === 'vorticity') add({ uVelocity: { value: null }, uCurl: { value: null }, curl: { value: 30 }, dt: { value: 0.016 } });
    if (key === 'pressure') add({ uPressure: { value: null }, uDivergence: { value: null } });
    if (key === 'gradientSubtract') add({ uPressure: { value: null }, uVelocity: { value: null } });
    return u;
  }

  _makeRT(w, h, format, filter) {
    const rt = new THREE.WebGLRenderTarget(w, h, {
      format, type: this.halfFloat,
      minFilter: filter, magFilter: filter,
      depthBuffer: false, stencilBuffer: false,
      wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping,
    });
    rt.texture.colorSpace = THREE.NoColorSpace;   // raw simulation data — never sRGB-decode
    rt.texture.generateMipmaps = false;
    return rt;
  }
  _makeDouble(w, h, format, filter) {
    let a = this._makeRT(w, h, format, filter), b = this._makeRT(w, h, format, filter);
    return { get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; } };
  }

  _initFBOs() {
    const { SIM, DYE } = this.config;
    const L = this.linearOK ? THREE.LinearFilter : THREE.NearestFilter;
    this.velocity = this._makeDouble(SIM, SIM, THREE.RGFormat, L);
    this.dye = this._makeDouble(DYE, DYE, THREE.RGBAFormat, L);
    this.divergence = this._makeRT(SIM, SIM, THREE.RedFormat, THREE.NearestFilter);
    this.curlRT = this._makeRT(SIM, SIM, THREE.RedFormat, THREE.NearestFilter);
    this.pressure = this._makeDouble(SIM, SIM, THREE.RedFormat, THREE.NearestFilter);
    this.simTexel = new THREE.Vector2(1 / SIM, 1 / SIM);
    this.dyeTexel = new THREE.Vector2(1 / DYE, 1 / DYE);
  }

  get velocityTexture() { return this.velocity.read.texture; }
  get dyeTexture() { return this.dye.read.texture; }

  _blit(mat, target) {
    this.quad.material = mat;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.cam);
  }

  // point/dir in normalized [0,1] space; dir is velocity (already scaled)
  splat(x, y, dx, dy, r, g, b) {
    const m = this.mats.splat, u = m.uniforms;
    u.texelSize.value.copy(this.simTexel);
    // velocity splat
    u.uTarget.value = this.velocity.read.texture;
    u.aspectRatio.value = this.config.aspect;
    u.point.value.set(x, y);
    u.radius.value = this._radius();
    u.color.value.set(dx, dy, 0);
    this._blit(m, this.velocity.write); this.velocity.swap();
    // dye splat
    u.uTarget.value = this.dye.read.texture;
    u.color.value.set(r, g, b);
    this._blit(m, this.dye.write); this.dye.swap();
  }

  _radius() {
    let r = this.config.SPLAT_RADIUS / 100.0;
    if (this.config.aspect > 1) r *= this.config.aspect;
    return r;
  }

  step(dt) {
    dt = Math.min(dt, 0.016666);   // cap so a tab-switch stall can't explode advection
    const c = this.config, m = this.mats;
    // curl
    m.curl.uniforms.texelSize.value.copy(this.simTexel);
    m.curl.uniforms.uVelocity.value = this.velocity.read.texture;
    this._blit(m.curl, this.curlRT);
    // vorticity
    m.vorticity.uniforms.texelSize.value.copy(this.simTexel);
    m.vorticity.uniforms.uVelocity.value = this.velocity.read.texture;
    m.vorticity.uniforms.uCurl.value = this.curlRT.texture;
    m.vorticity.uniforms.curl.value = c.CURL;
    m.vorticity.uniforms.dt.value = dt;
    this._blit(m.vorticity, this.velocity.write); this.velocity.swap();
    // divergence
    m.divergence.uniforms.texelSize.value.copy(this.simTexel);
    m.divergence.uniforms.uVelocity.value = this.velocity.read.texture;
    this._blit(m.divergence, this.divergence);
    // clear pressure (decay)
    m.clear.uniforms.texelSize.value.copy(this.simTexel);
    m.clear.uniforms.uTexture.value = this.pressure.read.texture;
    m.clear.uniforms.value.value = c.PRESSURE;
    this._blit(m.clear, this.pressure.write); this.pressure.swap();
    // pressure jacobi
    m.pressure.uniforms.texelSize.value.copy(this.simTexel);
    m.pressure.uniforms.uDivergence.value = this.divergence.texture;
    for (let i = 0; i < c.PRESSURE_ITERATIONS; i++) {
      m.pressure.uniforms.uPressure.value = this.pressure.read.texture;
      this._blit(m.pressure, this.pressure.write); this.pressure.swap();
    }
    // gradient subtract
    m.gradientSubtract.uniforms.texelSize.value.copy(this.simTexel);
    m.gradientSubtract.uniforms.uPressure.value = this.pressure.read.texture;
    m.gradientSubtract.uniforms.uVelocity.value = this.velocity.read.texture;
    this._blit(m.gradientSubtract, this.velocity.write); this.velocity.swap();
    // advect velocity
    const adv = m.advection;
    adv.uniforms.texelSize.value.copy(this.simTexel);
    adv.uniforms.uVelocity.value = this.velocity.read.texture;
    adv.uniforms.uSource.value = this.velocity.read.texture;
    adv.uniforms.dt.value = dt;
    adv.uniforms.dissipation.value = c.VELOCITY_DISSIPATION;
    this._blit(adv, this.velocity.write); this.velocity.swap();
    // advect dye
    adv.uniforms.texelSize.value.copy(this.simTexel); // sample velocity at sim res
    adv.uniforms.uVelocity.value = this.velocity.read.texture;
    adv.uniforms.uSource.value = this.dye.read.texture;
    adv.uniforms.dissipation.value = c.DENSITY_DISSIPATION;
    this._blit(adv, this.dye.write); this.dye.swap();

    this.renderer.setRenderTarget(null);
  }

  setAspect(a) { this.config.aspect = a; }

  dispose() {
    [this.velocity.read, this.velocity.write, this.dye.read, this.dye.write,
     this.divergence, this.curlRT, this.pressure.read, this.pressure.write].forEach(rt => rt && rt.dispose());
    Object.values(this.mats).forEach(m => m.dispose());
    this.quad.geometry.dispose();
  }
}
