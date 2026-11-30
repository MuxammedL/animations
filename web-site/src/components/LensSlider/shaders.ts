export const vertexSource = `
  attribute vec2 aPosition;
  varying vec2 vUv;

  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

export const fragmentSource = `
  precision highp float;

  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform vec2 uCoverFrom;
  uniform vec2 uCoverTo;
  uniform vec2 uResolution;
  uniform float uMix;
  uniform float uDistortion;
  uniform float uEnergy;

  varying vec2 vUv;

  // Merkezden uzaklaştıkça artan fıçı (barrel) bükülmesi
  vec2 bend(vec2 p, float strength) {
    float aspect = uResolution.x / uResolution.y;
    vec2 q = p * vec2(aspect, 1.0);
    float r2 = dot(q, q) / (aspect * aspect + 1.0) * 4.0;
    return p * (1.0 + strength * (r2 - 1.0));
  }

  // Kenar bulanıklığı + renk sapması (chromatic aberration)
  vec3 lensSample(sampler2D map, vec2 cover, float zoom, float blur) {
    vec2 centered = vUv - 0.5;
    float edge = smoothstep(0.18, 0.72, length(centered));
    vec2 p = bend(centered, uDistortion) / zoom;
    float radius = (edge * 0.006 + blur * 0.018);
    float split = edge * (0.006 + uEnergy * 0.018);
    vec3 color = vec3(0.0);

    // Altın açı ile dağıtılmış 8 örnek
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      float angle = fi * 2.39996;
      vec2 offset = vec2(cos(angle), sin(angle)) * sqrt((fi + 0.5) / 8.0) * radius;
      vec2 base = p + offset;
      color.r += texture2D(map, base * (1.0 + split) * cover + 0.5).r;
      color.g += texture2D(map, base * cover + 0.5).g;
      color.b += texture2D(map, base * (1.0 - split) * cover + 0.5).b;
    }

    return color / 8.0;
  }

  // Altı bıçaklı diyafram şekli
  float irisDistance(vec2 p, float rotation) {
    float sector = 6.2831853 / 6.0;
    float angle = atan(p.y, p.x) + rotation;
    return cos(floor(0.5 + angle / sector) * sector - angle) * length(p);
  }

  void main() {
    float aspect = uResolution.x / uResolution.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    float corner = length(vec2(aspect, 1.0) * 0.5);

    float radius = uMix * (corner + 0.03);
    float distanceToIris = irisDistance(p, uMix * 2.1);
    float inside = 1.0 - smoothstep(radius - 0.006, radius + 0.006, distanceToIris);
    inside *= step(0.0001, uMix);

    vec3 outgoing = vec3(0.0);
    vec3 incoming = vec3(0.0);
    if (inside < 0.999) outgoing = lensSample(uFrom, uCoverFrom, 1.04 + uMix * 0.35, uMix);
    if (inside > 0.001) incoming = lensSample(uTo, uCoverTo, 1.04 + (1.0 - uMix) * 0.45, 1.0 - uMix);
    vec3 color = mix(outgoing * (1.0 - uMix * 0.45), incoming, inside);

    // Diyafram kenarındaki ince ışık çizgisi
    float rim = 1.0 - smoothstep(0.0, 0.012, abs(distanceToIris - radius));
    color += rim * sin(uMix * 3.1415927) * 0.45;

    // Vinyet
    color *= 1.0 - smoothstep(0.35, 0.85, length(vUv - 0.5)) * 0.65;

    gl_FragColor = vec4(color, 1.0);
  }
`;
