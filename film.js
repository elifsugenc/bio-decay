// Bioplastik parçayı çizen kısım. Ekran kartında çalışıyor, yoksa yüzden fazla parça takılırdı.
// Her parça: fotoğraf dokusu + arkasından ne kadar göründüğü + çatlakları + dokunma izleri.

const KOSE = `
attribute vec2 a; uniform vec2 ekran, yer, boy; uniform float don; varying vec2 p;
void main(){
  p = a * 1.12;
  vec2 q = p * boy * 0.5; float c = cos(don), s = sin(don);
  q = vec2(c*q.x - s*q.y, s*q.x + c*q.y) + yer;
  gl_Position = vec4(q.x/ekran.x*2.0-1.0, 1.0-q.y/ekran.y*2.0, 0.0, 1.0);
}`;

const NOKTA = `
precision highp float;
varying vec2 p;
uniform sampler2D doku, arka;
uniform vec2 ekran, arkaBoy;
uniform float satir, kuru, opak, tohum, catlak, piksel, soluk, yerde, su, kuf;
uniform vec3 izler[5]; uniform vec3 basi;

float rast(float n){ return fract(sin(n*127.1 + tohum*311.7) * 43758.5453); }
float nokta(vec2 i){ return fract(sin(dot(i, vec2(127.1,311.7)) + tohum*17.0) * 43758.5453); }
float gurultu(vec2 q){
  vec2 i = floor(q), f = fract(q); f = f*f*(3.0-2.0*f);
  return mix(mix(nokta(i), nokta(i+vec2(1,0)), f.x), mix(nokta(i+vec2(0,1)), nokta(i+vec2(1,1)), f.x), f.y);
}
vec2 ayna(vec2 u){ return 1.0 - abs(mod(u, 2.0) - 1.0); }   // dokunun kenarı görünmesin diye aynalıyorum
vec3 foto(vec2 u, float sutun){
  u = ayna(u) * 0.97 + 0.015;
  return texture2D(doku, vec2((u.x + sutun)/3.0, (u.y + satir)/3.0)).rgb;
}
vec3 yuzey(vec2 u){
  // 0 taze, 1 kurumuş, 2 yaşlı. Aradaki günlerde iki fotoğraf karışıyor.
  float k = kuru * 2.0;
  return k < 1.0 ? mix(foto(u,0.0), foto(u,1.0), k) : mix(foto(u,1.0), foto(u,2.0), k-1.0);
}

void main(){
  // ----- biçim: dört köşesinden klipsli, kurudukça kenarları içeri çekiliyor -----
  float cek = 0.04 + 0.20 * kuru;
  // ıslanınca ağırlaşıp ortasından sarkıyor. Klipsler köşeyi tutuyor.
  vec2 s = vec2(p.x, p.y - su * 0.17 * (1.0-p.x*p.x) * (0.55 + 0.45*p.y));
  vec2 k = max(1.0 - p*p, 0.0);
  float ex = 0.95 - cek*max(k.y,0.0) - 0.10*(gurultu(vec2(p.y*2.6, sign(p.x)*5.0))-0.35)*(0.4+kuru);
  float ey = 0.95 - cek*max(k.x,0.0) - 0.10*(gurultu(vec2(p.x*2.6, sign(p.y)*5.0+20.0))-0.35)*(0.4+kuru);
  float d = min(ex - abs(s.x), ey - abs(s.y));

  // ----- çatlaklar: numunelerimdeki gibi ortası geniş, uçları sivri yarıklar -----
  for (int i = 0; i < 3; i++) {
    float n = float(i);
    float ac = clamp(catlak*3.0 - n*0.7, 0.0, 1.0);
    if (ac <= 0.0) continue;
    vec2 m = vec2(rast(n+1.0), rast(n+2.7)) * 1.3 - 0.65;
    float aci = rast(n+5.1) * 6.283;
    vec2 yon = vec2(cos(aci), sin(aci));
    float t = dot(p-m, yon) / (0.20 + 0.50*ac);
    float yan = dot(p-m, vec2(-yon.y, yon.x)) + (gurultu(vec2(t*2.2, n*9.0))-0.5)*0.34;
    float gen = 0.085 * ac * (1.0 - t*t) * (0.5 + gurultu(vec2(t*5.0, n*3.0+40.0)));
    if (abs(t) < 1.0) d = min(d, abs(yan) - gen);
  }
  float kapla = smoothstep(-piksel, piksel, d);
  if (kapla < 0.01) discard;

  // ----- doku: her parça fotoğrafın başka bir yerinden, başka yöne dönük -----
  vec2 q = p * 0.5;
  if (rast(8.0) > 0.5) q = q.yx;
  if (rast(9.0) > 0.5) q.x = -q.x;
  if (rast(10.0) > 0.5) q.y = -q.y;
  vec2 u = q * 0.85 + vec2(rast(11.0), rast(12.0));
  // esnekken parmağın altında çöküyor, kuruyunca çökmüyor
  float cok = basi.z * exp(-dot(p-basi.xy, p-basi.xy)*5.0) * (1.0-kuru);
  u -= (p - basi.xy) * cok * 0.16;
  vec3 r = yuzey(u);
  float a = dot(r, vec3(0.33));
  vec2 egim = vec2(dot(yuzey(u+vec2(0.02,0.0)), vec3(0.33)) - a, dot(yuzey(u+vec2(0.0,0.02)), vec3(0.33)) - a);

  // ----- dokunma izleri: parmak izi gibi halkalar -----
  for (int i = 0; i < 5; i++) {
    if (izler[i].z <= 0.0) continue;
    vec2 v = p - izler[i].xy; float uz = length(v * vec2(1.25, 1.0));
    float iz = smoothstep(0.30, 0.20, uz) * izler[i].z;
    r *= 1.0 - iz * (0.20 + 0.22 * smoothstep(-0.2, 0.6, sin(uz*75.0 + gurultu(v*6.0)*4.0)));
  }

  // ----- arkası: opaklık arttıkça hem bulanık hem kapalı -----
  vec2 g = gl_FragCoord.xy / ekran; g.y = 1.0 - g.y;
  g += (egim * 60.0 * (1.0-opak) + (p-basi.xy)*cok*14.0) / arkaBoy;
  vec2 y = (1.0 + 9.0*opak) / arkaBoy;
  vec3 b = (texture2D(arka,g).rgb*2.0 + texture2D(arka,g+vec2(y.x,0)).rgb + texture2D(arka,g-vec2(y.x,0)).rgb
          + texture2D(arka,g+vec2(0,y.y)).rgb + texture2D(arka,g-vec2(0,y.y)).rgb) / 6.0;

  // ışık içinden geçince malzemenin rengini alıyor
  vec3 gecen = b * mix(vec3(1.0), pow(max(r,0.02), vec3(0.75)), 0.55 + 0.45*opak);
  vec3 renk = mix(gecen, r, opak);
  renk += smoothstep(0.55, 0.95, a) * (0.18*(1.0-kuru) + 0.30*su);   // tazeyken ve ıslakken parlıyor
  renk *= 1.0 - 0.28 * smoothstep(0.10, 0.0, d) * (0.4 + 0.6*opak); // kenarı daha kalın
  // küf: gri yeşil, ortası koyu kenarı tüylü lekeler
  if (kuf > 0.0) {
    float leke = gurultu(p*2.3 + 7.0)*0.6 + gurultu(p*5.5 + 31.0)*0.3 + gurultu(p*17.0)*0.22;
    float esik = 0.93 - 0.65*kuf + 0.17*kuf*kuf;   // başta da fark edilsin, sonda her yeri kaplamasın
    vec3 kufRenk = mix(vec3(0.80,0.83,0.76), vec3(0.27,0.35,0.30), smoothstep(esik+0.03, esik+0.16, leke));
    renk = mix(renk, kufRenk * (0.85 + 0.3*nokta(floor(p*46.0))), smoothstep(esik-0.02, esik+0.03, leke) * 0.9);
  }
  renk = mix(renk, vec3(1.0), soluk);
  gl_FragColor = vec4(renk, 1.0) * kapla * yerde;
}`;

function filmMakinesi(tuval, hazir) {
  const gl = tuval.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  [[gl.VERTEX_SHADER, KOSE], [gl.FRAGMENT_SHADER, NOKTA]].forEach(([tur, yazi]) => {
    const s = gl.createShader(tur);
    gl.shaderSource(s, yazi); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  });
  gl.linkProgram(program); gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const adres = {};
  const u = (ad) => adres[ad] || (adres[ad] = gl.getUniformLocation(program, ad));
  const dokuKur = (sira) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + sira); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };
  dokuKur(0); dokuKur(1);
  gl.uniform1i(u('doku'), 0); gl.uniform1i(u('arka'), 1);

  let dokuHazir = false;
  const resim = new Image();
  resim.onload = () => {
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, resim);
    dokuHazir = true; if (hazir) hazir();
  };
  resim.src = DOKU;

  return {
    // arka: duvarın arkasındaki çizim (insanlar, arka çerçeve). Parçalar onu buradan görüyor.
    basla(arka) {
      gl.viewport(0, 0, tuval.width, tuval.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, arka);
      gl.uniform2f(u('ekran'), tuval.width, tuval.height);
      gl.uniform2f(u('arkaBoy'), arka.width, arka.height);
    },
    ciz(f) {
      if (!dokuHazir) return;
      gl.uniform2f(u('yer'), f.x, f.y);
      gl.uniform2f(u('boy'), f.en, f.boy);
      gl.uniform1f(u('piksel'), 2.0 / Math.min(f.en, f.boy));
      gl.uniform1f(u('don'), f.don || 0);
      gl.uniform1f(u('satir'), f.satir);
      gl.uniform1f(u('kuru'), f.kuru);
      gl.uniform1f(u('opak'), f.opak);
      gl.uniform1f(u('catlak'), f.catlak);
      gl.uniform1f(u('tohum'), f.tohum);
      gl.uniform1f(u('su'), f.su || 0);
      gl.uniform1f(u('kuf'), f.kuf || 0);
      gl.uniform1f(u('soluk'), f.soluk || 0);
      gl.uniform1f(u('yerde'), f.gorunur === undefined ? 1 : f.gorunur);
      gl.uniform3f(u('basi'), ...(f.basi || [0, 0, 0]));
      const iz = new Float32Array(15);
      (f.izler || []).slice(-5).forEach((v, i) => iz.set([v[0], v[1], 1], i * 3));
      gl.uniform3fv(u('izler[0]'), iz);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
