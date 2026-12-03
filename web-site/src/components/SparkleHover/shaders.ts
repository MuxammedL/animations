export const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

export const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uImageSize;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uBleed;
  uniform float uHover;
  uniform float uCellSize;
  uniform float uRadius;
  uniform float uPush;
  uniform float uShrink;
  uniform vec3 uGapColor;

  varying vec2 vUv;

  float roundedBox(vec2 point, float size, float radius) {
    vec2 q = abs(point) - size + radius;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  }

  float insideImage(vec2 point) {
    return step(0.0, point.x)
      * step(point.x, uResolution.x)
      * step(0.0, point.y)
      * step(point.y, uResolution.y);
  }

  vec3 getImageColor(vec2 point) {
    float containerAspect = uResolution.x / uResolution.y;
    float imageAspect = uImageSize.x / uImageSize.y;

    vec2 cover = vec2(
      min(containerAspect / imageAspect, 1.0),
      min(imageAspect / containerAspect, 1.0)
    );

    vec2 uv = (point / uResolution) * cover + (1.0 - cover) * 0.5;
    return texture2D(uTexture, uv).rgb;
  }

  void main() {
    vec2 pixel = vUv * (uResolution + 2.0 * uBleed) - uBleed;
    vec2 cell = floor(pixel / uCellSize);
    float softness = 0.5 * uCellSize / uRadius;
    vec4 color = vec4(0.0);

    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) {
        vec2 center = (cell + vec2(x, y) + 0.5) * uCellSize;
        vec2 delta = (center - uMouse) / uRadius;
        vec2 direction = delta / sqrt(
          delta * delta + softness * softness
        );

        vec2 offset = vec2(
          direction.x
            * exp(-delta.y * delta.y * 8.0)
            * exp(-delta.x * delta.x * 2.0),
          direction.y
            * exp(-delta.x * delta.x * 8.0)
            * exp(-delta.y * delta.y * 2.0)
        ) * uPush * uCellSize * uHover;

        float falloff = exp(-dot(delta, delta) * 3.0) * uHover;
        float size = uCellSize * 0.5 * (1.0 - uShrink * falloff) + 0.5;
        float radius = uCellSize * 0.2 * falloff;

        vec2 point = pixel - offset;
        float alpha = smoothstep(
          0.5,
          -0.5,
          roundedBox(point - center, size, radius)
        ) * insideImage(point);

        color = mix(color, vec4(getImageColor(point), 1.0), alpha);
      }
    }

    gl_FragColor = color;
  }
`;
