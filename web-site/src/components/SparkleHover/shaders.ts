export const vertexShader = `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// chande-imgtiles.js ile aynı mantık: görsel kare hücrelere bölünür, imlecin
// etrafındaki hücreler küçülür / dışarı kayar ve her hücre kendi görsel parçasını
// taşır. Aradaki boşluklardan arkadaki zemin rengi (uGap) görünür.
export const fragmentShader = `
  uniform sampler2D uTexture;
  uniform vec2 uImageSize;  // görselin doğal boyutu (cover kırpma için)
  uniform vec2 uRes;        // kart boyutu (px)
  uniform vec2 uPad;        // her yandaki taşma payı, kart boyutuna oranla
  uniform vec2 uGrid;       // yatay / dikey hücre sayısı
  uniform vec2 uMouse;      // imleç, kart koordinatı 0..1 (sol-üst orijin)
  uniform float uOn;        // 0..1 hover açılıp kapanması
  uniform float uRadius;    // etki yarıçapı (hücre cinsinden)
  uniform float uShrink;
  uniform float uPush;
  uniform float uGlow;
  uniform float uCorners;
  uniform float uMode;      // 0 push · 1 ripple · 2 scatter
  uniform float uTime;
  uniform vec3 uGap;

  varying vec2 vUv;

  vec3 sampleImage(vec2 uv) {
    float containerAspect = uRes.x / uRes.y;
    float imageAspect = uImageSize.x / uImageSize.y;
    vec2 cover = vec2(
      min(containerAspect / imageAspect, 1.0),
      min(imageAspect / containerAspect, 1.0)
    );
    uv.y = 1.0 - uv.y; // DOM orijini -> doku orijini
    return texture2D(uTexture, uv * cover + (1.0 - cover) * 0.5).rgb;
  }

  float brickAt(vec2 g, vec2 c, out vec3 col, out float infl) {
    vec2 d = (c + 0.5) - uMouse * uGrid;
    float dist = length(d);
    infl = uOn * (1.0 - smoothstep(0.0, uRadius, dist));
    infl *= infl * (3.0 - 2.0 * infl);
    if (uMode > 0.5 && uMode < 1.5) {
      infl *= mix(0.15, 1.0, 0.5 + 0.5 * sin(dist * 1.1 - uTime * 5.0));
    }
    vec2 away = dist > 1e-4 ? d / dist : vec2(0.0);

    // Yalnızca gerçekten küçülen / kayan hücrelerin köşesi yuvarlanır;
    // yerinden oynamayan hücreler kare ve bitişik kalır -> görselde ızgara çizgisi yok.
    float amt = max(
      uShrink * infl,
      (uMode > 1.5 ? 0.9 : 0.5 - 0.5 * (1.0 - uShrink * infl)) * clamp(uPush * infl, 0.0, 1.0)
    );
    float k = smoothstep(0.02, 0.15, amt);
    float extent = 0.5 * (1.0 - uShrink * infl);

    vec2 local = g - (c + 0.5);
    if (uMode > 1.5) {
      local -= away * clamp(uPush * infl, 0.0, 1.0) * 0.9;
    } else {
      float room = 0.5 - extent;
      local -= clamp(away * room * uPush * infl, -room, room);
    }

    float radius = uCorners * extent * k;
    vec2 q = abs(local) - (extent - radius);
    float bd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float aa = max(uGrid.x / max(uRes.x, 1.0), 0.0008);
    float brick = 1.0 - smoothstep(-aa, aa, bd);

    // hücrenin kendi görsel parçası (hücreyle birlikte küçülür)
    vec2 src = (c + 0.5 + local * (0.5 / max(extent, 0.001))) / uGrid;
    col = sampleImage(clamp(src, 0.0005, 0.9995)) * (1.0 + uGlow * infl);
    return brick;
  }

  void main() {
    vec2 uv = vUv * (1.0 + 2.0 * uPad) - uPad;
    uv.y = 1.0 - uv.y; // DOM gibi sol-üst orijin
    float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
    vec2 g = uv * uGrid;
    vec2 cell = floor(g);

    // Komşu hücrelerin örtüsünü topla (iki bitişik hücrenin kenarı 0.5 + 0.5 = 1,
    // dikiş görünmez); renk = örtüye göre ortalama.
    vec3 sum = vec3(0.0);
    float cover = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 nc = cell + vec2(float(i), float(j));
        if (nc.x < 0.0 || nc.y < 0.0 || nc.x > uGrid.x - 1.0 || nc.y > uGrid.y - 1.0) continue;
        vec3 c;
        float f;
        float b = brickAt(g, nc, c, f);
        sum += c * b;
        cover += b;
      }
    }
    vec3 col = cover > 0.0001 ? sum / cover : vec3(0.0);
    cover = min(cover, 1.0);

    // kart içinde: boşluk = arkadaki zemin; taşma payında: yalnızca dışarı kayan hücreler
    vec3 outCol = inside > 0.5 ? mix(uGap, col, cover) : col;
    float a = inside > 0.5 ? 1.0 : cover;
    gl_FragColor = vec4(outCol * a, a);
  }
`;
