export const vertexShader = `
  uniform float uBumpOffsetY;
  uniform float uBumpRadius;
  uniform float uBumpHeight;

  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec4 worldPosition = modelMatrix * vec4(position, 1.0);

    float distanceToBump = length(vec2(worldPosition.x, worldPosition.y - uBumpOffsetY));
    float falloff = max(0.0, 1.0 - distanceToBump / uBumpRadius);
    float bend = pow(sin(falloff * 1.5707963), 1.5);

    worldPosition.z += bend * uBumpHeight;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uCoverScale;
  uniform float uWidthScale;
  uniform float uMaxWidthScale;
  uniform float uSaturation;

  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * vec2(uWidthScale / uMaxWidthScale, 1.0);
    uv = uv * uCoverScale + 0.5;

    vec3 color = texture2D(uTexture, uv).rgb;
    float grayscale = dot(color, vec3(0.2126, 0.7152, 0.0722));

    gl_FragColor = vec4(mix(vec3(grayscale), color, uSaturation), 1.0);
    #include <colorspace_fragment>
  }
`;
