// Referans: chande-field.js shader'ı (gradient-studio 'Slats' formu + Mosaic). Hesaplar birebir.
// Slats: N dikey sütun, her biri renk rampasını döndürür, ölçülmüş bir eğriyle 'çekilir' (slatPluck).
// Mosaic: her hücre merkezindeki rengi okur, yuvarlatılmış köşeli, kabartmalı ve düğmeli bir tuğla çizer.
// Hover: imleç çevresindeki tuğlalar küçülür / itilir / dalgalanır, aralardan zemin görünür.

export const FIELD_VERT = /* glsl */ `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

export const FIELD_FRAG = /* glsl */ `
precision highp float;
#define TAU 6.2831853071795864
varying vec2 vUv;
uniform vec2 uResolution;
uniform vec3 uColors[4];
uniform float uPhase;
uniform float uLineCount;
uniform float uLineOffset;
uniform float uLineOrder;
uniform float uSoftness;
uniform float uMosaicOn;
uniform float uMosaicDetail;
uniform float uMosaicGap;
uniform float uMosaicCorners;
uniform float uMosaicBevel;
uniform float uMosaicStuds;
uniform float uContrast;
uniform float uSaturation;
uniform float uVignette;
uniform float uGrainAmount;
uniform float uGrainSize;
uniform float uFlip;
uniform vec2 uMouse;        // vị trí chuột trong toạ độ uv của vùng (đã tính lật)
uniform float uHover;       // 0..1, bật/tắt dần
uniform float uHoverRadius;
uniform float uHoverShrink;
uniform float uHoverPush;
uniform float uHoverWarp;
uniform float uHoverGlow;
uniform vec3 uHoverGap;
uniform float uHoverFlat;
uniform vec2 uPad;          // khung vẽ nới ra mỗi phía (tỉ lệ theo cỡ vùng) cho ô dạt tràn ra
uniform float uHoverMode;   // 0 push · 1 ripple · 2 scatter (dạt ô)
uniform float uHoverTime;   // giây, cho sóng
uniform float uIntro;       // 0..1 — xuất hiện sau màn loading: từng viên gạch bung ra lần lượt

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

vec3 rampColor(float t) {
  float s = clamp(t, 0.0, 1.0) * 3.0;
  vec3 c = uColors[0];
  for (int i = 0; i < 3; i++) {
    float w = clamp(s - float(i), 0.0, 1.0);
    float aa = clamp(RAMP_AA(s) * 0.5, 0.0004, 0.5);
    float crisp = smoothstep(0.5 - aa, 0.5 + aa, w);
    c = mix(c, uColors[i + 1], mix(crisp, smoothstep(0.0, 1.0, w), uSoftness));
  }
  return c;
}

float lineQueue(float line, float count) {
  float centre = (count - 1.0) * 0.5;
  float fromCentre = abs(line - centre) / max(centre, 1.0);
  if (uLineOrder < 0.5) return fromCentre;
  if (uLineOrder < 1.5) return line / max(count - 1.0, 1.0);
  if (uLineOrder < 2.5) return mod(line, 2.0);
  if (uLineOrder < 3.5) return 1.0 - fromCentre;
  return hash(vec2(line, 7.0));
}

float slatPluck(float t) {
  float s = -0.2132;
  s += 0.2610 * cos(TAU * t + 1.242);
  s += 0.0920 * cos(TAU * 2.0 * t + 0.114);
  s += 0.0384 * cos(TAU * 3.0 * t - 0.549);
  s += 0.0202 * cos(TAU * 4.0 * t - 1.081);
  s += 0.0106 * cos(TAU * 5.0 * t - 1.681);
  s += 0.0046 * cos(TAU * 6.0 * t - 2.294);
  return s;
}

vec3 shadeAt(vec2 uv) {
  float column = floor(uv.x * uLineCount);
  float queue = lineQueue(column, uLineCount);
  float f = fract(uv.y + slatPluck(uPhase - queue * uLineOffset));
  return rampColor(fract(f));
}

vec3 saturate3(vec3 color, float amount) {
  float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
  return mix(vec3(grey), color, amount);
}

// Một viên ô của cell c, xét tại điểm g (toạ độ theo ô). Trả độ phủ (0..1), ghi
// màu đã chiếu sáng (lit) và mức ảnh hưởng của chuột lên viên đó (infl).
// scatter = 0: ô CO LẠI và TRƯỢT trong phạm vi ô của chính nó (không tràn sang ô
// bên nên không bị cắt). scatter = 1: ô giữ cỡ, bị ĐẨY ra xa chuột tới 0.9 ô
// (main() xét cả ô lân cận). Màu field bị kéo về phía con trỏ như qua thấu kính,
// ô sáng lên một chút. Tính theo đơn vị ô nên tròn đều ở mọi tỉ lệ vùng.
float brickAt(vec2 g, vec2 c, vec2 grid, float scatter, out vec3 lit, out float infl) {
  vec2 cellUv = (c + 0.5) / grid;
  vec2 dCells = (cellUv - uMouse) * grid;
  float dist = length(dCells);
  infl = uHover * (1.0 - smoothstep(0.0, uHoverRadius, dist));
  infl *= infl * (3.0 - 2.0 * infl);
  if (uHoverMode > 0.5 && uHoverMode < 1.5) {
    // vòng sóng lan ra: đỉnh sóng đi ra ngoài theo thời gian, mờ dần về rìa
    float wave = 0.5 + 0.5 * sin(dist * 1.1 - uHoverTime * 5.0);
    infl *= mix(0.15, 1.0, wave);
  }
  vec2 away = dist > 1e-4 ? dCells / dist : vec2(0.0);
  vec3 tint = shadeAt(cellUv - away / grid * infl * uHoverWarp);

  float extent = (0.5 - uMosaicGap * 0.5) * (1.0 - uHoverShrink * infl);
  // intro: mỗi viên một ngưỡng (theo hàng + chút ngẫu nhiên), bung từ 0 lên đủ cỡ
  if (uIntro < 0.999) {
    float seed = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453);
    float order = (c.y / max(grid.y, 1.0)) * 0.6 + seed * 0.4;
    float ik = clamp((uIntro * 1.35 - order) / 0.35, 0.0, 1.0);
    extent *= ik * ik * (3.0 - 2.0 * ik);
  }
  vec2 local = g - (c + 0.5);
  if (scatter > 0.5) {
    local -= away * clamp(uHoverPush * infl, 0.0, 1.0) * 0.9;
  } else {
    float room = 0.5 - extent;
    local -= clamp(away * room * uHoverPush * infl, -room, room);
  }
  float radius = uMosaicCorners * extent;
  vec2 corner = max(abs(local) - (extent - radius), 0.0);
  float brickDistance = length(corner) - radius;
  // khử răng cưa theo cỡ điểm ảnh (đơn vị ô / px) — không dùng fwidth vì hàm
  // này chạy trong vòng lặp / nhánh rẽ theo từng điểm ảnh
  float edgeAA = max(grid.x / max(uResolution.x, 1.0), 0.0008);
  float brick = 1.0 - smoothstep(-edgeAA, edgeAA, brickDistance);

  vec2 key = normalize(vec2(-0.7, 0.7));
  vec2 slope = local / max(extent, 0.001);
  float rim = smoothstep(0.25, 1.0, max(abs(slope.x), abs(slope.y)));
  float flatK = 1.0 - uHoverFlat * infl; // ("flat" là từ khoá GLSL)
  float relief = dot(normalize(slope + vec2(1e-5)), key) * rim * flatK;
  lit = tint * (1.0 + uMosaicBevel * relief) * (1.0 + uHoverGlow * infl);

  if (uMosaicStuds > 0.001) {
    float studRadius = uMosaicStuds * extent * 0.62;
    float studDistance = length(local) - studRadius;
    float stud = 1.0 - smoothstep(-edgeAA, edgeAA, studDistance);
    float studSlope = clamp(length(local) / max(studRadius, 0.001), 0.0, 1.0);
    float studRelief = dot(normalize(local + vec2(1e-5)), key) * studSlope * flatK;
    lit = mix(lit, tint * (1.0 + uMosaicBevel * (0.25 * flatK + studRelief)) * (1.0 + uHoverGlow * infl), stud);
  }
  return brick;
}

void main() {
  // uPad > 0: khung vẽ rộng hơn vùng một ô mỗi phía; uv ngoài [0, 1] là phần
  // nới ra — trong suốt, chỉ hiện những ô bị dạt tràn ra khỏi mép vùng.
  vec2 vu = vUv * (1.0 + 2.0 * uPad) - uPad;
  vec2 uv = vec2(vu.x, uFlip > 0.5 ? 1.0 - vu.y : vu.y);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  float alpha = inside;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 centered = (uv - 0.5) * vec2(aspect, 1.0);
  float angle = uPhase * TAU;
  vec3 color;
  float reveal = 0.0; // phần nền trắng lộ ra dưới ô khi rê chuột

  if (uMosaicOn > 0.5) {
    // Số hàng = số cột / tỉ lệ khung, làm tròn tới số GẦN NHẤT (giữ trọn hàng, không có
    // hàng cụt ở mép). Làm tròn xuống thì dải mỏng — vd 10.5:1, 40 cột = 3.8 hàng -> 3 —
    // ô bị kéo cao ~27%; làm tròn gần nhất (-> 4) ô lệch vuông tối đa nửa hàng.
    vec2 grid = vec2(uMosaicDetail, max(1.0, floor(uMosaicDetail / max(aspect, 0.001) + 0.5)));
    vec2 g = uv * grid; // toạ độ theo ô
    vec2 cell = floor(g);
    vec3 lit;
    float infl;
    float brick = brickAt(g, cell, grid, 0.0, lit, infl) * inside;
    float inflMax = infl * inside;
    // DẠT Ô (uHoverMode 2): ô không co, bị đẩy ra xa chuột tới gần 1 ô — có thể
    // trượt sang chỗ ô bên cạnh, nên điểm ảnh phải xét cả 8 ô quanh nó xem viên
    // nào đang đè lên mình. Chỉ làm ở gần chuột; ngoài đó đường nhanh ở trên.
    if (uHoverMode > 1.5 && uHover > 0.001) {
      float dc = length(((cell + 0.5) / grid - uMouse) * grid);
      if (dc < uHoverRadius + 2.0) {
        float best = -1.0;
        vec3 bestLit = vec3(0.0);
        float bestBrick = 0.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 nc = cell + vec2(float(i), float(j));
            // chỉ ô CÓ THẬT của vùng mới dạt được (không mọc ô ngoài mép)
            if (nc.x < 0.0 || nc.y < 0.0 || nc.x > grid.x - 1.0 || nc.y > grid.y - 1.0) continue;
            vec3 l;
            float f;
            float b = brickAt(g, nc, grid, 1.0, l, f);
            inflMax = max(inflMax, f);
            // phủ thật thắng viền khử răng cưa; cùng phủ thì viên gần chuột nằm trên
            float score = b * 10.0 + f;
            if (b > 0.001 && score > best) {
              best = score;
              bestLit = l;
              bestBrick = b;
            }
          }
        }
        lit = bestLit;
        brick = bestBrick;
      }
    }
    color = mix(rampColor(0.0) * 0.3, clamp(lit, 0.0, 1.0), brick);
    // intro: khe giữa các viên trong suốt tới gần cuối mới lấp nền
    if (uIntro < 0.999) alpha *= mix(brick, 1.0, smoothstep(0.85, 1.0, uIntro));
    // Khe trong vùng chuột: bão hoà nhanh (infl 0.15 đã trắng hẳn) để không còn
    // dải xám pha giữa khe tối và nền trắng ở rìa vùng ảnh hưởng.
    reveal = (1.0 - brick) * smoothstep(0.0, 0.15, inflMax) * inside;
    // ngoài vùng: chỉ có ô tràn ra, độ phủ = độ trong suốt
    if (inside < 0.5) {
      color = clamp(lit, 0.0, 1.0);
      alpha = brick;
    }
  } else {
    color = shadeAt(uv);
  }

  color = clamp((color - 0.5) * uContrast + 0.5, 0.0, 1.0);
  color = clamp(saturate3(color, uSaturation), 0.0, 1.0);
  float edge = length(centered * vec2(1.0 / max(aspect, 0.001), 1.0)) * 1.35;
  color *= mix(1.0, smoothstep(1.15, 0.25, edge), uVignette);
  vec2 grainCell = floor(gl_FragCoord.xy / max(uGrainSize, 0.25));
  float grain = hash(grainCell + vec2(sin(angle) * 37.0, cos(angle) * 61.0)) - 0.5;
  color = clamp(color + grain * uGrainAmount, 0.0, 1.0);
  // nền trắng đè SAU mọi bước chỉnh màu -> đúng màu hoverGapColor, phẳng tuyệt đối
  color = mix(color, uHoverGap, reveal);
  gl_FragColor = vec4(color * alpha, alpha); // premultiplied (canvas mặc định)
}`;
