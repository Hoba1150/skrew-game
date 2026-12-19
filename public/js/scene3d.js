(function (globalScope) {
  'use strict';

  const Cards = globalScope.SkrewCards;

  // --- Minimal 3D Math (Vec3 & Mat4 column-major for WebGL) ---
  const Mat4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    perspective(fovyRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovyRad / 2);
      const nf = 1 / (near - far);
      const out = new Float32Array(16);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) * nf;
      out[11] = -1;
      out[14] = 2 * far * near * nf;
      return out;
    },
    lookAt(eye, target, up) {
      let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len; zy /= len; zz /= len;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len; xy /= len; xz /= len;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      const out = new Float32Array(16);
      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    },
    multiply(a, b) {
      const out = new Float32Array(16);
      for (let col = 0; col < 4; col++) {
        const b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
        out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
        out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
        out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
        out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
      }
      return out;
    },
    fromTRSTo(out, pos, rx, ry, rz, sx, sy, sz) {
      const cy = Math.cos(ry), sy_ = Math.sin(ry);
      const cx = Math.cos(rx), sx_ = Math.sin(rx);
      const cz = Math.cos(rz), sz_ = Math.sin(rz);

      const m00 = cy * cz + sy_ * sx_ * sz_;
      const m01 = cy * (-sz_) + sy_ * sx_ * cz;
      const m02 = sy_ * cx;

      const m10 = cx * sz_;
      const m11 = cx * cz;
      const m12 = -sx_;

      const m20 = -sy_ * cz + cy * sx_ * sz_;
      const m21 = sy_ * sz_ + cy * sx_ * cz;
      const m22 = cy * cx;

      out[0] = m00 * sx; out[1] = m10 * sx; out[2]  = m20 * sx; out[3]  = 0;
      out[4] = m01 * sy; out[5] = m11 * sy; out[6]  = m21 * sy; out[7]  = 0;
      out[8] = m02 * sz; out[9] = m12 * sz; out[10] = m22 * sz; out[11] = 0;
      out[12] = pos[0];  out[13] = pos[1];  out[14] = pos[2];   out[15] = 1;
      return out;
    },
    fromTRS(pos, rx, ry, rz, sx, sy, sz) {
      return Mat4.fromTRSTo(new Float32Array(16), pos, rx, ry, rz, sx, sy, sz);
    },
    invert(m) {
      const inv = new Float32Array(16);
      inv[0] = m[5]  * m[10] * m[15] - m[5]  * m[11] * m[14] - m[9]  * m[6]  * m[15] +
               m[9]  * m[7]  * m[14] + m[13] * m[6]  * m[11] - m[13] * m[7]  * m[10];
      inv[4] = -m[4]  * m[10] * m[15] + m[4]  * m[11] * m[14] + m[8]  * m[6]  * m[15] -
                m[8]  * m[7]  * m[14] - m[12] * m[6]  * m[11] + m[12] * m[7]  * m[10];
      inv[8] = m[4]  * m[9] * m[15] - m[4]  * m[11] * m[13] - m[8]  * m[5] * m[15] +
               m[8]  * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
      inv[12] = -m[4]  * m[9] * m[14] + m[4]  * m[10] * m[13] + m[8]  * m[5] * m[14] -
                 m[8]  * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
      inv[1] = -m[1]  * m[10] * m[15] + m[1]  * m[11] * m[14] + m[9]  * m[2] * m[15] -
                m[9]  * m[3]  * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
      inv[5] = m[0]  * m[10] * m[15] - m[0]  * m[11] * m[14] - m[8]  * m[2] * m[15] +
               m[8]  * m[3]  * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
      inv[9] = -m[0]  * m[9] * m[15] + m[0]  * m[11] * m[13] + m[8]  * m[1] * m[15] -
                m[8]  * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
      inv[13] = m[0]  * m[9] * m[14] - m[0]  * m[10] * m[13] - m[8]  * m[1] * m[14] +
                m[8]  * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
      inv[2] = m[1]  * m[6] * m[15] - m[1]  * m[7] * m[14] - m[5]  * m[2] * m[15] +
               m[5]  * m[3] * m[14] + m[13] * m[2] * m[7]  - m[13] * m[3] * m[6];
      inv[6] = -m[0]  * m[6] * m[15] + m[0]  * m[7] * m[14] + m[4]  * m[2] * m[15] -
                m[4]  * m[3] * m[14] - m[12] * m[2] * m[7]  + m[12] * m[3] * m[6];
      inv[10] = m[0]  * m[5] * m[15] - m[0]  * m[7] * m[13] - m[4]  * m[1] * m[15] +
                m[4]  * m[3] * m[13] + m[12] * m[1] * m[7]  - m[12] * m[3] * m[5];
      inv[14] = -m[0]  * m[5] * m[14] + m[0]  * m[6] * m[13] + m[4]  * m[1] * m[14] -
                 m[4]  * m[2] * m[13] - m[12] * m[1] * m[6]  + m[12] * m[2] * m[5];
      inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] -
                m[5] * m[3] * m[10] - m[9] * m[2] * m[7]  + m[9] * m[3] * m[6];
      inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] +
               m[4] * m[3] * m[10] + m[8] * m[2] * m[7]  - m[8] * m[3] * m[6];
      inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] -
                 m[4] * m[3] * m[9]  - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
      inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] +
                m[4] * m[2] * m[9]  + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];

      let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
      if (!det) return null;
      det = 1.0 / det;
      for (let i = 0; i < 16; i++) inv[i] *= det;
      return inv;
    },
    transformPoint(m, p) {
      const x = p[0], y = p[1], z = p[2];
      const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
      return [
        (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
        (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
        (m[2] * x + m[6] * y + m[10] * z + m[14]) / w
      ];
    },
    transformDir(m, d) {
      const x = d[0], y = d[1], z = d[2];
      return [
        m[0] * x + m[4] * y + m[8] * z,
        m[1] * x + m[5] * y + m[9] * z,
        m[2] * x + m[6] * y + m[10] * z
      ];
    }
  };

  function damp(cur, target, lambda, dt) {
    return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
  }

  function dampAngle(cur, target, lambda, dt) {
    let diff = (target - cur + Math.PI) % (Math.PI * 2);
    if (diff < 0) diff += Math.PI * 2;
    diff -= Math.PI;
    return cur + diff * (1 - Math.exp(-lambda * dt));
  }

  // --- GLSL Shaders ---
  const WORLD_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * aNorm);
      vUv = aUv;
      gl_Position = uVP * wp;
    }
  `;

  // Multi-venue PHOTOREALISTIC PBR Shader with IBL, Subsurface, Clearcoat
  // uVenue: 0 = قهوة بلدي مصري (Ahwa), 1 = كافيه عصري (Cafe), 2 = غرفة صاحبي (Friend's Room)
  const WORLD_FS = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    uniform vec3 uCamPos;
    uniform float uTime;
    uniform float uVenue;
    uniform float uSkrewPulse;
    uniform float uActiveAngle;
    uniform float uHasActive;
    uniform float uUrgency;
    uniform float uMode;
    // Modes:
    // 0 = Tabletop Felt (Premium Baize + Gold Inlay)
    // 1 = Table Rim Wood & Furniture Wood (PBR Clearcoat)
    // 2 = Brushed Brass / Copper / Metal (Anisotropic)
    // 3 = Floor (Ahwa: Mosaic Tile | Cafe: Dark Oak | Room: Herringbone Parquet)
    // 4 = Under-Table Carpet / Woven Mat (Fuzzy velvet)
    // 5 = Environment Walls (Mashrabiya | Rainy Window | Cozy Room)
    // 6 = Emissive Lanterns / Lamps / Tea Glass Glow
    // 7 = Ceramic Mug / Glass / Props (Subsurface + Caustics)
    // 8 = TV Screen / Match Broadcast (Emissive + Scanlines)
    // 9 = Sofa Velvet / Upholstery (Fuzzy rim lighting)

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
    
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
    }
    float noise3(vec3 p) {
      vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x),
                       mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x),
                     mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z);
    }
    
    // GGX Distribution
    float D_GGX(float NdotH, float roughness) {
      float a = roughness * roughness;
      float a2 = a * a;
      float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
      return a2 / (3.14159 * denom * denom);
    }
    // Smith-GGX Geometry
    float V_SmithGGX(float NdotV, float roughness) {
      float k = (roughness + 1.0) * (roughness + 1.0) / 8.0;
      return NdotV / (NdotV * (1.0 - k) + k);
    }
    // Schlick Fresnel
    vec3 F_Schlick(float VdotH, vec3 F0) { return F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0); }
    
    // IBL Approximation (pre-baked cubemap lookup via spherical harmonics)
    vec3 sampleIBL(vec3 N, float roughness, vec3 F0) {
      // Simple hemispherical approximation
      float lod = roughness * 4.0;
      vec3 diffuse = vec3(0.15, 0.12, 0.10) * max(dot(N, vec3(0,1,0)), 0.0);
      vec3 specular = F0 * pow(max(0.0, 1.0 - roughness), 2.0) * vec3(0.3, 0.25, 0.2);
      return diffuse + specular;
    }

    // ACES Filmic Tone Mapping for rich cinema highlights without harsh white clipping
    vec3 acesFilm(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec3 N = normalize(vNorm);
      vec3 lightPos = vec3(0.35, 6.2, 0.85);
      vec3 L = normalize(lightPos - vWorldPos);
      vec3 L2 = normalize(vec3(-4.5, 4.8, -5.8) - vWorldPos);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 H = normalize(L + V);
      float NdotL = max(dot(N, L), 0.0);
      float NdotV = max(dot(N, V), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float VdotH = max(dot(V, H), 0.0);
      float hemi = 0.5 + 0.5 * N.y;
      float r = length(vWorldPos.xz);

      if (uMode < 0.5) {
        // ===== 0: PREMIUM TABLETOP BAIZE (PBR Fabric) =====
        float grain = hash(floor(vWorldPos.xz * 96.0)) * 0.035;
        float spot = exp(-r * r * 0.048);
        float rimAO = smoothstep(5.32, 4.68, r);
        float deckAO = smoothstep(0.65, 1.35, length(vWorldPos.xz - vec2(-0.84, -0.05)));
        float discAO = smoothstep(0.62, 1.25, length(vWorldPos.xz - vec2(0.84, -0.05)));
        float pileAO = mix(0.7, 1.0, min(deckAO, discAO));

        vec3 baseCol = uVenue < 0.5
          ? vec3(0.06, 0.18, 0.42)   // Ahwa: Deep midnight navy
          : (uVenue < 1.5 ? vec3(0.05, 0.15, 0.38) : vec3(0.07, 0.19, 0.44));
        vec3 edgeCol = vec3(0.015, 0.04, 0.15);
        vec3 felt = mix(edgeCol, baseCol, spot) + grain;
        felt *= mix(0.55, 1.0, rimAO) * pileAO;

        // Gold inlay tracks (anisotropic brass)
        float dOuterR = (r - 3.92) * 34.0;
        float dInnerR = (r - 1.56) * 36.0;
        float outerRing = exp(-dOuterR * dOuterR);
        float innerRing = exp(-dInnerR * dInnerR);
        vec3 gold = vec3(0.92, 0.72, 0.18);
        felt = mix(felt, gold, (outerRing * 0.55 + innerRing * 0.42) * (0.8 + 0.2 * NdotH));

        // Crescent moon mark
        float dOuter = length(vWorldPos.xz) - 0.65;
        float dInner = length(vWorldPos.xz - vec2(0.18, -0.08)) - 0.53;
        float crescent = smoothstep(0.02, -0.02, max(dOuter, -dInner));
        felt = mix(felt, vec3(0.65, 0.08, 0.12), crescent * 0.45);

        // Active player highlight
        if (uHasActive > 0.5) {
          float ang = atan(vWorldPos.z, vWorldPos.x);
          float dAng = abs(atan(sin(ang - uActiveAngle), cos(ang - uActiveAngle)));
          float arc = smoothstep(0.46, 0.05, dAng) * smoothstep(3.8, 5.15, r) * smoothstep(5.3, 4.9, r);
          float pulse = 0.75 + 0.25 * sin(uTime * 3.5);
          felt += vec3(1.0, 0.85, 0.3) * arc * 0.65 * pulse;
        }

        if (uSkrewPulse > 0.01) {
          float sp = 0.5 + 0.5 * sin(uTime * 5.0);
          felt = mix(felt, vec3(0.7, 0.05, 0.1), uSkrewPulse * 0.45 * sp * smoothstep(1.8, 5.2, r));
        }
        if (uUrgency > 0.01) {
          float up = 0.5 + 0.5 * sin(uTime * 8.5);
          felt += vec3(0.95, 0.32, 0.08) * uUrgency * up * 0.24 * smoothstep(3.1, 5.22, r);
        }

        // PBR Lighting for fabric (sheen + diffuse)
        float roughness = 0.92;
        vec3 F0 = vec3(0.02);
        vec3 F = F_Schlick(VdotH, F0);
        float D = D_GGX(NdotH, roughness);
        float V = V_SmithGGX(NdotV, roughness);
        vec3 spec = F * D * V * vec3(1.0, 0.85, 0.6) * 0.15;
        vec3 sheen = vec3(0.15, 0.12, 0.08) * pow(1.0 - NdotV, 3.0) * (1.0 - roughness);
        vec3 ibl = sampleIBL(N, roughness, F0);
        vec3 col = felt * (vec3(0.35, 0.38, 0.42) * hemi + vec3(0.84, 0.74, 0.62) * NdotL + vec3(0.16, 0.20, 0.25) * max(dot(N, L2), 0.0)) + spec + sheen + ibl * 0.32;
        gl_FragColor = vec4(acesFilm(col * 1.15), 1.0);
        
      } else if (uMode < 1.5) {
        // ===== 1: PBR WOOD WITH CLEARCOAT (Mahogany / Walnut / Oak) =====
        float theta = atan(vWorldPos.z, vWorldPos.x);
        float wNoise = noise(vec2(theta * 14.0, r * 6.0 + vWorldPos.y * 4.0));
        float streak = sin(r * 28.0 + wNoise * 7.5) * 0.5 + 0.5;
        vec3 darkW = uVenue < 0.5 ? vec3(0.15, 0.02, 0.04) : (uVenue < 1.5 ? vec3(0.09, 0.04, 0.02) : vec3(0.14, 0.07, 0.035));
        vec3 lightW = uVenue < 0.5 ? vec3(0.35, 0.055, 0.11) : (uVenue < 1.5 ? vec3(0.22, 0.10, 0.055) : vec3(0.30, 0.16, 0.08));
        vec3 woodBase = mix(darkW, lightW, streak);
        if (uSkrewPulse > 0.01) woodBase = mix(woodBase, vec3(0.58, 0.07, 0.12), uSkrewPulse * 0.45);

        // PBR Wood with clearcoat layer
        float woodRough = mix(0.35, 0.15, streak);
        float clearcoatRough = 0.03;
        vec3 F0_wood = vec3(0.035);
        vec3 F0_clear = vec3(0.04);
        
        // Base wood layer
        vec3 F_wood = F_Schlick(VdotH, F0_wood);
        float D_wood = D_GGX(NdotH, woodRough);
        float V_wood = V_SmithGGX(NdotV, woodRough);
        vec3 spec_wood = F_wood * D_wood * V_wood * vec3(1.0, 0.85, 0.65);
        
        // Clearcoat layer (thin glossy film)
        float D_clear = D_GGX(NdotH, clearcoatRough);
        float V_clear = V_SmithGGX(NdotV, clearcoatRough);
        vec3 spec_clear = F0_clear * D_clear * V_clear * vec3(1.0, 0.95, 0.85) * 0.25;
        
        vec3 ibl = sampleIBL(N, woodRough, F0_wood);
        vec3 col = woodBase * (vec3(0.3, 0.25, 0.22) * hemi + vec3(0.9, 0.75, 0.6) * NdotL + vec3(0.12, 0.1, 0.08) * max(dot(N, L2), 0.0));
        col += spec_wood + spec_clear + ibl * 0.4;
        gl_FragColor = vec4(col, 1.0);
        
      } else if (uMode < 2.5) {
        // ===== 2: ANISOTROPIC BRUSHED BRASS / COPPER =====
        float theta = atan(vWorldPos.z, vWorldPos.x);
        float brushDir = sin(theta * 8.0) * 0.5 + 0.5; // Circular brushing pattern
        float roughU = 0.15 + 0.1 * brushDir;
        float roughV = 0.55 + 0.15 * brushDir;
        vec3 metalBase = uVenue < 0.5 ? vec3(0.85, 0.62, 0.18) : (uVenue < 1.5 ? vec3(0.92, 0.82, 0.45) : vec3(0.88, 0.55, 0.15));
        vec3 F0 = mix(vec3(0.35, 0.22, 0.12), vec3(0.95, 0.85, 0.65), metalBase);
        vec3 F = F_Schlick(VdotH, F0);
        // Simplified anisotropic GGX
        float D_aniso = 1.0 / (3.14159 * roughU * roughV * pow(NdotH * NdotH * (1.0/roughU/roughU + 1.0/roughV/roughV) + 1.0 - NdotH*NdotH, 2.0));
        float V_smith = V_SmithGGX(NdotV, sqrt(roughU * roughV));
        vec3 spec = F * D_aniso * V_smith * vec3(1.0, 0.92, 0.75);
        vec3 ibl = sampleIBL(N, sqrt(roughU * roughV), F0);
        vec3 col = metalBase * (vec3(0.2, 0.15, 0.1) * hemi + vec3(0.8, 0.7, 0.55) * NdotL) + spec + ibl * 0.6;
        gl_FragColor = vec4(col, 1.0);
        
      } else if (uMode < 3.5) {
        // ===== 3: PHOTOREALISTIC FLOORS =====
        float lightPool = exp(-r * r * 0.008);
        if (uVenue < 0.5) {
          // AHWA: Authentic Egyptian Mosaic Tile (بلاط بلدي) with grout, wear, subsurface
          vec2 tile = floor(vWorldPos.xz * 0.82);
          float checker = mod(tile.x + tile.y, 2.0);
          vec2 tileUV = fract(vWorldPos.xz * 0.82);
          float grout = smoothstep(0.02, 0.045, min(tileUV.x, tileUV.y)) * smoothstep(0.02, 0.045, min(1.0-tileUV.x, 1.0-tileUV.y));
          
          // Tile color variation per tile
          float tileHash = hash(tile);
          vec3 darkTile = mix(vec3(0.08, 0.06, 0.05), vec3(0.12, 0.09, 0.07), tileHash * 0.5);
          vec3 lightTile = mix(vec3(0.22, 0.18, 0.14), vec3(0.28, 0.24, 0.19), tileHash * 0.5);
          vec3 tileCol = mix(darkTile, lightTile, checker);
          
          // Grout lines
          vec3 groutCol = vec3(0.06, 0.05, 0.04);
          tileCol = mix(tileCol, groutCol, grout * 0.85);
          
          // Wear patterns (foot traffic)
          float wear = noise3(vec3(vWorldPos.x * 0.3, vWorldPos.z * 0.3, 0.0)) * smoothstep(5.5, 3.0, r);
          tileCol = mix(tileCol, vec3(0.15, 0.13, 0.11), wear * 0.3);
          
          // PBR tile (ceramic - low rough, slight clearcoat)
          float rough = 0.18;
          vec3 F0 = vec3(0.03);
          vec3 F = F_Schlick(VdotH, F0);
          float D = D_GGX(NdotH, rough);
          float V = V_SmithGGX(NdotV, rough);
          vec3 spec = F * D * V * vec3(1.0, 0.9, 0.8) * 0.12;
          vec3 ibl = sampleIBL(N, rough, F0);
          vec3 col = tileCol * (vec3(0.25, 0.22, 0.2) * hemi + vec3(0.85, 0.78, 0.7) * NdotL * lightPool) + spec + ibl * 0.25;
          gl_FragColor = vec4(col, 1.0);
        } else {
          // CAFE/ROOM: Herringbone Parquet / Wide Plank Oak
          vec2 p = vWorldPos.xz * 0.85;
          // Herringbone pattern
          float herring = uVenue < 1.5 ? 0.0 : 1.0;
          float plankIdx, plankUV;
          if (herring > 0.5) {
            // Herringbone for room
            float angle = atan(p.y, p.x);
            float band = floor((p.x + p.y) * 0.6);
            plankIdx = band;
            plankUV = fract((p.x - p.y) * 0.6);
          } else {
            // Straight planks for cafe
            plankIdx = floor(p.y * 0.9);
            plankUV = fract(p.x * 0.9);
          }
          float plankHash = hash(vec2(plankIdx, 0));
          float seam = smoothstep(0.015, 0.035, min(plankUV, 1.0 - plankUV));
          
          vec3 darkP = mix(vec3(0.06, 0.03, 0.02), vec3(0.10, 0.05, 0.03), plankHash * 0.6);
          vec3 lightP = mix(vec3(0.15, 0.08, 0.05), vec3(0.22, 0.13, 0.08), plankHash * 0.6);
          float grain = noise(vec2(p.x * 12.0, p.y * 1.8 + plankIdx * 10.0));
          vec3 plankCol = mix(darkP, lightP, grain * 0.5 + 0.3);
          plankCol = mix(plankCol, vec3(0.03, 0.02, 0.015), seam * 0.7);
          
          // PBR wood floor
          float rough = 0.28;
          vec3 F0 = vec3(0.035);
          vec3 F = F_Schlick(VdotH, F0);
          float D = D_GGX(NdotH, rough);
          float V = V_SmithGGX(NdotV, rough);
          vec3 spec = F * D * V * vec3(1.0, 0.88, 0.72) * 0.15;
          vec3 ibl = sampleIBL(N, rough, F0);
          vec3 col = plankCol * (vec3(0.22, 0.18, 0.15) * hemi + vec3(0.82, 0.72, 0.6) * NdotL * lightPool) + spec + ibl * 0.3;
          gl_FragColor = vec4(col, 1.0);
        }
      } else if (uMode < 4.5) {
        // ===== 4: LUXURY WOVEN CARPET (Persian Rug Style) =====
        float weave = hash(floor(vWorldPos.xz * 52.0)) * 0.03;
        float theta = atan(vWorldPos.z, vWorldPos.x);
        float db1 = (r - 7.35) * 14.0;
        float db2 = (r - 6.85) * 20.0;
        float dcm = r * 1.8;
        float border1 = exp(-db1 * db1);
        float border2 = exp(-db2 * db2);
        float centerMedallion = exp(-dcm * dcm);
        float motif = 0.5 + 0.5 * cos(theta * 16.0) * cos(r * 5.0);
        
        vec3 fieldCol = mix(vec3(0.22, 0.025, 0.06), vec3(0.38, 0.045, 0.10), motif * 0.5) + weave;
        vec3 medallionCol = mix(vec3(0.12, 0.18, 0.35), vec3(0.06, 0.12, 0.28), noise3(vec3(vWorldPos.x*2.0, vWorldPos.z*2.0, 0.0)) * 0.5);
        vec3 borderCol = vec3(0.88, 0.70, 0.25);
        
        vec3 rug = fieldCol;
        rug = mix(rug, medallionCol, centerMedallion * 0.7);
        rug = mix(rug, borderCol, (border1 + border2) * 0.85);
        
        // Fuzzy velvet lighting (rim lighting on fibers)
        float fiberRim = pow(1.0 - NdotV, 2.5) * 0.6;
        vec3 fuzz = vec3(0.35, 0.15, 0.2) * fiberRim;
        float rough = 0.85;
        vec3 F0 = vec3(0.02);
        vec3 F = F_Schlick(VdotH, F0);
        float D = D_GGX(NdotH, rough);
        float V = V_SmithGGX(NdotV, rough);
        vec3 spec = F * D * V * vec3(0.6, 0.4, 0.35) * 0.08;
        vec3 ibl = sampleIBL(N, rough, F0);
        float lightPool = exp(-r * r * 0.01);
        vec3 col = rug * (vec3(0.2, 0.15, 0.12) * hemi + vec3(0.65, 0.5, 0.4) * NdotL * lightPool) + spec + fuzz + ibl * 0.2;
        gl_FragColor = vec4(col, 1.0);
      } else if (uMode < 5.5) {
        // ===== 5: ENVIRONMENT WALLS - PHOTOREALISTIC =====
        float y = vWorldPos.y;
        float u = vUv.x;
        float isWainscot = 1.0 - smoothstep(0.42, 0.52, y);
        float dcr = (y - 0.50) * 14.0;
        float chairRail = exp(-dcr * dcr);
        
        if (uVenue < 0.5) {
          // AHWA: Aged Brick + Mashrabiya + Lantern Glow + Smoke Patina
          float brickPattern = hash(floor(vec2(u * 30.0, y * 12.0)));
          float brickVar = brickPattern * 0.15;
          float mortar = smoothstep(0.02, 0.04, min(fract(u * 30.0), fract(y * 12.0)));
          
          vec3 brickBase = vec3(0.25, 0.06, 0.03) + brickVar;
          vec3 mortarCol = vec3(0.12, 0.08, 0.06);
          vec3 wallBase = mix(brickBase, mortarCol, mortar * 0.7);
          
          // Mashrabiya lattice (upper wall)
          float lattice = sin(u * 62.0) * sin(y * 16.0);
          float mashrabiya = smoothstep(0.35, 0.6, lattice) * (1.0 - isWainscot) * step(abs(u - 0.5), 0.34) * step(y, 5.2);
          wallBase = mix(wallBase, vec3(0.08, 0.02, 0.01), mashrabiya * 0.85);
          
          // Smoke patina (yellowing near ceiling)
          float smokePatina = smoothstep(3.5, 5.5, y) * 0.4;
          wallBase = mix(wallBase, vec3(0.18, 0.12, 0.06), smokePatina);
          
          // Lantern glow pools
          float glow1 = exp(-length(vec2((u - 0.25) * 7.0, y - 2.4)) * 0.5);
          float glow2 = exp(-length(vec2((u - 0.75) * 7.0, y - 2.8)) * 0.5);
          float glow3 = exp(-length(vec2((u - 0.50) * 7.0, y - 3.2)) * 0.55);
          
          vec3 col = wallBase * (0.45 + 0.4 * NdotL);
          col = mix(col, vec3(0.85, 0.62, 0.18), chairRail * 0.7);
          col += vec3(1.0, 0.65, 0.2) * (glow1 + glow2 + glow3) * 0.65 * (0.9 + 0.1 * sin(uTime * 2.0 + y * 3.0));
          gl_FragColor = vec4(col, 1.0);
          
        } else if (uVenue < 1.5) {
          // CAFE: Midnight Navy + Rainy Window + City Bokeh + Neon Signs
          float winMask = step(abs(u - 0.5), 0.32) * step(0.8, y) * step(y, 5.2);
          float dfr = (abs(u - 0.5) - 0.32) * 35.0;
          float frame = exp(-dfr * dfr) * step(0.75, y) * step(y, 5.25);
          
          // Animated rain with velocity variation
          float rainCol = floor(u * 80.0);
          float rainSpeed = 0.85 + hash(vec2(rainCol, 1.0)) * 0.5;
          float rainDrop = fract(y * 0.35 + uTime * rainSpeed + hash(vec2(rainCol, 2.0)));
          float rainStreak = smoothstep(0.12, 0.0, rainDrop) * step(0.4, hash(vec2(rainCol, 3.0)));
          
          // City bokeh (out of focus lights)
          vec3 nightSky = mix(vec3(0.015, 0.03, 0.12), vec3(0.05, 0.09, 0.22), smoothstep(0.8, 5.2, y));
          float bokeh1 = exp(-length(vec2(u - 0.35, (y - 2.0) * 0.25)) * 20.0);
          float bokeh2 = exp(-length(vec2(u - 0.65, (y - 2.5) * 0.25)) * 18.0);
          float bokeh3 = exp(-length(vec2(u - 0.15, (y - 3.0) * 0.25)) * 16.0);
          
          // Neon sign reflections
          float neonRed = exp(-length(vec2(u - 0.42, (y - 1.8) * 0.25)) * 25.0) * (0.5 + 0.5 * sin(uTime * 3.0));
          float neonBlue = exp(-length(vec2(u - 0.58, (y - 2.2) * 0.25)) * 25.0) * (0.5 + 0.5 * sin(uTime * 2.5 + 1.0));
          
          vec3 glassCol = nightSky 
            + vec3(1.0, 0.65, 0.25) * (bokeh1 + bokeh2 + bokeh3) * 0.5
            + vec3(0.5, 0.75, 1.0) * rainStreak * 0.4
            + vec3(1.0, 0.2, 0.3) * neonRed
            + vec3(0.3, 0.5, 1.0) * neonBlue;
          
          vec3 cafeWall = mix(vec3(0.03, 0.07, 0.22), vec3(0.15, 0.025, 0.055), isWainscot);
          vec3 base = mix(cafeWall * (0.45 + 0.4 * NdotL), glassCol, winMask);
          base = mix(base, vec3(0.8, 0.62, 0.2), clamp(chairRail * 0.65 + frame * 0.8, 0.0, 1.0));
          gl_FragColor = vec4(base, 1.0);
          
        } else {
          // ROOM: Cozy Navy-Burgundy + Archway + Warm Lamp + Posters
          float archDist = abs(u - 0.5);
          float archCurve = 4.4 - archDist * archDist * 8.0;
          float dal = (y - archCurve) * 8.5;
          float archLine = exp(-dal * dal) * step(archDist, 0.36);
          
          // Wallpaper pattern (subtle damask)
          float damask = noise3(vec3(u * 8.0, y * 6.0, 0.0)) * 0.03;
          vec3 wallBase = mix(vec3(0.04, 0.09, 0.28), vec3(0.18, 0.028, 0.065), isWainscot) + damask;
          
          // Lamp glow pool
          float lampGlow = exp(-length(vec2((u - 0.5) * 8.0, y - 2.2)) * 0.45);
          
          vec3 col = wallBase * (0.5 + 0.42 * NdotL);
          col = mix(col, vec3(0.88, 0.68, 0.24), clamp(chairRail * 0.68 + archLine * 0.6, 0.0, 1.0));
          col += vec3(1.0, 0.78, 0.38) * lampGlow * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }
      } else if (uMode < 6.5) {
        // ===== 6: EMISSIVE LANTERNS / LAMPS / TEA GLASS GLOW =====
        float flicker = uVenue < 0.5 ? (0.88 + 0.12 * sin(uTime * 6.0 + vWorldPos.x * 4.0)) : 0.97;
        vec3 glowCol = uVenue < 0.5 
          ? vec3(1.0, 0.75, 0.25) * (0.9 + 0.1 * sin(uTime * 3.0))  // Warm lantern
          : vec3(1.0, 0.88, 0.6) * (0.95 + 0.05 * sin(uTime * 2.0));  // Modern lamp
        // Add volumetric glow falloff
        float glowFalloff = exp(-length(vWorldPos.xz) * 0.8);
        gl_FragColor = vec4(glowCol * flicker * glowFalloff, 1.0);
        
      } else if (uMode < 7.5) {
        // ===== 7: CERAMIC MUGS / GLASS / ESPRESSO (PBR Subsurface + Caustics) =====
        float isGlass = uVenue < 1.5 ? 0.0 : 1.0; // Cafe=glass, Ahwa/Room=ceramic
        vec3 baseCol = isGlass > 0.5 ? vec3(0.92, 0.94, 0.98) : vec3(0.88, 0.85, 0.8);
        float rough = isGlass > 0.5 ? 0.02 : 0.12;
        float ior = isGlass > 0.5 ? 1.52 : 1.55;
        vec3 F0 = vec3(pow((ior - 1.0) / (ior + 1.0), 2.0));
        
        // Fresnel for glass/ceramic
        float fresnel = pow(1.0 - NdotV, 5.0);
        vec3 F = mix(F0, vec3(1.0), fresnel);
        
        // Subsurface scattering for ceramic (tea/coffee inside)
        float ss = isGlass < 0.5 ? pow(1.0 - NdotL, 3.0) * 0.15 : 0.0;
        vec3 ssCol = isGlass < 0.5 ? vec3(0.15, 0.08, 0.04) : vec3(0.0);
        
        // Caustics on table (simplified)
        float caustic = isGlass > 0.5 ? noise3(vec3(vWorldPos.x * 5.0, vWorldPos.z * 5.0, uTime * 0.5)) * 0.08 : 0.0;
        
        float D = D_GGX(NdotH, rough);
        float V = V_SmithGGX(NdotV, rough);
        vec3 spec = F * D * V * vec3(1.0);
        
        vec3 ibl = sampleIBL(N, rough, F0);
        vec3 col = (baseCol + ssCol) * (vec3(0.2, 0.18, 0.16) * hemi + vec3(0.9, 0.88, 0.85) * NdotL) + spec + vec3(caustic) + ibl * 0.4;
        float alpha = isGlass > 0.5 ? 0.25 : 1.0;
        gl_FragColor = vec4(col, alpha);
        
      } else if (uMode < 8.5) {
        // ===== 8: TV SCREEN / MATCH BROADCAST (Emissive + Scanlines + Chromatic Aberration) =====
        float border = step(0.06, vUv.x) * step(vUv.x, 0.94) * step(0.08, vUv.y) * step(vUv.y, 0.92);
        float scan = 0.85 + 0.15 * sin(vUv.y * 50.0 + uTime * 4.0);
        float wave = 0.5 + 0.5 * sin(vUv.x * 12.0 - uTime * 2.5) * cos(vUv.y * 7.0 + uTime * 1.6);
        
        vec3 ahwaScreen = mix(vec3(0.06, 0.3, 0.12), vec3(0.95, 0.7, 0.22), wave * 0.5);
        vec3 cafeScreen = mix(vec3(0.04, 0.15, 0.42), vec3(0.85, 0.5, 0.2), wave * 0.6);
        vec3 roomScreen = mix(vec3(0.12, 0.08, 0.38), vec3(0.15, 0.68, 0.55), wave * 0.65);
        vec3 screen = uVenue < 0.5 ? ahwaScreen : (uVenue < 1.5 ? cafeScreen : roomScreen);
        
        // Chromatic aberration
        vec3 screenCol = screen * scan * 1.3;
        screenCol.r += 0.02 * sin(uTime * 10.0 + vUv.y * 20.0);
        
        vec3 bezel = vec3(0.02, 0.02, 0.03);
        gl_FragColor = vec4(mix(bezel, screenCol, border), 1.0);
        
      } else {
        // ===== 9: VELVET / UPHOLSTERY / SPEAKER CLOTH (Fuzzy PBR) =====
        float weave = 0.9 + 0.1 * noise(vWorldPos.xz * 28.0 + vWorldPos.y * 14.0);
        vec3 fab = uVenue < 0.5
          ? vec3(0.38, 0.06, 0.10)    // Ahwa: Deep burgundy velvet
          : (uVenue < 1.5 ? vec3(0.08, 0.15, 0.34) : vec3(0.28, 0.06, 0.13)); // Cafe: Navy | Room: Olive-burgundy
        
        // Rim lighting on fibers (fresnel-like)
        float fiberRim = pow(1.0 - NdotV, 1.8) * 0.8;
        vec3 rimCol = uVenue < 0.5 ? vec3(0.6, 0.2, 0.25) : (uVenue < 1.5 ? vec3(0.2, 0.4, 0.7) : vec3(0.45, 0.2, 0.25));
        
        float rough = 0.92;
        vec3 F0 = vec3(0.015);
        vec3 F = F_Schlick(VdotH, F0);
        float D = D_GGX(NdotH, rough);
        float V = V_SmithGGX(NdotV, rough);
        vec3 spec = F * D * V * vec3(0.5, 0.4, 0.35) * 0.05;
        vec3 ibl = sampleIBL(N, rough, F0);
        
        vec3 col = fab * weave * (vec3(0.18, 0.14, 0.12) * hemi + vec3(0.55, 0.45, 0.38) * NdotL) + rimCol * fiberRim + spec + ibl * 0.15;
        gl_FragColor = vec4(col, 1.0);
      }
    }
  `;

  const CARD_VS = `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUv;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform vec4 uFlex;     // x: bendX (arch along Z), y: bendZ (curl along X), z: twist, w: cornerPeel
    uniform vec2 uFlutter;  // x: flutter amplitude, y: flutter phase
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    void main() {
      vec3 p = aPos;
      vec3 n = aNorm;
      float flexMag = abs(uFlex.x) + abs(uFlex.y) + abs(uFlex.z) + abs(uFlex.w) + uFlutter.x;
      if (flexMag > 0.0001) {
        // Normalize card local coords roughly to [-1, 1] for natural paper curvature
        float nx = p.x / 0.49;
        float nz = p.z / 0.71;
        float dy = uFlex.x * (nz * nz - 0.25)
                 + uFlex.y * (nx * nx - 0.25)
                 + uFlex.z * (nx * nz);
        float dDyDx = (2.0 * uFlex.y * nx + uFlex.z * nz) / 0.49;
        float dDyDz = (2.0 * uFlex.x * nz + uFlex.z * nx) / 0.71;

        // Subtle finger corner peel lifting lower edge naturally
        if (abs(uFlex.w) > 0.0001) {
          float cornerDist = max(0.0, nx * 0.65 + nz * 0.85 - 0.15);
          dy += uFlex.w * cornerDist * cornerDist * 0.55;
          dDyDx += uFlex.w * cornerDist * 0.72 / 0.49;
          dDyDz += uFlex.w * cornerDist * 0.94 / 0.71;
        }

        // Aerodynamic paper wave ripple during flight/snap
        if (uFlutter.x > 0.0001) {
          float wArg = nz * 3.8 - uFlutter.y;
          float wave = sin(wArg);
          float dWave = cos(wArg) * 3.8 / 0.71;
          float edgeAmp = 0.35 + 0.65 * abs(nz);
          dy += uFlutter.x * wave * edgeAmp;
          dDyDz += uFlutter.x * dWave * edgeAmp;
        }

        p.y += dy;
        // Tilt normal along deformed paper slope so linen sheen rolls realistically across curved card!
        if (abs(n.y) > 0.5) {
          float s = n.y > 0.0 ? 1.0 : -1.0;
          n = normalize(vec3(-dDyDx * s, n.y, -dDyDz * s));
        }
      }
      vec4 wp = uModel * vec4(p, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * n);
      vUv = aUv;
      gl_Position = uVP * wp;
    }
  `;

  const CARD_FS = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vNorm;
    varying vec2 vUv;
    uniform sampler2D uTex;
    uniform vec3 uCamPos;
    uniform float uTime;
    uniform float uHighlight;
    uniform float uUseTex;
    uniform float uFoil;
    uniform vec4 uSolidColor;

    float paperHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec3 acesCard(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }
    
    // PBR Functions
    float D_GGX(float NdotH, float roughness) {
      float a = roughness * roughness;
      float a2 = a * a;
      float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
      return a2 / (3.14159 * denom * denom);
    }
    float V_SmithGGX(float NdotV, float roughness) {
      float k = (roughness + 1.0) * (roughness + 1.0) / 8.0;
      return NdotV / (NdotV * (1.0 - k) + k);
    }
    vec3 F_Schlick(float VdotH, vec3 F0) { return F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0); }
    vec3 sampleIBL(vec3 N, float roughness, vec3 F0) {
      float lod = roughness * 4.0;
      vec3 diffuse = vec3(0.12, 0.1, 0.08) * max(dot(N, vec3(0,1,0)), 0.0);
      vec3 specular = F0 * pow(max(0.0, 1.0 - roughness), 2.0) * vec3(0.25, 0.22, 0.18);
      return diffuse + specular;
    }

    void main() {
      vec3 N = normalize(vNorm);
      vec3 L = normalize(vec3(0.35, 6.8, 1.15) - vWorldPos);
      vec3 L2 = normalize(vec3(-4.0, 4.5, -5.2) - vWorldPos);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 H = normalize(L + V);
      float NdotL = max(dot(N, L), 0.0);
      float NdotV = max(dot(N, V), 0.0);
      float NdotH = max(dot(N, H), 0.0);
      float VdotH = max(dot(V, H), 0.0);
      float rimFill = max(dot(N, L2), 0.0);

      vec4 tex = uUseTex > 0.5 ? texture2D(uTex, vUv) : uSolidColor;
      if (uUseTex > 0.5 && tex.a < 0.15) discard;

      // Ambient dust mote soft circle mode (uHighlight < -2.5)
      if (uHighlight < -2.5) {
        vec2 dp = (vUv - 0.5) * 2.0;
        float dr = length(dp);
        float glow = smoothstep(1.0, 0.0, dr);
        glow = glow * glow;
        gl_FragColor = vec4(uSolidColor.rgb, uSolidColor.a * glow);
        return;
      }

      // Glass/transparent overlay (for peek glass effect)
      if (uHighlight < -1.5) {
        float glassFresnel = pow(1.0 - max(abs(dot(N, V)), 0.0), 2.1);
        float dGlassS1 = (vUv.x - 0.28) * 9.0;
        float dGlassS2 = (vUv.x - 0.72) * 14.0;
        float streak = exp(-dGlassS1 * dGlassS1) * 0.28 + exp(-dGlassS2 * dGlassS2) * 0.14;
        vec3 glassCol = mix(uSolidColor.rgb, vec3(0.95, 0.98, 1.0), glassFresnel * 0.75 + streak);
        float glassAlpha = clamp(uSolidColor.a * 0.4 + glassFresnel * 0.55 + streak * 0.3, 0.12, 0.9);
        gl_FragColor = vec4(glassCol, glassAlpha);
        return;
      }

      if (uHighlight < -0.5) {
        // Smoke/steam puff
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float ang = atan(p.y, p.x);
        float wisp = 0.82 + 0.18 * sin(ang * 3.0 + uTime * 2.1) * cos(r * 5.0 - uTime * 1.4);
        float d = r / wisp;
        float puff = smoothstep(1.0, 0.05, d);
        puff = pow(puff, 1.85);
        vec3 smokeCol = mix(vec3(0.76, 0.80, 0.86), vec3(0.96, 0.97, 0.99), puff);
        gl_FragColor = vec4(smokeCol, uSolidColor.a * puff);
        return;
      }

      // Tactile linen-finish cardstock micro-weave (breaks up flat plastic look)
      float weaveA = sin(vUv.x * 165.0) * sin(vUv.y * 235.0);
      float grain = (paperHash(floor(vUv * vec2(140.0, 200.0))) - 0.5) * 0.025;
      float rough = clamp(0.66 + weaveA * 0.09, 0.52, 0.86);
      vec3 F0 = vec3(0.032);
      vec3 F = F_Schlick(VdotH, F0);
      float D = D_GGX(NdotH, rough);
      float Vis = V_SmithGGX(NdotV, rough);
      vec3 spec = F * D * Vis * vec3(1.0, 0.92, 0.78) * 0.28;

      // Sweeping silky varnish sheen reacting dynamically to viewing angle & card flex!
      float viewShift = dot(N, V) * 0.65 + vUv.x * 0.85 + vUv.y * 0.75;
      float dSheen = (fract(viewShift * 0.35 + uTime * 0.03) - 0.5) * 7.5;
      float sheen = exp(-dSheen * dSheen) * (0.045 + weaveA * 0.015);
      // Special / Ramadan metallic gold foil shimmer (NaN-safe squaring, no pow(negative, 2.0))
      float dFoil = (vUv.x * 0.8 + vUv.y * 0.55 - 0.65 - sin(uTime * 1.15 + vWorldPos.x) * 0.38) * 9.0;
      float foilBand = exp(-dFoil * dFoil);
      vec3 foilCol = vec3(1.0, 0.84, 0.38) * foilBand * uFoil * 0.34;

      // Soft warm overhead key + cool rim bounce
      vec3 ibl = sampleIBL(N, rough, F0);
      vec3 lightCol = vec3(0.76, 0.76, 0.80) + vec3(0.42, 0.36, 0.28) * NdotL + vec3(0.10, 0.13, 0.18) * rimFill;
      vec3 lit = (tex.rgb + grain) * lightCol + vec3(1.0, 0.94, 0.82) * (spec * 0.35 + sheen) + foilCol + ibl * 0.22;

      // Highlight system (selection, basra, action pick)
      float fresnel = pow(1.0 - NdotV, 2.2);
      float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
      float rimMask = smoothstep(0.036, 0.004, edgeDist);
      if (uHighlight > 0.5 && uHighlight < 1.5) {           // Selectable (warm ivory-gold edge glow)
        float gp = 0.78 + 0.22 * sin(uTime * 4.5);
        lit = mix(lit, vec3(1.0, 0.93, 0.68), rimMask * 0.42 * gp + fresnel * 0.08);
      } else if (uHighlight >= 1.5 && uHighlight < 2.5) {   // Selected (crisp emerald glow)
        lit = mix(lit, vec3(0.42, 1.0, 0.68), rimMask * 0.48 + fresnel * 0.11);
      } else if (uHighlight >= 2.5) {                        // Basra/Danger (crimson pulse)
        float pulse = 0.6 + 0.4 * sin(uTime * 9.5);
        lit = mix(lit, vec3(1.0, 0.28, 0.24), rimMask * 0.58 * pulse + fresnel * 0.14);
      }

      gl_FragColor = vec4(acesCard(lit * 1.06), tex.a * uSolidColor.a);
    }
  `;

  const SHADOW_VS = `
    attribute vec2 aPos;
    uniform mat4 uVP;
    uniform mat4 uModel;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = uVP * uModel * vec4(aPos.x, 0.0, aPos.y, 1.0);
    }
  `;

  const SHADOW_FS = `
    precision mediump float;
    varying vec2 vUv;
    uniform vec4 uColor;
    uniform float uMode;
    void main() {
      if (uMode < 0.5) {
        vec2 d = abs(vUv - 0.5) * 2.0;
        float dist = length(max(d - vec2(0.55, 0.55), 0.0)) / 0.45;
        float penumbra = smoothstep(1.0, 0.0, dist);
        float core = smoothstep(0.75, 0.1, length(d));
        gl_FragColor = vec4(uColor.rgb, uColor.a * (penumbra * penumbra * 0.72 + core * 0.28));
      } else {
        float r = length(vUv - 0.5) * 2.0;
        float dRing = (r - 0.82) * 14.0;
        float ring = exp(-dRing * dRing);
        gl_FragColor = vec4(uColor.rgb, uColor.a * ring);
      }
    }
  `;

  function compileShader(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const prog = gl.createProgram();
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog));
    }
    return prog;
  }

  function createMeshBuffers(gl, positions, normals, uvs, indices) {
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

    const normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    return { posBuf, normBuf, uvBuf, idxBuf, count: indices.length };
  }

  function buildDiscMesh(gl, innerR, outerR, yLow, yHigh, segments) {
    const positions = [], normals = [], uvs = [], indices = [];
    const addQuad = (p0, p1, p2, p3, n0, n1, n2, n3) => {
      const base = positions.length / 3;
      positions.push(...p0, ...p1, ...p2, ...p3);
      normals.push(...n0, ...n1, ...n2, ...n3);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
    };

    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      if (innerR === 0) {
        const base = positions.length / 3;
        positions.push(0, yHigh, 0, c0 * outerR, yHigh, s0 * outerR, c1 * outerR, yHigh, s1 * outerR);
        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
        uvs.push(0.5, 0.5, 0.5 + c0 * 0.5, 0.5 + s0 * 0.5, 0.5 + c1 * 0.5, 0.5 + s1 * 0.5);
        indices.push(base, base + 2, base + 1);
      } else {
        const midR = innerR + (outerR - innerR) * 0.25;
        const midR2 = innerR + (outerR - innerR) * 0.78;
        addQuad(
          [c0 * innerR, yLow, s0 * innerR], [c0 * midR, yHigh, s0 * midR],
          [c1 * midR, yHigh, s1 * midR], [c1 * innerR, yLow, s1 * innerR],
          [-c0 * 0.4, 0.9, -s0 * 0.4], [-c0 * 0.2, 0.98, -s0 * 0.2],
          [-c1 * 0.2, 0.98, -s1 * 0.2], [-c1 * 0.4, 0.9, -s1 * 0.4]
        );
        addQuad(
          [c0 * midR, yHigh, s0 * midR], [c0 * midR2, yHigh, s0 * midR2],
          [c1 * midR2, yHigh, s1 * midR2], [c1 * midR, yHigh, s1 * midR],
          [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]
        );
        addQuad(
          [c0 * midR2, yHigh, s0 * midR2], [c0 * outerR, yLow - 0.22, s0 * outerR],
          [c1 * outerR, yLow - 0.22, s1 * outerR], [c1 * midR2, yHigh, s1 * midR2],
          [c0 * 0.5, 0.85, s0 * 0.5], [c0 * 0.85, 0.5, s0 * 0.85],
          [c1 * 0.85, 0.5, s1 * 0.85], [c1 * 0.5, 0.85, s1 * 0.5]
        );
      }
    }
    return createMeshBuffers(gl, positions, normals, uvs, indices);
  }

  function buildBoxMesh(gl, w, h, d) {
    const hw = w / 2, hh = h / 2, hd = d / 2;
    const p = [
      -hw, hh, -hd,  hw, hh, -hd,  hw, hh, hd,  -hw, hh, hd,
      -hw, -hh, hd,  hw, -hh, hd,  hw, -hh, -hd,  -hw, -hh, -hd,
      -hw, -hh, hd,  -hw, hh, hd,  hw, hh, hd,  hw, -hh, hd,
      hw, -hh, -hd,  hw, hh, -hd,  -hw, hh, -hd,  -hw, -hh, -hd,
      hw, -hh, hd,  hw, hh, hd,  hw, hh, -hd,  hw, -hh, -hd,
      -hw, -hh, -hd,  -hw, hh, -hd,  -hw, hh, hd,  -hw, -hh, hd
    ];
    const n = [
      0,1,0, 0,1,0, 0,1,0, 0,1,0,
      0,-1,0, 0,-1,0, 0,-1,0, 0,-1,0,
      0,0,1, 0,0,1, 0,0,1, 0,0,1,
      0,0,-1, 0,0,-1, 0,0,-1, 0,0,-1,
      1,0,0, 1,0,0, 1,0,0, 1,0,0,
      -1,0,0, -1,0,0, -1,0,0, -1,0,0
    ];
    const uv = [], idx = [];
    for (let f = 0; f < 6; f++) {
      uv.push(0,0, 1,0, 1,1, 0,1);
      const b = f * 4;
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    return createMeshBuffers(gl, p, n, uv, idx);
  }

  function buildCylinderMesh(gl, rTop, rBottom, height, segs) {
    const p = [], n = [], uv = [], idx = [];
    const hh = height / 2;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const b = p.length / 3;
      p.push(
        c0 * rBottom, -hh, s0 * rBottom,
        c0 * rTop, hh, s0 * rTop,
        c1 * rTop, hh, s1 * rTop,
        c1 * rBottom, -hh, s1 * rBottom
      );
      n.push(c0, 0.1, s0, c0, 0.1, s0, c1, 0.1, s1, c1, 0.1, s1);
      uv.push(i / segs, 0, i / segs, 1, (i + 1) / segs, 1, (i + 1) / segs, 0);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    // Solid top cap (+Y) & bottom cap (-Y) so tables, saucers, trays, and cigarettes never look hollow
    const topCenter = p.length / 3;
    p.push(0, hh, 0); n.push(0, 1, 0); uv.push(0.5, 0.5);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      p.push(Math.cos(a) * rTop, hh, Math.sin(a) * rTop);
      n.push(0, 1, 0);
      uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }
    for (let i = 1; i <= segs; i++) idx.push(topCenter, topCenter + i + 1, topCenter + i);

    const botCenter = p.length / 3;
    p.push(0, -hh, 0); n.push(0, -1, 0); uv.push(0.5, 0.5);
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      p.push(Math.cos(a) * rBottom, -hh, Math.sin(a) * rBottom);
      n.push(0, -1, 0);
      uv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }
    for (let i = 1; i <= segs; i++) idx.push(botCenter, botCenter + i, botCenter + i + 1);

    return createMeshBuffers(gl, p, n, uv, idx);
  }

  function buildOctagonalWallMesh(gl, radius, yBottom, yTop, sides) {
    const p = [], n = [], uv = [], idx = [];
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2 + Math.PI / sides;
      const a1 = ((i + 1) / sides) * Math.PI * 2 + Math.PI / sides;
      const x0 = Math.cos(a0) * radius, z0 = Math.sin(a0) * radius;
      const x1 = Math.cos(a1) * radius, z1 = Math.sin(a1) * radius;
      const midA = (a0 + a1) / 2;
      const nx = -Math.cos(midA), nz = -Math.sin(midA);
      const b = p.length / 3;
      p.push(x0, yBottom, z0, x0, yTop, z0, x1, yTop, z1, x1, yBottom, z1);
      n.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
      uv.push(0, 0, 0, 1, 1, 1, 1, 0);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    return createMeshBuffers(gl, p, n, uv, idx);
  }

  function buildFloorMesh(gl, halfSize, y) {
    const p = [-halfSize, y, -halfSize, halfSize, y, -halfSize, halfSize, y, halfSize, -halfSize, y, halfSize];
    const n = [0,1,0, 0,1,0, 0,1,0, 0,1,0];
    const uv = [0,0, 1,0, 1,1, 0,1];
    return createMeshBuffers(gl, p, n, uv, [0, 2, 1, 0, 3, 2]);
  }

  // Flexible subdivided rounded-corner playing card mesh so cards bend, curl & flutter like real paper!
  function buildRoundedCardSlabMesh(gl, w, h, t, r) {
    const hw = w / 2, hh = h / 2, ht = t / 2;
    const rad = Math.min(r, hw * 0.35, hh * 0.35);
    const nx = 10;
    const nz = 14;

    // Project any grid point strictly inside the rounded-rectangle boundary so corners stay silky smooth
    const clampToRounded = (x, z) => {
      const ix = hw - rad;
      const iz = hh - rad;
      const ax = Math.abs(x);
      const az = Math.abs(z);
      if (ax > ix && az > iz) {
        const dx = ax - ix;
        const dz = az - iz;
        const len = Math.hypot(dx, dz) || 1;
        if (len > rad) {
          return [
            Math.sign(x) * (ix + (dx / len) * rad),
            Math.sign(z) * (iz + (dz / len) * rad)
          ];
        }
      }
      return [x, z];
    };

    const buildSideGrid = (yPos, ny, mirrorU) => {
      const p = [], n = [], uv = [], idx = [];
      for (let iz = 0; iz <= nz; iz++) {
        const vz = (iz / nz - 0.5) * h;
        for (let ix = 0; ix <= nx; ix++) {
          const vx = (ix / nx - 0.5) * w;
          const [cx, cz] = clampToRounded(vx, vz);
          p.push(cx, yPos, cz);
          n.push(0, ny, 0);
          const u = mirrorU ? (0.5 - cx / w) : (cx / w + 0.5);
          uv.push(u, cz / h + 0.5);
        }
      }
      const stride = nx + 1;
      for (let iz = 0; iz < nz; iz++) {
        for (let ix = 0; ix < nx; ix++) {
          const a = iz * stride + ix;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          if (ny > 0) {
            idx.push(a, c, b, b, c, d);
          } else {
            idx.push(a, b, c, b, d, c);
          }
        }
      }
      return createMeshBuffers(gl, p, n, uv, idx);
    };

    const backMesh = buildSideGrid(ht, 1, false);
    const faceMesh = buildSideGrid(-ht, -1, true);

    // Perimeter ring for ultra-thin cream cotton-core paper edge
    const segsPerCorner = 5;
    const corners = [
      { cx: hw - rad, cz: -hh + rad, a0: -Math.PI / 2, a1: 0 },
      { cx: hw - rad, cz: hh - rad,  a0: 0,            a1: Math.PI / 2 },
      { cx: -hw + rad, cz: hh - rad, a0: Math.PI / 2,  a1: Math.PI },
      { cx: -hw + rad, cz: -hh + rad, a0: Math.PI,     a1: Math.PI * 1.5 }
    ];
    const ring = [];
    corners.forEach((c) => {
      for (let i = 0; i <= segsPerCorner; i++) {
        const a = c.a0 + ((c.a1 - c.a0) * i) / segsPerCorner;
        ring.push([c.cx + Math.cos(a) * rad, c.cz + Math.sin(a) * rad]);
      }
    });
    const ep = [], en = [], euv = [], ei = [];
    for (let i = 0; i < ring.length; i++) {
      const [x0, z0] = ring[i];
      const [x1, z1] = ring[(i + 1) % ring.length];
      const dx = x1 - x0, dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const nnx = dz / len, nnz = -dx / len;
      const b = ep.length / 3;
      ep.push(x0, -ht, z0, x1, -ht, z1, x1, ht, z1, x0, ht, z0);
      en.push(nnx, 0, nnz, nnx, 0, nnz, nnx, 0, nnz, nnx, 0, nnz);
      euv.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5);
      ei.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    const edgeMesh = createMeshBuffers(gl, ep, en, euv, ei);

    return { backMesh, faceMesh, edgeMesh };
  }

  // --- Main 3D Living Venue & Tabletop Scene Controller ---
  class SkrewTableScene3D {
    constructor(canvas, callbacks) {
      this.canvas = canvas;
      this.callbacks = callbacks || {};
      this.gl = null;
      this.ctx2d = null;
      this.useWebGL = false;
      this.textures = new Map();
      this.canvasCache = new Map();

      this.entities = new Map();
      this.flights = [];
      this.particles = [];
      this.projectiles = [];
      this.rings = [];
      this.dustMotes = [];
      for (let i = 0; i < 34; i++) {
        this.dustMotes.push({
          angle: Math.random() * Math.PI * 2,
          radius: 0.6 + Math.random() * 5.8,
          y: 0.5 + Math.random() * 4.4,
          speed: 0.08 + Math.random() * 0.16,
          bob: Math.random() * Math.PI * 2,
          size: 0.035 + Math.random() * 0.045,
          alpha: 0.12 + Math.random() * 0.22
        });
      }
      this.sipTimers = new Map();
      this.smokeTimers = new Map();
      this.smokePlumes = [];
      this.cupHits = [];
      this.smokeHits = [];
      this.steamMotes = [];
      for (let i = 0; i < 32; i++) {
        this.steamMotes.push({
          side: i % 2 === 0 ? -1 : 1,
          kind: i >= 16 ? 'shisha' : 'cup',
          phase: Math.random() * 4.0,
          speed: 0.40 + Math.random() * 0.32,
          drift: (Math.random() - 0.5) * 0.28,
          size: i >= 16 ? (0.06 + Math.random() * 0.05) : (0.03 + Math.random() * 0.03)
        });
      }

      this.gameState = null;
      this.youId = null;
      this.interaction = {};
      this.hoveredId = null;
      this.lastFxSeq = 0;

      // Camera modes: 'closeup' (zoomed in clearly on cards) | 'room' (full venue room) | 'overhead'
      this.cameraMode = 'closeup';
      this.zoomScale = 1.0;
      this.mouseNDC = [0, 0];
      this.camParallax = [0, 0];
      this.camShake = 0;
      this.camEye = [0, 6.7, 9.0];
      this.camTarget = [0, 0.08, 0.92];
      this.vpMat = Mat4.create();
      this.invVpMat = Mat4.create();

      this.time = 0;
      this.lastFrameTs = performance.now();
      this.rafId = null;

      this.quality = 'high';
      this.qualityCfg = this.getQualityConfig('high');

      this.initRenderer();
      this.bindEvents();
      this.startLoop();
    }

    getQualityConfig(level) {
      switch (level) {
        case 'low':
          return { dprCap: 1.0, deckLayersCap: 3, steam: false, dust: false, foil: false, flexScale: 0.0, smokeCount: 0.45 };
        case 'normal':
          return { dprCap: 1.35, deckLayersCap: 6, steam: true, dust: false, foil: false, flexScale: 0.75, smokeCount: 0.7 };
        case 'ultra':
          return { dprCap: 2.5, deckLayersCap: 14, steam: true, dust: true, foil: true, flexScale: 1.15, smokeCount: 1.35 };
        case 'high':
        default:
          return { dprCap: 1.85, deckLayersCap: 10, steam: true, dust: true, foil: true, flexScale: 1.0, smokeCount: 1.0 };
      }
    }

    setQuality(level) {
      this.quality = ['low', 'normal', 'high', 'ultra'].includes(level) ? level : 'high';
      this.qualityCfg = this.getQualityConfig(this.quality);
      // Card texture resolution (1024x1024 + mipmaps + max anisotropy) intentionally stays MAX at all quality levels!
    }

    initRenderer() {
      const gl = this.canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' })
        || this.canvas.getContext('experimental-webgl', { antialias: true, alpha: false });

      if (gl) {
        try {
          this.gl = gl;
          this.useWebGL = true;
          this.worldProg = createProgram(gl, WORLD_VS, WORLD_FS);
          this.cardProg = createProgram(gl, CARD_VS, CARD_FS);
          this.shadowProg = createProgram(gl, SHADOW_VS, SHADOW_FS);

          // Tabletop
          this.feltMesh = buildDiscMesh(gl, 0, 5.26, 0, 0, 72);
          this.brassMesh = buildDiscMesh(gl, 5.18, 5.32, 0.01, 0.06, 72);
          this.woodMesh = buildDiscMesh(gl, 5.28, 5.92, 0.02, 0.34, 72);

          // 3D Room Architecture (no chairs, no fake chandelier)
          this.floorMesh = buildFloorMesh(gl, 18.0, -2.25);
          this.rugMesh = buildDiscMesh(gl, 0, 7.6, -2.23, -2.23, 64);
          this.wallMesh = buildOctagonalWallMesh(gl, 15.5, -2.25, 9.5, 8);
          this.pedestalColMesh = buildCylinderMesh(gl, 0.55, 0.92, 2.25, 24);
          this.pedestalCapMesh = buildCylinderMesh(gl, 2.2, 0.75, 0.35, 24);
          this.pedestalFootMesh = buildBoxMesh(gl, 4.4, 0.24, 0.65);

          // Proportional Real-World 3D Cups, Ashtray, Cigarette & Rigid Shisha Hose
          this.trayMesh = buildCylinderMesh(gl, 0.72, 0.66, 0.05, 24);
          this.cupMesh = buildCylinderMesh(gl, 0.20, 0.15, 0.38, 22);
          this.cupTallMesh = buildCylinderMesh(gl, 0.20, 0.15, 0.54, 22);
          this.cupLiquidMesh = buildCylinderMesh(gl, 0.175, 0.132, 0.34, 20);
          this.cupHandleMesh = buildBoxMesh(gl, 0.05, 0.20, 0.13);
          this.strawMesh = buildCylinderMesh(gl, 0.022, 0.022, 0.44, 10);
          this.saucerMesh = buildCylinderMesh(gl, 0.30, 0.21, 0.035, 22);
          this.ashtrayMesh = buildCylinderMesh(gl, 0.26, 0.21, 0.065, 20);
          this.ashtrayInnerMesh = buildCylinderMesh(gl, 0.21, 0.18, 0.045, 20);
          this.cigBodyMesh = buildCylinderMesh(gl, 0.024, 0.024, 0.26, 12);
          this.cigFilterMesh = buildCylinderMesh(gl, 0.025, 0.025, 0.085, 12);
          this.cigEmberMesh = buildCylinderMesh(gl, 0.025, 0.021, 0.038, 12);
          this.shishaGripMesh = buildCylinderMesh(gl, 0.055, 0.042, 0.42, 14);
          this.shishaTipMesh = buildCylinderMesh(gl, 0.022, 0.038, 0.20, 12);
          this.shishaPipeMesh = buildCylinderMesh(gl, 0.036, 0.038, 1.35, 12);
          this.smokeSpriteMesh = this.buildWallQuadMesh(gl, 1.0, 1.0);
          this.lanternMesh = buildCylinderMesh(gl, 0.28, 0.20, 0.72, 6);
          this.lampPoleMesh = buildCylinderMesh(gl, 0.09, 0.12, 5.2, 12);
          this.lampShadeMesh = buildCylinderMesh(gl, 0.62, 1.05, 0.85, 18);
          this.furnitureBoxMesh = buildBoxMesh(gl, 3.8, 1.4, 1.5);
          this.clockFaceMesh = buildCylinderMesh(gl, 1.05, 1.05, 0.12, 28);
          this.clockHandMesh = buildBoxMesh(gl, 0.07, 0.05, 0.80);

          // Proportional Surrounding Cafe Tables, Full-Sized Chairs, Shishas, TV, Speakers, Bar & Snack Bowls
          this.sideTableTopMesh = buildCylinderMesh(gl, 2.05, 2.00, 0.14, 28);
          this.sideTableLegMesh = buildCylinderMesh(gl, 0.18, 0.32, 2.05, 14);
          this.sideTableFootMesh = buildBoxMesh(gl, 2.1, 0.12, 0.28);
          this.chairSeatMesh = buildBoxMesh(gl, 1.88, 0.16, 1.88);
          this.chairBackMesh = buildBoxMesh(gl, 1.88, 1.65, 0.16);
          this.chairLegMesh = buildCylinderMesh(gl, 0.08, 0.065, 1.25, 8);
          this.dominoMesh = buildBoxMesh(gl, 0.32, 0.07, 0.16);
          this.tavlaBoxMesh = buildBoxMesh(gl, 1.55, 0.12, 1.05);
          this.shishaBaseMesh = buildCylinderMesh(gl, 0.26, 0.48, 0.92, 18);
          this.shishaStemMesh = buildCylinderMesh(gl, 0.075, 0.12, 1.75, 12);
          this.shishaHeadMesh = buildCylinderMesh(gl, 0.20, 0.11, 0.30, 14);
          this.shishaEmberMesh = buildCylinderMesh(gl, 0.14, 0.14, 0.10, 12);
          this.shishaHoseMesh = buildCylinderMesh(gl, 0.042, 0.042, 2.2, 8);
          this.tvBoxMesh = buildBoxMesh(gl, 5.4, 3.1, 0.24);
          this.speakerBoxMesh = buildBoxMesh(gl, 1.05, 2.15, 0.90);
          this.speakerConeMesh = buildCylinderMesh(gl, 0.34, 0.26, 0.12, 18);
          this.espressoMachineMesh = buildBoxMesh(gl, 1.85, 1.35, 1.15);
          this.teaKettleMesh = buildCylinderMesh(gl, 0.34, 0.44, 0.72, 16);
          this.sodaCanMesh = buildCylinderMesh(gl, 0.17, 0.17, 0.42, 16);
          this.snackBowlMesh = buildCylinderMesh(gl, 0.48, 0.26, 0.26, 16);
          this.pillowMesh = buildBoxMesh(gl, 0.95, 0.75, 0.42);
          this.wallPicPlaneMesh = this.buildWallQuadMesh(gl, 1.0, 1.0);
          this.wallFrameMesh = buildBoxMesh(gl, 1.08, 1.08, 0.12);
          this.artTextures = new Map();

          // Crisp 310gsm linen cardstock mesh (stiff playing card, rounded corners, thin ivory core edge)
          this.cardSlab = buildRoundedCardSlabMesh(gl, 0.98, 1.42, 0.0115, 0.088);
          this.deckBlockMesh = buildBoxMesh(gl, 0.99, 1.0, 1.43);
          this.chairPedestalMesh = buildCylinderMesh(gl, 0.20, 0.42, 1.25, 10);
          this._matTmp = new Float32Array(16);
          this._matId = Mat4.create();

          const shadowBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, shadowBuf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
          this.shadowBuf = shadowBuf;

          // Cache uniform & attribute locations once for high-FPS zero-overhead rendering
          const getLocs = (prog, uniforms) => {
            const u = {};
            uniforms.forEach((name) => { u[name] = gl.getUniformLocation(prog, name); });
            return {
              u,
              aPos: gl.getAttribLocation(prog, 'aPos'),
              aNorm: gl.getAttribLocation(prog, 'aNorm'),
              aUv: gl.getAttribLocation(prog, 'aUv')
            };
          };
          this.worldLoc = getLocs(this.worldProg, ['uVP', 'uModel', 'uCamPos', 'uTime', 'uVenue', 'uMode', 'uSkrewPulse', 'uActiveAngle', 'uHasActive', 'uUrgency']);
          this.cardLoc = getLocs(this.cardProg, ['uVP', 'uModel', 'uCamPos', 'uTime', 'uHighlight', 'uUseTex', 'uFoil', 'uSolidColor', 'uTex', 'uFlex', 'uFlutter']);
          this.shadowLoc = {
            uVP: gl.getUniformLocation(this.shadowProg, 'uVP'),
            uModel: gl.getUniformLocation(this.shadowProg, 'uModel'),
            uColor: gl.getUniformLocation(this.shadowProg, 'uColor'),
            uMode: gl.getUniformLocation(this.shadowProg, 'uMode'),
            aPos: gl.getAttribLocation(this.shadowProg, 'aPos')
          };
          this.cachedRect = this.canvas.getBoundingClientRect();
          this.rectFrameAge = 0;

          this.anisoExt = gl.getExtension('EXT_texture_filter_anisotropic')
            || gl.getExtension('MOZ_texture_filter_anisotropic')
            || gl.getExtension('WEBKIT_texture_filter_anisotropic');
          this.maxAniso = this.anisoExt
            ? Math.min(16, gl.getParameter(this.anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4)
            : 1;

          this.backTexture = this.createSolidCardPlaceholder(58, 8, 20);
          this.upgradeTextureFromUrl(this.backTexture, '/assets/cards/back.png');
          this.preloadAllCardTextures();
          this.useWebGL = true;
          return;
        } catch (err) {
          console.error('WebGL init failed, falling back to 2D:', err);
          this.gl = null;
          this.useWebGL = false;
        }
      }

      if (!this.useWebGL) {
        this.ctx2d = this.canvas.getContext('2d');
      }
    }

    createSolidCardPlaceholder(r, g, b) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }

    preloadAllCardTextures() {
      if (!this.gl || !Cards || !Cards.CARD_CATALOG) return;
      this.upgradeTextureFromUrl(this.backTexture, '/assets/cards/back.png');
      Object.keys(Cards.CARD_CATALOG).forEach((key) => {
        if (!this.textures.has(key)) {
          const tex = this.createSolidCardPlaceholder(12, 28, 72);
          this.textures.set(key, tex);
          this.upgradeTextureFromUrl(tex, `/assets/cards/${key}.png`);
        }
      });
    }

    upgradeTextureFromUrl(tex, url) {
      const gl = this.gl;
      if (!gl || !tex || !url) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!this.gl) return;
        const pot = document.createElement('canvas');
        pot.width = 1024;
        pot.height = 1024;
        const pctx = pot.getContext('2d');
        pctx.imageSmoothingEnabled = true;
        pctx.imageSmoothingQuality = 'high';
        pctx.drawImage(img, 0, 0, 1024, 1024);

        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (this.anisoExt && this.maxAniso > 1) {
          gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
        }
      };
      img.src = url;
    }

    createTextureFromCanvas(srcCanvas) {
      const gl = this.gl;
      const pot = document.createElement('canvas');
      pot.width = 1024;
      pot.height = 1024;
      const pctx = pot.getContext('2d');
      pctx.imageSmoothingEnabled = true;
      pctx.imageSmoothingQuality = 'high';
      pctx.drawImage(srcCanvas, 0, 0, 1024, 1024);

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pot);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (this.anisoExt && this.maxAniso > 1) {
        gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
      }
      return tex;
    }

    buildWallQuadMesh(gl, w, h) {
      const hw = w / 2, hh = h / 2;
      const p = [-hw, hh, 0,  -hw, -hh, 0,  hw, -hh, 0,  hw, hh, 0];
      const n = [0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1];
      const uv = [0, 0,  0, 1,  1, 1,  1, 0];
      return createMeshBuffers(gl, p, n, uv, [0, 1, 2, 0, 2, 3]);
    }

    getVenueArtTexture(key) {
      if (!this.useWebGL || !this.gl) return null;
      const gl = this.gl;
      if (this.artTextures.has(key)) return this.artTextures.get(key);

      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      const fillGrad = (c1, c2) => {
        const g = ctx.createLinearGradient(0, 0, 512, 512);
        g.addColorStop(0, c1);
        g.addColorStop(1, c2);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
      };

      const drawBorder = (color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 14;
        ctx.strokeRect(18, 18, 476, 476);
        ctx.lineWidth = 3;
        ctx.strokeRect(34, 34, 444, 444);
      };

      if (key === 'ahwa_portrait') {
        // Framed vintage sepia portrait of Um Kalsoum / Classic Ahwa Art
        fillGrad('#382315', '#170d07');
        ctx.fillStyle = 'rgba(232,184,75,0.16)';
        ctx.beginPath();
        ctx.arc(256, 220, 145, 0, Math.PI * 2);
        ctx.fill();
        // Silhouette hair, shawl, vintage mic & moon
        ctx.fillStyle = '#0e0704';
        ctx.beginPath();
        ctx.arc(256, 175, 58, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(256, 305, 108, 92, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        // Flowing golden scarf drape + sunglasses shimmer + mic
        ctx.strokeStyle = '#ecc56b';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(256, 290, 96, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#d9b04f';
        ctx.fillRect(251, 315, 10, 120);
        ctx.beginPath();
        ctx.arc(256, 305, 18, 0, Math.PI * 2);
        ctx.fill();
        // Crescent & text
        ctx.fillStyle = '#f8d778';
        ctx.font = 'bold 34px Cairo, Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('كوكب الشرق', 256, 425);
        ctx.font = 'bold 22px Cairo, Tahoma, sans-serif';
        ctx.fillStyle = '#e7c16a';
        ctx.fillText('ليالي القهوة البلدي ♪', 256, 462);
        drawBorder('#d4a741');
      } else if (key === 'ahwa_sign') {
        fillGrad('#4f0b17', '#1e050b');
        drawBorder('#efc352');
        ctx.fillStyle = '#fce194';
        ctx.textAlign = 'center';
        ctx.font = 'bold 48px Cairo, Tahoma, sans-serif';
        ctx.fillText('☕ قهوة المعلم', 256, 140);
        ctx.font = 'bold 30px Cairo, Tahoma, sans-serif';
        ctx.fillStyle = '#fff3d2';
        ctx.fillText('شاي كشري • نعناع • كركديه', 256, 235);
        ctx.fillText('شيشة تفاح • طاولة • دومينو', 256, 295);
        ctx.fillStyle = '#efc352';
        ctx.font = 'bold 32px Cairo, Tahoma, sans-serif';
        ctx.fillText('أهلاً بالحبايب ★ سكرو', 256, 395);
      } else if (key === 'ahwa_tv') {
        fillGrad('#0a3b1a', '#06200f');
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 4;
        ctx.strokeRect(42, 42, 428, 340);
        ctx.beginPath();
        ctx.moveTo(256, 42);
        ctx.lineTo(256, 382);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(256, 212, 58, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#c81928';
        ctx.fillRect(0, 405, 512, 107);
        ctx.fillStyle = '#ffd76a';
        ctx.textAlign = 'center';
        ctx.font = 'bold 34px Cairo, Tahoma, sans-serif';
        ctx.fillText('مباشر • سهرة القهوة  2 - 1', 256, 470);
      } else if (key === 'cafe_menu') {
        fillGrad('#141926', '#0a0d14');
        drawBorder('#d9b04f');
        ctx.fillStyle = '#ffd76a';
        ctx.textAlign = 'center';
        ctx.font = 'bold 42px Cairo, Tahoma, sans-serif';
        ctx.fillText('☕ CAFE MENU', 256, 98);
        ctx.textAlign = 'right';
        ctx.font = 'bold 28px Cairo, Tahoma, sans-serif';
        ctx.fillStyle = '#f5e8c8';
        ['إسبريسو دبل  ..... 40', 'كابتشينو كريمي  ... 55', 'آيس لاتيه كراميل . 65', 'موهيتو نعناع  .... 60', 'هوت شوكليت ..... 55']
          .forEach((line, i) => ctx.fillText(line, 448, 175 + i * 58));
      } else if (key === 'cafe_art') {
        fillGrad('#0d224f', '#220b1c');
        // Stylized golden crescent & Nile reflection over city skyline
        ctx.fillStyle = '#ffd56c';
        ctx.beginPath();
        ctx.arc(330, 145, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#121d42';
        ctx.beginPath();
        ctx.arc(348, 136, 45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#070b1a';
        [45, 110, 195, 280, 365, 430].forEach((x, i) => {
          const h = 110 + (i % 3) * 55;
          ctx.fillRect(x, 380 - h, 52, h);
        });
        ctx.fillStyle = '#ffd56c';
        ctx.fillRect(0, 380, 512, 8);
        ctx.font = 'bold 30px Cairo, Tahoma, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ليالي الكافيه • Jazz & Coffee', 256, 448);
        drawBorder('#e6bc55');
      } else if (key === 'cafe_tv') {
        fillGrad('#0e1c3f', '#1c0b24');
        ctx.fillStyle = 'rgba(244,189,71,0.22)';
        ctx.beginPath();
        ctx.arc(256, 215, 115, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd76a';
        ctx.textAlign = 'center';
        ctx.font = 'bold 58px Cairo, Tahoma, sans-serif';
        ctx.fillText('☕ ♫', 256, 225);
        ctx.font = 'bold 30px Cairo, Tahoma, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Chill Jazz & Rain Night', 256, 330);
        drawBorder('#2e477e');
      } else if (key === 'room_photos') {
        fillGrad('#2a1c14', '#160d08');
        drawBorder('#d9b04f');
        const frames = [
          { x: 64, y: 65, r: -0.07, bg: '#153978', txt: 'شلة السكرو' },
          { x: 268, y: 58, r: 0.08, bg: '#6e1021', txt: 'أحلى سهرة' },
          { x: 74, y: 268, r: 0.05, bg: '#18543d', txt: 'دوري الأبطال' },
          { x: 274, y: 265, r: -0.06, bg: '#3e2758', txt: 'كوباية شاي' }
        ];
        frames.forEach((f) => {
          ctx.save();
          ctx.translate(f.x + 84, f.y + 92);
          ctx.rotate(f.r);
          ctx.fillStyle = '#f8f5ec';
          ctx.fillRect(-84, -92, 168, 184);
          ctx.fillStyle = f.bg;
          ctx.fillRect(-72, -80, 144, 126);
          ctx.fillStyle = '#ffd76a';
          ctx.beginPath();
          ctx.arc(0, -18, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#222';
          ctx.textAlign = 'center';
          ctx.font = 'bold 18px Cairo, Tahoma, sans-serif';
          ctx.fillText(f.txt, 0, 74);
          ctx.restore();
        });
      } else if (key === 'room_poster') {
        fillGrad('#122452', '#070e26');
        drawBorder('#f4bd47');
        ctx.fillStyle = '#f4bd47';
        ctx.textAlign = 'center';
        ctx.font = 'bold 52px Cairo, Tahoma, sans-serif';
        ctx.fillText('🏆 سكرو', 256, 150);
        ctx.fillStyle = '#b4192a';
        ctx.beginPath();
        ctx.arc(256, 275, 82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff5da';
        ctx.font = 'bold 42px Cairo, Tahoma, sans-serif';
        ctx.fillText('VIP', 256, 290);
        ctx.font = 'bold 26px Cairo, Tahoma, sans-serif';
        ctx.fillStyle = '#fce2a0';
        ctx.fillText('قعدة الصحاب • بلايستيشن', 256, 430);
      } else if (key === 'room_tv') {
        fillGrad('#181136', '#0d2e3d');
        ctx.fillStyle = '#1b6f39';
        ctx.fillRect(42, 42, 428, 320);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect(54, 54, 404, 296);
        ctx.fillStyle = '#f8f5ec';
        ctx.beginPath();
        ctx.arc(256, 202, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd76a';
        ctx.textAlign = 'center';
        ctx.font = 'bold 36px Cairo, Tahoma, sans-serif';
        ctx.fillText('🎮 PlayStation Night', 256, 445);
      }

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (this.anisoExt && this.maxAniso > 1) {
        gl.texParameterf(gl.TEXTURE_2D, this.anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, this.maxAniso);
      }
      this.artTextures.set(key, tex);
      if (key.endsWith('_window')) {
        this.upgradeTextureFromUrl(tex, `/assets/venues/${key}.jpg`);
      } else if (key.startsWith('ahwa_') || key.startsWith('cafe_')) {
        this.upgradeTextureFromUrl(tex, `/assets/venues/${key}.png`);
      }
      return tex;
    }

    getCardFaceTexture(card) {
      if (!card || !card.key) return this.backTexture;
      if (this.useWebGL) {
        if (!this.textures.has(card.key)) {
          const tex = this.createSolidCardPlaceholder(12, 28, 72);
          this.textures.set(card.key, tex);
          this.upgradeTextureFromUrl(tex, `/assets/cards/${card.key}.png`);
        }
        return this.textures.get(card.key);
      }
      if (!this.canvasCache.has(card.key)) {
        const img = new Image();
        img.src = `/assets/cards/${card.key}.png`;
        this.canvasCache.set(card.key, img);
      }
      return this.canvasCache.get(card.key);
    }

    getCardBackCanvasCached() {
      if (!this.canvasCache.has('__back')) {
        const img = new Image();
        img.src = '/assets/cards/back.png';
        this.canvasCache.set('__back', img);
      }
      return this.canvasCache.get('__back');
    }

    bindEvents() {
      this._onMove = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        this.mouseNDC = [nx, ny];
        const hit = this.hitTest(e.clientX, e.clientY) || this.hitTestCup(e.clientX, e.clientY);
        const nextHover = hit ? hit.hitId : null;
        if (nextHover !== this.hoveredId) {
          this.hoveredId = nextHover;
          this.canvas.style.cursor = hit ? 'pointer' : 'default';
          if (hit && hit.selectable && this.callbacks.onHoverSelectable) {
            this.callbacks.onHoverSelectable();
          }
        }
      };

      this._onClick = (e) => {
        const hit = this.hitTest(e.clientX, e.clientY) || this.hitTestCup(e.clientX, e.clientY);
        if (hit && this.callbacks.onHit) {
          this.callbacks.onHit(hit);
        }
      };

      this._onWheel = (e) => {
        e.preventDefault();
        this.zoomScale = Math.min(1.45, Math.max(0.68, this.zoomScale + (e.deltaY > 0 ? 0.08 : -0.08)));
      };

      this.canvas.addEventListener('mousemove', this._onMove);
      this.canvas.addEventListener('click', this._onClick);
      this.canvas.addEventListener('wheel', this._onWheel, { passive: false });
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.canvas.removeEventListener('mousemove', this._onMove);
      this.canvas.removeEventListener('click', this._onClick);
      this.canvas.removeEventListener('wheel', this._onWheel);
    }

    toggleCameraAngle() {
      const order = ['closeup', 'room', 'overhead'];
      const nextIdx = (order.indexOf(this.cameraMode) + 1) % order.length;
      this.cameraMode = order[nextIdx];
      this.zoomScale = 1.0;
      return this.cameraMode;
    }

    getSeatGeometry(relIndex, totalPlayers) {
      const angle = Math.PI / 2 + (relIndex / totalPlayers) * Math.PI * 2;
      const rSeat = relIndex === 0 ? 3.25 : 3.22;
      const x = rSeat * Math.cos(angle);
      const z = rSeat * Math.sin(angle);
      const inX = -Math.cos(angle);
      const inZ = -Math.sin(angle);
      const tanX = Math.sin(angle);
      const tanZ = -Math.cos(angle);
      const yaw = Math.atan2(-inX, -inZ);
      return { angle, rSeat, x, z, inX, inZ, tanX, tanZ, yaw };
    }

    getSlotWorldTransform(seatGeom, cardIdx, totalCards, isSelf) {
      const rows = totalCards > 8 ? 3 : 2;
      const numCols = Math.ceil(totalCards / rows);
      const col = Math.floor(cardIdx / rows);
      const row = cardIdx % rows;

      const maxSpan = isSelf ? 3.20 : 2.55;
      const baseScale = isSelf ? 0.80 : 0.72;
      const rawColStep = isSelf ? 0.88 : 0.78;
      const fit = numCols * rawColStep > maxSpan ? maxSpan / (numCols * rawColStep) : 1.0;

      const scale = baseScale * fit * (rows > 2 ? 0.84 : 1.0);
      const colStep = rawColStep * fit;
      const rowStep = (isSelf ? 1.24 : 1.10) * fit * (rows > 2 ? 0.84 : 1.0);

      const colOffset = ((numCols - 1) / 2 - col) * colStep;
      const rowOffset = ((rows - 1) / 2 - row) * rowStep;

      const x = seatGeom.x + seatGeom.tanX * colOffset + seatGeom.inX * rowOffset;
      const z = seatGeom.z + seatGeom.tanZ * colOffset + seatGeom.inZ * rowOffset;
      const organicTilt = (((cardIdx * 7) % 5) - 2) * 0.016;

      return {
        pos: [x, 0.012, z],
        rotY: seatGeom.yaw + organicTilt,
        scale,
        col,
        row,
        numCols,
        rows
      };
    }

    syncState(state, youId, interaction) {
      this.gameState = state;
      this.youId = youId;
      this.interaction = interaction || {};

      if (!state) return;

      const players = state.players;
      const youIndex = Math.max(0, players.findIndex((p) => p.id === youId));
      const n = players.length;
      const activeIds = new Set();

      // 1. Deck stack (consistent real-world scale 0.82 matching table cards)
      if (state.deckCount > 0) {
        const deckH = Math.min(0.32, Math.max(0.03, state.deckCount * 0.0065));
        activeIds.add('__deck_top');
        this.upsertEntity('__deck_top', {
          pos: [-0.74, 0.014 + deckH, -0.05],
          rotX: 0,
          rotY: 0.02,
          rotZ: 0,
          scale: 0.82,
          card: null,
          showFront: false,
          highlight: this.interaction.deckClickable ? 1 : 0,
          interactive: true,
          hitAction: { kind: 'DECK' }
        });
      }

      // 2. Discard pile stack
      const discPreview = state.discardPreview || (state.topDiscard ? [state.topDiscard] : []);
      const isMandatorySwapDrop = state.phase === 'DRAWN_SWAP_REVEAL' && state.activePlayerId === youId;
      discPreview.forEach((c, i) => {
        const isTop = i === discPreview.length - 1;
        const id = `__disc_${c.id}`;
        activeIds.add(id);
        const jitter = (((c.id.length * 11 + i * 17) % 13) - 6) * 0.028;
        this.upsertEntity(id, {
          pos: [0.74, 0.014 + i * 0.020, -0.05],
          rotX: 0,
          rotY: jitter,
          rotZ: Math.PI,
          scale: isTop ? 0.84 : 0.80,
          card: c,
          showFront: true,
          highlight: isTop && (this.interaction.discardClickable || isMandatorySwapDrop) ? 1 : 0,
          interactive: isTop && (state.discardCount > 0 || isMandatorySwapDrop),
          hitAction: isTop ? { kind: 'DISCARD' } : null
        });
      });

      // 3. Player's drawn card hovering clear of hand cards across all camera views
      if (state.drawnCard && state.activePlayerId === youId && (state.phase === 'DRAWN_DECISION' || state.phase === 'DRAWN_SWAP_REVEAL')) {
        const id = `__drawn_${state.drawnCard.id}`;
        activeIds.add(id);
        const isSwapReveal = state.phase === 'DRAWN_SWAP_REVEAL';
        this.upsertEntity(id, {
          pos: isSwapReveal ? [-0.86, 1.72, 1.55] : [0, 1.56, 0.95],
          rotX: this.cameraMode === 'overhead' ? 0.34 : 0.72,
          rotY: isSwapReveal ? 0.08 : 0,
          rotZ: Math.PI,
          scale: isSwapReveal ? 1.24 : 1.24,
          card: state.drawnCard,
          showFront: true,
          highlight: isSwapReveal ? 2 : 1,
          interactive: !isSwapReveal && state.drawnFrom === 'deck',
          hitAction: !isSwapReveal ? { kind: 'DRAWN_CARD' } : null
        });
      }

      // Collect all currently lifted peek cards so we spread them cleanly side-by-side without ever overlapping!
      const liftedPeekIds = [];
      players.forEach((p) => {
        p.cards.forEach((c, cIdx) => {
          if (!c) return;
          const isTablePeek = state.tablePeek && state.tablePeek.items.some((it) => it.playerId === p.id && it.cardIndex === cIdx);
          const isInitPeek = p.id === youId && state.phase === 'INITIAL_PEEK' && !p.peekReady && !c.hidden;
          if (isTablePeek || isInitPeek) liftedPeekIds.push(c.id);
        });
      });

      // 4. Each player's cards around the table
      players.forEach((p, idx) => {
        const rel = (idx - youIndex + n) % n;
        const geom = this.getSeatGeometry(rel, n);
        const isSelf = p.id === youId;
        const isActive = state.activePlayerId === p.id && state.phase !== 'INITIAL_PEEK' && state.phase !== 'ROUND_END' && state.phase !== 'MATCH_END';

        if (!isSelf && isActive && state.hasOpponentDrawn) {
          const holdId = `__opp_hold_${p.id}`;
          activeIds.add(holdId);
          const showOpp = !!state.drawnPreviewForOthers;
          this.upsertEntity(holdId, {
            pos: [geom.x + geom.inX * 0.55, 1.05, geom.z + geom.inZ * 0.55],
            rotX: 0.25,
            rotY: geom.yaw,
            rotZ: showOpp ? Math.PI : 0,
            scale: 0.9,
            card: state.drawnPreviewForOthers || null,
            showFront: showOpp,
            highlight: 0,
            interactive: false
          });
        }

        p.cards.forEach((c, cIdx) => {
          if (!c) return; // Keep empty slot gap intact so remaining cards NEVER shift!
          const slot = this.getSlotWorldTransform(geom, cIdx, p.cards.length, isSelf);
          const id = c.id;
          activeIds.add(id);

          const peekOrder = liftedPeekIds.indexOf(id);
          const isLiftedPeek = peekOrder >= 0;
          const isSwapRevealCard = isSelf && state.phase === 'DRAWN_SWAP_REVEAL' && state.activePlayerId === youId && cIdx === state.pendingSwapIndex;
          const showFront = !c.hidden;

          let highlight = 0;
          let selectable = false;
          let hitAction = null;

          const pickInfo = this.interaction.getCardInteraction
            ? this.interaction.getCardInteraction(p, c, cIdx, isSelf)
            : null;
          if (pickInfo) {
            highlight = pickInfo.highlight || 0;
            selectable = !!pickInfo.selectable;
            hitAction = pickInfo.hitAction || null;
          }

          let targetX = slot.pos[0];
          let targetY = slot.pos[1];
          let targetZ = slot.pos[2];
          let targetRotX = 0;
          let targetRotY = slot.rotY;
          let targetScale = slot.scale;

          if (isSwapRevealCard) {
            // Chosen hand card lifts cleanly to the right of the drawn card without blocking center piles
            targetX = 0.86;
            targetY = 1.72;
            targetZ = 1.55;
            targetRotX = this.cameraMode === 'overhead' ? 0.34 : 0.72;
            targetRotY = -0.08;
            targetScale = 1.24;
            highlight = 3;
            selectable = true;
            hitAction = { kind: 'CONFIRM_SWAP_DROP' };
          } else if (isSelf && state.phase === 'MESAHARATY_CHALLENGE' && showFront) {
            // 10s Mesaharaty challenge: reveal all own cards cleanly in their exact grid sides so player can spot El Haramy
            const colExpand = slot.numCols <= 2 ? 1.28 : 1.16;
            targetX = slot.pos[0] * colExpand;
            targetY = slot.row === 0 ? 2.10 : 1.02;
            targetZ = slot.pos[2] + (slot.row === 0 ? -0.14 : 0.34);
            targetRotX = this.cameraMode === 'overhead' ? 0.30 : 0.70;
            targetRotY = 0;
            targetScale = slot.numCols <= 2 ? 1.12 : 0.94;
            if (c.key === 'el_haramy') {
              highlight = 2;
            }
          } else if (isLiftedPeek) {
            // Preserve the EXACT side/quadrant (left/right & top/bottom row) of each card without overlap!
            if (isSelf) {
              const colExpand = slot.numCols <= 2 ? 1.34 : 1.18;
              targetX = slot.pos[0] * colExpand;
              targetY = slot.row === 0 ? 2.52 : (slot.row === 1 ? 1.32 : 0.75);
              targetZ = slot.pos[2] + (slot.row === 0 ? -0.18 : 0.42);
              targetRotX = this.cameraMode === 'overhead' ? 0.34 : 0.72;
              targetRotY = 0;
              targetScale = slot.numCols <= 2 ? 1.24 : 1.02;
            } else {
              targetX = slot.pos[0] * 1.06;
              targetY = slot.row === 0 ? 1.92 : 1.18;
              targetZ = slot.pos[2] * 0.92;
              targetRotX = this.cameraMode === 'overhead' ? 0.34 : 0.72;
              targetRotY = 0;
              targetScale = 1.06;
            }
            highlight = Math.max(highlight, 1);
          }

          this.upsertEntity(id, {
            pos: [targetX, targetY, targetZ],
            rotX: targetRotX,
            rotY: targetRotY,
            rotZ: showFront ? Math.PI : 0,
            scale: targetScale,
            card: showFront ? c : null,
            showFront,
            highlight,
            selectable,
            interactive: !!hitAction,
            hitAction
          });
        });
      });

      for (const [eid] of this.entities) {
        if (!activeIds.has(eid)) {
          this.entities.delete(eid);
        }
      }

      if (state.lastFx && state.lastFx.seq !== this.lastFxSeq) {
        this.lastFxSeq = state.lastFx.seq;
        this.triggerFx(state.lastFx);
      }
    }

    upsertEntity(id, target) {
      const existing = this.entities.get(id);
      if (existing) {
        existing.target = target;
        if (target.card) existing.card = target.card;
      } else {
        // Tiny cardstock curl unique per card (subtle, crisp — not floppy paper)
        let h = 0;
        for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
        const memCurl = ((Math.abs(h) % 9) - 4) * 0.0008;
        this.entities.set(id, {
          id,
          pos: [target.pos[0], target.pos[1], target.pos[2]],
          prevPos: [target.pos[0], target.pos[1], target.pos[2]],
          vel: [0, 0, 0],
          rotX: target.rotX,
          rotY: target.rotY,
          rotZ: target.rotZ,
          scale: target.scale,
          card: target.card,
          target,
          bendX: memCurl,
          bendZ: -memCurl * 0.6,
          bendXVel: 0,
          bendZVel: 0,
          twist: 0,
          peel: 0,
          flutter: 0,
          flutterPhase: Math.abs(h % 628) / 100,
          memCurl,
          landSlap: 0
        });
      }
    }

    getSeatWorldPos(playerId) {
      if (!this.gameState) return [0, 0, 0];
      const players = this.gameState.players;
      const youIdx = Math.max(0, players.findIndex((p) => p.id === this.youId));
      const pIdx = players.findIndex((p) => p.id === playerId);
      if (pIdx < 0) return [0, 0, 0];
      const rel = (pIdx - youIdx + players.length) % players.length;
      const g = this.getSeatGeometry(rel, players.length);
      return [g.x, 0.25, g.z];
    }

    getPlayerSlotWorldPos(playerId, cardIndex) {
      if (!this.gameState || !Number.isInteger(cardIndex)) return this.getSeatWorldPos(playerId);
      const players = this.gameState.players;
      const youIdx = Math.max(0, players.findIndex((p) => p.id === this.youId));
      const pIdx = players.findIndex((p) => p.id === playerId);
      if (pIdx < 0) return [0, 0.2, 0];
      const p = players[pIdx];
      const rel = (pIdx - youIdx + players.length) % players.length;
      const geom = this.getSeatGeometry(rel, players.length);
      const t = this.getSlotWorldTransform(geom, Math.max(0, Math.min(cardIndex, p.cards.length - 1)), Math.max(1, p.cards.length), p.id === this.youId);
      return [t.pos[0], t.pos[1] + 0.05, t.pos[2]];
    }

    getDeckScreenPos() {
      return this.projectToScreen([-1.32, 0.35, 0.42]);
    }

    getSeatScreenPos(playerId) {
      if (!this.gameState) return null;
      const players = this.gameState.players;
      const youIdx = Math.max(0, players.findIndex((p) => p.id === this.youId));
      const pIdx = players.findIndex((p) => p.id === playerId);
      if (pIdx < 0) return null;
      const rel = (pIdx - youIdx + players.length) % players.length;
      const rect = this.cachedRect || this.canvas.getBoundingClientRect();
      const isNarrow = rect.width <= 640;
      const isPortrait = rect.height > rect.width;

      let wx, wz;
      if (rel === 0) {
        wx = isNarrow && isPortrait ? -2.95 : -4.25;
        wz = isNarrow && isPortrait ? 5.65 : 3.95;
      } else {
        const angle = Math.PI / 2 + (rel / players.length) * Math.PI * 2;
        const rBadge = isNarrow && isPortrait ? 6.65 : 6.25;
        wx = rBadge * Math.cos(angle);
        wz = rBadge * Math.sin(angle);
      }

      const pt = this.projectToScreen([wx, 0.35, wz]);
      if (!pt) return null;

      let sx = pt.x;
      let sy = pt.y;
      if (isNarrow && isPortrait && rel > 0) {
        // Lift side-seat badges cleanly above their 2x2 hand grid so they never cover side cards on narrow phones
        const angle = Math.PI / 2 + (rel / players.length) * Math.PI * 2;
        if (Math.abs(Math.cos(angle)) > 0.45) {
          sy -= 66;
        }
      }

      const padX = isNarrow ? 42 : 68;
      const padTop = isNarrow ? 94 : 62;
      const padBot = isNarrow ? 54 : 84;
      return {
        x: Math.max(rect.left + padX, Math.min(rect.right - padX, sx)),
        y: Math.max(rect.top + padTop, Math.min(rect.bottom - padBot, sy))
      };
    }

    projectToScreen(worldPos) {
      const m = this.vpMat;
      const x = worldPos[0], y = worldPos[1], z = worldPos[2];
      const cx = m[0] * x + m[4] * y + m[8]  * z + m[12];
      const cy = m[1] * x + m[5] * y + m[9]  * z + m[13];
      const cw = m[3] * x + m[7] * y + m[11] * z + m[15];
      if (cw <= 0.001) return null;
      const ndcX = cx / cw;
      const ndcY = cy / cw;
      const rect = this.cachedRect || this.canvas.getBoundingClientRect();
      return {
        x: rect.left + (ndcX * 0.5 + 0.5) * rect.width,
        y: rect.top + (-ndcY * 0.5 + 0.5) * rect.height
      };
    }

    // --- 3D Flight & Particle Effects (Realistic Weighted Table Speeds) ---
    triggerFx(fx) {
      const deckPos = [-0.74, 0.25, -0.05];
      const discPos = [0.74, 0.23, -0.05];

      if (fx.type === 'DEAL') {
        let idx = 0;
        for (const [id, ent] of this.entities) {
          if (id.startsWith('__')) continue;
          ent.pos = [deckPos[0], deckPos[1] + 0.06, deckPos[2]];
          ent.rotY = 0;
          ent.rotZ = 0;
          this.flights.push({
            id,
            from: [...deckPos],
            arcHeight: 1.15,
            delay: idx * 0.045,
            elapsed: 0,
            duration: 0.55,
            spinY: Math.PI * 0.9
          });
          idx += 1;
        }
        return;
      }

      if (fx.type === 'DRAW_DECK') {
        const entId = fx.actorId === this.youId ? `__drawn_${fx.cardId}` : `__opp_hold_${fx.actorId}`;
        const ent = this.entities.get(entId);
        if (ent) {
          ent.pos = [...deckPos];
          this.flights.push({ id: entId, from: [...deckPos], arcHeight: 1.05, delay: 0, elapsed: 0, duration: 0.64, spinY: 0.35 });
        }
        return;
      }

      if (fx.type === 'DRAW_DISCARD') {
        const entId = fx.actorId === this.youId ? `__drawn_${fx.cardId}` : `__opp_hold_${fx.actorId}`;
        const ent = this.entities.get(entId);
        if (ent) {
          ent.pos = [...discPos];
          this.flights.push({ id: entId, from: [...discPos], arcHeight: 1.05, delay: 0, elapsed: 0, duration: 0.64, spinY: -0.28 });
        }
        return;
      }

      if (fx.type === 'SWAP_DISCARD') {
        const inEnt = this.entities.get(fx.inCardId);
        const actorSlotPos = Number.isInteger(fx.cardIndex) ? this.getPlayerSlotWorldPos(fx.actorId, fx.cardIndex) : this.getSeatWorldPos(fx.actorId);
        const inFrom = fx.actorId === this.youId ? [-0.86, 1.72, 1.55] : [actorSlotPos[0], 1.15, actorSlotPos[2]];
        if (inEnt) {
          inEnt.pos = [...inFrom];
          this.flights.push({ id: fx.inCardId, from: [...inFrom], arcHeight: 0.92, delay: 0, elapsed: 0, duration: 0.80, spinY: 0.22 });
        }
        const discEntId = `__disc_${fx.outCardId}`;
        const discEnt = this.entities.get(discEntId);
        if (discEnt) {
          const fromPos = fx.actorId === this.youId ? [0.86, 1.72, 1.55] : actorSlotPos;
          discEnt.pos = [...fromPos];
          this.flights.push({ id: discEntId, from: [...fromPos], arcHeight: 1.25, delay: 0.14, elapsed: 0, duration: 0.82, spinY: Math.PI * 0.85 });
        }
        return;
      }

      if (fx.type === 'CROSS_SWAP') {
        const fromA = Number.isInteger(fx.ownIndex) ? this.getPlayerSlotWorldPos(fx.actorId, fx.ownIndex) : this.getSeatWorldPos(fx.actorId);
        const fromB = Number.isInteger(fx.targetIndex) ? this.getPlayerSlotWorldPos(fx.targetId, fx.targetIndex) : this.getSeatWorldPos(fx.targetId);
        if (fx.aId) {
          const aEnt = this.entities.get(fx.aId);
          if (aEnt) {
            const originA = (aEnt.pos && (Math.abs(aEnt.pos[0] - fromA[0]) + Math.abs(aEnt.pos[2] - fromA[2]) < 3.5)) ? [...aEnt.pos] : [...fromA];
            aEnt.pos = [...originA];
            this.flights.push({ id: fx.aId, from: [...originA], arcHeight: 1.45, delay: 0, elapsed: 0, duration: 0.94, spinY: 0.55 });
          }
        }
        if (fx.bId) {
          const bEnt = this.entities.get(fx.bId);
          if (bEnt) {
            const originB = (bEnt.pos && (Math.abs(bEnt.pos[0] - fromB[0]) + Math.abs(bEnt.pos[2] - fromB[2]) < 3.5)) ? [...bEnt.pos] : [...fromB];
            bEnt.pos = [...originB];
            this.flights.push({ id: fx.bId, from: [...originB], arcHeight: 1.45, delay: 0.08, elapsed: 0, duration: 0.94, spinY: -0.55 });
          }
        }
        return;
      }

      if (fx.type === 'GIVE_CARD' && fx.cardId) {
        const actorPos = this.getSeatWorldPos(fx.actorId);
        const ent = this.entities.get(fx.cardId);
        if (ent) {
          ent.pos = [...actorPos];
          this.flights.push({ id: fx.cardId, from: [...actorPos], arcHeight: 1.35, delay: 0, elapsed: 0, duration: 0.82, spinY: 0.65 });
        }
        return;
      }

      if (fx.type === 'DISCARD_DRAWN' || fx.type === 'DISCARD_ACTION') {
        const discEntId = `__disc_${fx.cardId}`;
        const discEnt = this.entities.get(discEntId);
        const from = fx.actorId === this.youId ? [0, 1.56, 0.95] : this.getSeatWorldPos(fx.actorId);
        if (discEnt) {
          discEnt.pos = [...from];
          this.flights.push({ id: discEntId, from: [...from], arcHeight: 1.15, delay: 0, elapsed: 0, duration: 0.72, spinY: 0.42 });
        }
        return;
      }

      if (fx.type === 'BASRA_HIT') {
        const discEntId = `__disc_${fx.cardId}`;
        const discEnt = this.entities.get(discEntId);
        const from = this.getSeatWorldPos(fx.actorId);
        if (discEnt) {
          discEnt.pos = [...from];
          this.flights.push({ id: discEntId, from: [...from], arcHeight: 1.50, delay: 0, elapsed: 0, duration: 0.64, spinY: Math.PI * 1.4 });
        }
        this.spawnBurst([0.84, 0.14, -0.05], [1.0, 0.84, 0.25], 28);
        this.rings.push({ pos: [0.84, 0.04, -0.05], color: [1.0, 0.84, 0.25], age: 0, duration: 0.72, maxScale: 2.2 });
        this.camShake = 0.22;
        if (this.callbacks.onCallout) this.callbacks.onCallout(discPos, '💥 بصرة!', false);
        return;
      }

      if (fx.type === 'PENALTY') {
        const seatPos = this.getSeatWorldPos(fx.targetId);
        if (fx.cardId) {
          const ent = this.entities.get(fx.cardId);
          if (ent) {
            ent.pos = [...deckPos];
            this.flights.push({ id: fx.cardId, from: [...deckPos], arcHeight: 1.50, delay: 0, elapsed: 0, duration: 0.76, spinY: Math.PI });
          }
        }
        this.spawnBurst(seatPos, [1.0, 0.25, 0.25], 20);
        this.rings.push({ pos: [seatPos[0], 0.04, seatPos[2]], color: [1.0, 0.22, 0.22], age: 0, duration: 0.75, maxScale: 2.0 });
        this.camShake = 0.26;
        if (this.callbacks.onCallout) this.callbacks.onCallout(seatPos, '⚠️ +1 عقوبة!', true);
        return;
      }

      if (fx.type === 'CALL_SKREW') {
        const seatPos = this.getSeatWorldPos(fx.actorId);
        this.spawnBurst(seatPos, [1.0, 0.35, 0.15], 30);
        this.rings.push({ pos: [0, 0.04, 0], color: [1.0, 0.22, 0.22], age: 0, duration: 0.9, maxScale: 5.5 });
        this.camShake = 0.34;
        if (this.callbacks.onCallout) this.callbacks.onCallout(seatPos, fx.forced ? '🥁 سكرو إجباري!' : '🔥 سكرو!', true);
        return;
      }

      if (fx.type === 'CANNON') {
        const aPos = fx.actorId ? this.getSeatWorldPos(fx.actorId) : [0, 0.4, 0];
        const tPos = this.getSeatWorldPos(fx.targetId);
        this.projectiles.push({
          from: [aPos[0], 0.45, aPos[2]],
          to: [tPos[0], 0.25, tPos[2]],
          age: 0,
          duration: 0.48
        });
        this.spawnBurst(tPos, [1.0, 0.55, 0.15], 38);
        this.rings.push({ pos: [tPos[0], 0.04, tPos[2]], color: [1.0, 0.4, 0.15], age: 0, duration: 0.90, maxScale: 2.8 });
        this.camShake = 0.42;
        if (this.callbacks.onCallout) this.callbacks.onCallout(tPos, '💣 المدفع!', true);
        return;
      }

      if (fx.type === 'SERVE_DRINK' || fx.type === 'SIP_DRINK') {
        const pid = fx.playerId || fx.actorId;
        if (pid) this.sipTimers.set(pid, 1.0);
        const sPos = this.getSeatWorldPos(pid);
        if (this.callbacks.onCallout) {
          this.callbacks.onCallout(sPos, fx.type === 'SERVE_DRINK' ? `☕ ${fx.drinkName || 'مشروب'}` : '🥤 صحة!', false);
        }
        return;
      }

      if (fx.type === 'SERVE_SMOKE') {
        const sPos = this.getSeatWorldPos(fx.actorId);
        if (this.callbacks.onCallout) {
          this.callbacks.onCallout(sPos, fx.smokeKind === 'cigarette' ? '🚬 طفاية وسجاير' : `💨 ${fx.smokeName || 'شيشة'}`, false);
        }
        return;
      }

      if (fx.type === 'PUFF_SHISHA' || fx.type === 'PUFF_CIG') {
        const pid = fx.actorId;
        if (pid) {
          this.smokeTimers.set(pid, { t: 0, duration: fx.type === 'PUFF_SHISHA' ? 2.8 : 2.3, kind: fx.type === 'PUFF_CIG' ? 'cigarette' : 'shisha', exhaled: false });
        }
        if (pid === this.youId && this.callbacks.onCallout) {
          this.callbacks.onCallout([0, 1.8, 3.6], fx.type === 'PUFF_CIG' ? '🚬 نفس سيجارة...' : '💨 كركرة الشيشة...', false);
        }
        return;
      }

      if (fx.type === 'MESAHARATY_START') {
        this.rings.push({ pos: [0, 0.04, 0], color: [0.98, 0.78, 0.25], age: 0, duration: 0.95, maxScale: 5.2 });
        if (this.callbacks.onCallout) this.callbacks.onCallout([0, 0.5, 0], '🥁 المسحراتي! دور على الحرامي', true);
        return;
      }

      if (fx.type === 'MESAHARATY_CANCELLED') {
        const actorPos = this.getSeatWorldPos(fx.actorId);
        this.spawnBurst(actorPos, [0.22, 0.9, 0.45], 28);
        this.rings.push({ pos: [0.84, 0.04, -0.05], color: [0.22, 0.9, 0.45], age: 0, duration: 0.8, maxScale: 2.4 });
        if (this.callbacks.onCallout) this.callbacks.onCallout(actorPos, '🕵️ الحرامي أوقف السكرو!', false);
      }
    }

    spawnBurst(origin, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 2.8;
        this.particles.push({
          pos: [origin[0], origin[1] + 0.15, origin[2]],
          vel: [Math.cos(ang) * spd, 2.2 + Math.random() * 2.8, Math.sin(ang) * spd],
          color,
          age: 0,
          life: 0.55 + Math.random() * 0.45,
          size: 0.06 + Math.random() * 0.06
        });
      }
    }

    // --- 3D Raycast Hit Testing ---
    hitTest(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);

      const near = Mat4.transformPoint(this.invVpMat, [ndcX, ndcY, -1]);
      const far = Mat4.transformPoint(this.invVpMat, [ndcX, ndcY, 1]);
      let dx = far[0] - near[0], dy = far[1] - near[1], dz = far[2] - near[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len; dy /= len; dz /= len;

      let best = null;
      let bestDist = Infinity;

      for (const [, ent] of this.entities) {
        if (!ent.target || !ent.target.interactive) continue;
        const m = Mat4.fromTRS(ent.pos, ent.rotX, ent.rotY, ent.rotZ, ent.scale, ent.scale, ent.scale);
        const inv = Mat4.invert(m);
        if (!inv) continue;

        const ro = Mat4.transformPoint(inv, near);
        const rd = Mat4.transformDir(inv, [dx, dy, dz]);

        if (Math.abs(rd[1]) < 1e-5) continue;
        const t = -ro[1] / rd[1];
        if (t <= 0) continue;

        const hx = ro[0] + rd[0] * t;
        const hz = ro[2] + rd[2] * t;
        if (Math.abs(hx) <= 0.49 && Math.abs(hz) <= 0.71) {
          const wp = Mat4.transformPoint(m, [hx, 0, hz]);
          const dist = Math.hypot(wp[0] - near[0], wp[1] - near[1], wp[2] - near[2]);
          if (dist < bestDist) {
            bestDist = dist;
            best = {
              hitId: ent.id,
              selectable: !!ent.target.selectable,
              ...ent.target.hitAction
            };
          }
        }
      }

      return best;
    }

    hitTestCup(clientX, clientY) {
      if (!this.cupHits || this.cupHits.length === 0) return null;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
      const near = Mat4.transformPoint(this.invVpMat, [ndcX, ndcY, -1]);
      const far = Mat4.transformPoint(this.invVpMat, [ndcX, ndcY, 1]);
      let dx = far[0] - near[0], dy = far[1] - near[1], dz = far[2] - near[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      dx /= len; dy /= len; dz /= len;

      for (const sm of this.smokeHits) {
        const vx = sm.pos[0] - near[0], vy = sm.pos[1] - near[1], vz = sm.pos[2] - near[2];
        const t = vx * dx + vy * dy + vz * dz;
        if (t <= 0) continue;
        const cx = near[0] + dx * t - sm.pos[0];
        const cy = near[1] + dy * t - sm.pos[1];
        const cz = near[2] + dz * t - sm.pos[2];
        if (Math.hypot(cx, cy, cz) <= 0.42) {
          return { kind: 'PUFF_SMOKE', hitId: '__self_smoke', selectable: true };
        }
      }
      for (const cup of this.cupHits) {
        const vx = cup.pos[0] - near[0], vy = cup.pos[1] - near[1], vz = cup.pos[2] - near[2];
        const t = vx * dx + vy * dy + vz * dz;
        if (t <= 0) continue;
        const cx = near[0] + dx * t - cup.pos[0];
        const cy = near[1] + dy * t - cup.pos[1];
        const cz = near[2] + dz * t - cup.pos[2];
        if (Math.hypot(cx, cy, cz) <= 0.36) {
          return { kind: 'SIP_DRINK', hitId: '__self_drink', selectable: true };
        }
      }
      return null;
    }

    // --- Frame Update & Rendering ---
    startLoop() {
      this.update(0.016);
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
        this.lastFrameTs = now;
        this.time += dt;
        try {
          this.update(dt);
          this.render();
        } catch (err) {
          console.error('Skrew 3D frame error:', err);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    update(dt) {
      // Ensure canvas has valid dimensions before rendering
      if (!this.canvas.clientWidth || !this.canvas.clientHeight) {
        return; // Canvas not visible yet, skip frame
      }
      
      const qCfg = this.qualityCfg || this.getQualityConfig('high');
      const dpr = Math.min(qCfg.dprCap, window.devicePixelRatio || 1);
      const cw = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
      const ch = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
      if (this.canvas.width !== cw || this.canvas.height !== ch) {
        this.canvas.width = cw;
        this.canvas.height = ch;
        this.cachedRect = this.canvas.getBoundingClientRect();
      } else if (++this.rectFrameAge >= 30) {
        this.rectFrameAge = 0;
        this.cachedRect = this.canvas.getBoundingClientRect();
      }

      const aspect = cw / ch;
      const isCompactMobile = ch <= 540 || cw <= 920;
      const mobileZoom = aspect < 1.0
        ? 1.0 / Math.max(0.54, aspect * 0.92)
        : (isCompactMobile ? 1.16 : 1.0);

      this.camParallax[0] = damp(this.camParallax[0], this.mouseNDC[0] * 0.24, 5, dt);
      this.camParallax[1] = damp(this.camParallax[1], this.mouseNDC[1] * 0.14, 5, dt);
      this.camShake = Math.max(0, this.camShake - dt * 0.85);
      const shakeX = (Math.random() - 0.5) * this.camShake * 0.24;
      const shakeY = (Math.random() - 0.5) * this.camShake * 0.18;

      let baseEye, baseTarget;
      if (this.cameraMode === 'overhead') {
        baseEye = [0, 12.8 * mobileZoom * this.zoomScale, 3.8 * mobileZoom * this.zoomScale];
        baseTarget = [0, 0, 0.15];
      } else if (this.cameraMode === 'room') {
        baseEye = [0, 5.1 * mobileZoom * this.zoomScale, 11.2 * mobileZoom * this.zoomScale];
        baseTarget = [0, 0.55, 0.0];
      } else {
        baseEye = [0, 6.7 * mobileZoom * this.zoomScale, 9.0 * mobileZoom * this.zoomScale];
        baseTarget = [0, 0.08, 0.92];
      }

      this.camEye[0] = damp(this.camEye[0], baseEye[0] + this.camParallax[0], 5.5, dt) + shakeX;
      this.camEye[1] = damp(this.camEye[1], baseEye[1] + this.camParallax[1], 5.5, dt) + shakeY;
      this.camEye[2] = damp(this.camEye[2], baseEye[2], 5.5, dt);
      this.camTarget[1] = damp(this.camTarget[1], baseTarget[1], 5.5, dt);
      this.camTarget[2] = damp(this.camTarget[2], baseTarget[2], 5.5, dt);

      const fovDeg = isCompactMobile ? 49 : 44;
      const proj = Mat4.perspective((fovDeg * Math.PI) / 180, aspect, 0.4, 90);
      const view = Mat4.lookAt(this.camEye, this.camTarget, [0, 1, 0]);
      this.vpMat = Mat4.multiply(proj, view);
      this.invVpMat = Mat4.invert(this.vpMat) || Mat4.create();

      const activeFlights = new Map();
      for (let i = this.flights.length - 1; i >= 0; i--) {
        const f = this.flights[i];
        f.elapsed += dt;
        if (f.elapsed >= f.delay + f.duration) {
          // Trigger realistic paper slap bounce when card lands on felt or pile!
          const landed = this.entities.get(f.id);
          if (landed) {
            landed.landSlap = 0.65;
            landed.bendXVel -= 0.45 * (this.qualityCfg?.flexScale ?? 1.0);
            if (f.id.startsWith('__disc_')) {
              this.rings.push({ pos: [landed.pos[0], 0.015, landed.pos[2]], color: [0.95, 0.88, 0.72], age: 0, duration: 0.36, maxScale: 1.05 });
            }
          }
          this.flights.splice(i, 1);
        } else {
          activeFlights.set(f.id, f);
        }
      }

      // Advance cannon projectile arcs
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        const p = Math.min(1, pr.age / pr.duration);
        const px = pr.from[0] + (pr.to[0] - pr.from[0]) * p;
        const pz = pr.from[2] + (pr.to[2] - pr.from[2]) * p;
        const py = pr.from[1] + (pr.to[1] - pr.from[1]) * p + Math.sin(p * Math.PI) * 2.1;
        this.particles.push({
          pos: [px, py, pz],
          vel: [(Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6],
          color: [1.0, 0.68, 0.18],
          age: 0,
          life: 0.25 + Math.random() * 0.14,
          size: 0.08
        });
        if (pr.age >= pr.duration) this.projectiles.splice(i, 1);
      }

      for (const [id, ent] of this.entities) {
        const t = ent.target;
        const isHovered = this.hoveredId === id && t.selectable;
        const hoverLift = isHovered ? 0.26 : 0;
        const hoverScale = isHovered ? t.scale * 1.075 : t.scale;

        if (!ent.prevPos) {
          ent.prevPos = [ent.pos[0], ent.pos[1], ent.pos[2]];
          ent.vel = [0, 0, 0];
        }
        const prevX = ent.pos[0], prevY = ent.pos[1], prevZ = ent.pos[2];
        const prevRotZ = ent.rotZ;

        const flexScale = this.qualityCfg ? this.qualityCfg.flexScale : 1.0;
        let targetBendX = (ent.memCurl || 0) * flexScale;
        let targetBendZ = -(ent.memCurl || 0) * 0.4 * flexScale;
        let targetTwist = 0;
        let targetPeel = isHovered ? 0.032 * flexScale : 0;
        let targetFlutter = 0;

        const flight = activeFlights.get(id);
        if (flight) {
          if (flight.elapsed < flight.delay) {
            ent.pos[0] = flight.from[0];
            ent.pos[1] = flight.from[1];
            ent.pos[2] = flight.from[2];
          } else {
            const p = Math.min(1, (flight.elapsed - flight.delay) / flight.duration);
            const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
            const sinArc = Math.sin(p * Math.PI);
            ent.pos[0] = flight.from[0] + (t.pos[0] - flight.from[0]) * ease;
            ent.pos[2] = flight.from[2] + (t.pos[2] - flight.from[2]) * ease;
            const arc = sinArc * flight.arcHeight;
            ent.pos[1] = flight.from[1] + (t.pos[1] - flight.from[1]) * ease + arc;
            ent.rotY = t.rotY + sinArc * flight.spinY;
            // Crisp cardstock pitch & slight aerodynamic bow during snap flight
            ent.rotX = damp(ent.rotX, t.rotX - sinArc * 0.24, 9.2, dt);
            ent.rotZ = damp(ent.rotZ, t.rotZ, 7.6, dt);

            targetBendX = -sinArc * 0.048 * flexScale;
            targetBendZ = sinArc * 0.022 * flexScale;
            targetTwist = Math.sin(p * Math.PI * 2) * 0.022 * flexScale * (flight.spinY >= 0 ? 1 : -1);
            targetFlutter = sinArc * 0.0065 * flexScale;
          }
        } else {
          ent.pos[0] = damp(ent.pos[0], t.pos[0], 7.0, dt);
          ent.pos[2] = damp(ent.pos[2], t.pos[2], 7.0, dt);
          ent.rotX = damp(ent.rotX, t.rotX + (isHovered ? 0.17 : 0), 7.8, dt);
          ent.rotY = dampAngle(ent.rotY, t.rotY, 7.2, dt);
          ent.rotZ = damp(ent.rotZ, t.rotZ, 6.4, dt);

          const flipBump = Math.abs(Math.sin(ent.rotZ)) * 0.50;
          const slapLift = (ent.landSlap || 0) * Math.sin((1 - (ent.landSlap || 0)) * Math.PI * 2.5) * 0.018;
          ent.pos[1] = damp(ent.pos[1], t.pos[1] + hoverLift + flipBump, 7.2, dt) + Math.max(0, slapLift);

          // Very subtle crisp bow on stiff laminated playing card mid-flip
          const flipFlex = Math.abs(Math.sin(ent.rotZ));
          const rotZSpeed = Math.abs(ent.rotZ - prevRotZ) / Math.max(0.001, dt);
          if (flipFlex > 0.06) {
            targetBendZ += flipFlex * 0.038 * flexScale;
            targetTwist += Math.sin(ent.rotZ) * 0.014 * flexScale;
            targetFlutter += Math.min(0.005, rotZSpeed * 0.0008) * flexScale;
          }
          if (isHovered) {
            targetBendX += 0.014 * flexScale;
          }
        }

        // Subtle air-resistance bow proportional to speed (never floppy)
        const vx = (ent.pos[0] - prevX) / Math.max(0.001, dt);
        const vy = (ent.pos[1] - prevY) / Math.max(0.001, dt);
        const vz = (ent.pos[2] - prevZ) / Math.max(0.001, dt);
        const speed = Math.hypot(vx, vy, vz);
        targetBendX += Math.max(-0.035, Math.min(0.035, -vy * 0.0055)) * flexScale;
        targetFlutter = Math.max(targetFlutter, Math.min(0.006, speed * 0.0009) * flexScale);

        // Stiff snappy spring physics matching 310gsm playing cardstock
        const stiffness = 240.0;
        const damping = 26.0;
        ent.bendXVel = (ent.bendXVel || 0) + ((targetBendX - (ent.bendX || 0)) * stiffness - (ent.bendXVel || 0) * damping) * dt;
        ent.bendX = Math.max(-0.068, Math.min(0.068, (ent.bendX || 0) + ent.bendXVel * dt));
        ent.bendZVel = (ent.bendZVel || 0) + ((targetBendZ - (ent.bendZ || 0)) * stiffness - (ent.bendZVel || 0) * damping) * dt;
        ent.bendZ = Math.max(-0.055, Math.min(0.055, (ent.bendZ || 0) + ent.bendZVel * dt));
        ent.twist = damp(ent.twist || 0, targetTwist, 16.0, dt);
        ent.peel = damp(ent.peel || 0, targetPeel, 15.0, dt);
        ent.flutter = damp(ent.flutter || 0, targetFlutter, 14.0, dt);
        ent.flutterPhase = (ent.flutterPhase || 0) + dt * (11.0 + speed * 2.0);
        if (ent.landSlap > 0) ent.landSlap = Math.max(0, ent.landSlap - dt * 5.2);

        ent.scale = damp(ent.scale, hoverScale, 8.0, dt);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.age += dt;
        if (pt.age >= pt.life) {
          this.particles.splice(i, 1);
          continue;
        }
        pt.vel[1] -= 9.5 * dt;
        pt.pos[0] += pt.vel[0] * dt;
        pt.pos[1] = Math.max(0.03, pt.pos[1] + pt.vel[1] * dt);
        pt.pos[2] += pt.vel[2] * dt;
      }

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.age += dt;
        if (rg.age >= rg.duration) this.rings.splice(i, 1);
      }

      for (const [pid, rem] of this.sipTimers) {
        const next = rem - dt * 1.15;
        if (next <= 0) this.sipTimers.delete(pid);
        else this.sipTimers.set(pid, next);
      }

      for (const [pid, sm] of this.smokeTimers) {
        sm.t += dt;
        const pNorm = sm.t / sm.duration;
        if (!sm.exhaled && pNorm >= 0.48) {
          sm.exhaled = true;
          const isSelf = pid === this.youId;
          const m = this.getCameraMouthBasis();
          const baseOrigin = isSelf ? m.mouthPos : this.getSeatWorldPos(pid);
          const count = sm.kind === 'shisha' ? 24 : 14;
          for (let i = 0; i < count; i++) {
            this.smokePlumes.push({
              pos: [
                baseOrigin[0] + (Math.random() - 0.5) * 0.16,
                baseOrigin[1] + (Math.random() - 0.5) * 0.08,
                baseOrigin[2] + (Math.random() - 0.5) * 0.16
              ],
              vel: isSelf
                ? [
                    m.fwd[0] * (1.2 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.45,
                    m.fwd[1] * (1.2 + Math.random() * 0.7) + 0.35 + Math.random() * 0.35,
                    m.fwd[2] * (1.2 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.45
                  ]
                : [(Math.random() - 0.5) * 0.55, 0.42 + Math.random() * 0.45, (Math.random() - 0.5) * 0.55],
              age: 0,
              life: 1.75 + Math.random() * 0.95,
              size: (sm.kind === 'shisha' ? 0.28 : 0.16) + Math.random() * 0.20,
              maxAlpha: sm.kind === 'shisha' ? 0.44 : 0.32
            });
          }
        }
        if (sm.t >= sm.duration) this.smokeTimers.delete(pid);
      }

      for (let i = this.smokePlumes.length - 1; i >= 0; i--) {
        const sp = this.smokePlumes[i];
        sp.age += dt;
        if (sp.age >= sp.life) {
          this.smokePlumes.splice(i, 1);
          continue;
        }
        sp.pos[0] += (sp.vel[0] + Math.sin(this.time * 2.2 + i) * 0.18) * dt;
        sp.pos[1] += sp.vel[1] * dt;
        sp.pos[2] += sp.vel[2] * dt;
        sp.size += dt * 0.48;
      }
    }

    render() {
      if (this.useWebGL) {
        this.renderWebGL();
      } else {
        this.renderFallback2D();
      }
      if (this.callbacks.onFrame) {
        this.callbacks.onFrame();
      }
    }

    getCameraMouthBasis() {
      let fx = this.camTarget[0] - this.camEye[0];
      let fy = this.camTarget[1] - this.camEye[1];
      let fz = this.camTarget[2] - this.camEye[2];
      const fl = Math.hypot(fx, fy, fz) || 1;
      fx /= fl; fy /= fl; fz /= fl;
      // right = normalize(cross(fwd, [0,1,0])) = [-fz, 0, fx] normalized
      let rx = -fz, ry = 0, rz = fx;
      const rl = Math.hypot(rx, rz) || 1;
      rx /= rl; rz /= rl;
      // up = cross(right, fwd)
      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;
      const dist = 2.55;
      const drop = -0.82;
      return {
        fwd: [fx, fy, fz],
        right: [rx, ry, rz],
        up: [ux, uy, uz],
        mouthPos: [
          this.camEye[0] + fx * dist + ux * drop + rx * 0.04,
          this.camEye[1] + fy * dist + uy * drop + ry * 0.04,
          this.camEye[2] + fz * dist + uz * drop + rz * 0.04
        ],
        offFramePos: [
          this.camEye[0] + fx * dist + ux * -1.45 + rx * 2.15,
          this.camEye[1] + fy * dist + uy * -1.45 + ry * 2.15,
          this.camEye[2] + fz * dist + uz * -1.45 + rz * 2.15
        ]
      };
    }

    getVenueIndex() {
      const v = this.gameState && this.gameState.settings ? this.gameState.settings.venue : 'ahwa';
      if (v === 'cafe') return 1.0;
      if (v === 'room') return 2.0;
      return 0.0;
    }

    renderWebGL() {
      const gl = this.gl;
      const qCfg = this.qualityCfg || this.getQualityConfig('high');
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      const venueIdx = this.getVenueIndex();

      gl.clearColor(venueIdx < 0.5 ? 0.05 : 0.02, 0.035, venueIdx < 0.5 ? 0.03 : 0.11, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);

      // 1. Draw Living 3D Venue + Tabletop (no chairs, no fake chandelier)
      gl.useProgram(this.worldProg);
      const { uVP, uModel, uCamPos: uCam, uTime, uVenue, uMode, uSkrewPulse, uActiveAngle: uActiveAng, uHasActive, uUrgency } = this.worldLoc.u;

      gl.uniformMatrix4fv(uVP, false, this.vpMat);
      gl.uniform3fv(uCam, this.camEye);
      gl.uniform1f(uTime, this.time);
      gl.uniform1f(uVenue, venueIdx);

      const st = this.gameState;
      const skrewActive = st && (st.skrewCallerId || st.phase === 'MESAHARATY_CHALLENGE') ? 1.0 : 0.0;
      const turnLeftMs = st && st.turnExpiresAt ? Math.max(0, st.turnExpiresAt - Date.now()) : 99999;
      const urgency = st && ['TURN_START', 'DRAWN_DECISION', 'DRAWN_SWAP_REVEAL', 'ACTION_PENDING'].includes(st.phase) && turnLeftMs < 5500
        ? Math.min(1.0, (5500 - turnLeftMs) / 5500)
        : (st && st.phase === 'MESAHARATY_CHALLENGE' ? 0.85 : 0.0);
      let activeAngle = 0;
      let hasActive = 0;
      if (st && st.activePlayerId && !['INITIAL_PEEK', 'MULTIPLIER_VOTE', 'ROUND_END', 'MATCH_END'].includes(st.phase)) {
        const players = st.players;
        const youIdx = Math.max(0, players.findIndex((p) => p.id === this.youId));
        const actIdx = players.findIndex((p) => p.id === st.activePlayerId);
        if (actIdx >= 0) {
          const rel = (actIdx - youIdx + players.length) % players.length;
          activeAngle = Math.PI / 2 + (rel / players.length) * Math.PI * 2;
          hasActive = 1.0;
        }
      }
      gl.uniform1f(uSkrewPulse, skrewActive);
      gl.uniform1f(uActiveAng, activeAngle);
      gl.uniform1f(uHasActive, hasActive);
      gl.uniform1f(uUrgency, urgency);

      let boundWorldMesh = null;
      const drawWorld = (mesh, mode, pos, rx, ry, rz, sx, sy, sz) => {
        const mat = pos ? Mat4.fromTRSTo(this._matTmp, pos, rx || 0, ry || 0, rz || 0, sx ?? 1, sy ?? 1, sz ?? 1) : this._matId;
        gl.uniformMatrix4fv(uModel, false, mat);
        gl.uniform1f(uMode, mode);
        if (boundWorldMesh !== mesh) {
          this.bindMeshAttributes(this.worldLoc, mesh);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
          boundWorldMesh = mesh;
        }
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
      };

      // Floor, Rug (in Room/Cafe), Walls
      drawWorld(this.floorMesh, 3.0);
      if (venueIdx >= 1.5) {
        drawWorld(this.rugMesh, 4.0);
      }
      drawWorld(this.wallMesh, 5.0);

      // Table Pedestal Base
      drawWorld(this.pedestalColMesh, 1.0, [0, -1.12, 0]);
      drawWorld(this.pedestalCapMesh, 1.0, [0, -0.22, 0]);
      drawWorld(this.pedestalFootMesh, 1.0, [0, -2.1, 0]);
      drawWorld(this.pedestalFootMesh, 1.0, [0, -2.1, 0], 0, Math.PI / 2, 0);
      drawWorld(this.pedestalColMesh, 2.0, [0, -1.96, 0], 0, 0, 0, 1.25, 0.12, 1.25);

      // Venue-specific Living 3D Environment Props (fast, low draw-call count + proportional scale)
      const drawChair = (cx, cyBottom, cz, yaw, hasFabricSeat) => {
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const seatY = cyBottom + 1.25;
        drawWorld(this.chairPedestalMesh, 1.0, [cx, cyBottom + 0.625, cz]);
        drawWorld(this.chairSeatMesh, hasFabricSeat ? 9.0 : 1.0, [cx, seatY + 0.08, cz], 0, yaw, 0);
        drawWorld(this.chairBackMesh, hasFabricSeat ? 9.0 : 1.0, [cx - s * 0.86, seatY + 0.92, cz - c * 0.86], 0, yaw, 0);
      };

      const drawCafeSet = (tx, tz, propStyle) => {
        drawWorld(this.sideTableLegMesh, 2.0, [tx, -2.25 + 1.025, tz]);
        drawWorld(this.sideTableTopMesh, venueIdx < 0.5 ? 2.0 : 1.0, [tx, -0.13, tz]);
        drawChair(tx - 2.45, -2.25, tz + 0.35, 1.40, venueIdx >= 0.5);
        drawChair(tx + 2.45, -2.25, tz - 0.35, -1.72, venueIdx >= 0.5);
        if (propStyle === 'ahwa') {
          drawWorld(this.tavlaBoxMesh, 1.0, [tx + 0.25, 0.0, tz + 0.22], 0, 0.25, 0);
          drawWorld(this.dominoMesh, 7.0, [tx - 0.55, -0.02, tz - 0.35], 0, 0.45, 0);
          drawWorld(this.trayMesh, 2.0, [tx - 0.58, -0.03, tz + 0.36], 0, 0, 0, 0.72, 1, 0.72);
          drawWorld(this.cupMesh, 6.0, [tx - 0.58, 0.20, tz + 0.36], 0, 0, 0, 0.9, 0.9, 0.9);
        } else if (propStyle === 'cafe') {
          drawWorld(this.saucerMesh, 7.0, [tx - 0.45, -0.04, tz + 0.2]);
          drawWorld(this.cupMesh, 7.0, [tx - 0.45, 0.19, tz + 0.2]);
        }
      };

      const drawShisha = (sx, sz, hoseDir) => {
        drawWorld(this.shishaBaseMesh, 7.0, [sx, -2.25 + 0.46, sz]);
        drawWorld(this.shishaStemMesh, 2.0, [sx, -1.33 + 0.875, sz]);
        drawWorld(this.saucerMesh, 2.0, [sx, 0.16, sz], 0, 0, 0, 1.5, 1, 1.5);
        drawWorld(this.shishaHeadMesh, 9.0, [sx, 0.57, sz]);
        drawWorld(this.shishaEmberMesh, 6.0, [sx, 0.76, sz]);
        drawWorld(this.shishaHoseMesh, 9.0, [sx + hoseDir * 0.95, -0.45, sz], 0, 0, hoseDir * 1.18);
      };

      const drawSpeakers = (lx, rx, y, z, rotOffset, scale) => {
        [lx, rx].forEach((sx, i) => {
          const ry = i === 0 ? rotOffset : -rotOffset;
          drawWorld(this.speakerBoxMesh, venueIdx < 0.5 ? 1.0 : 9.0, [sx, y, z], 0, ry, 0, scale, scale, scale);
          drawWorld(this.speakerConeMesh, 2.0, [sx + Math.sin(ry) * 0.42, y - 0.42 * scale, z + Math.cos(ry) * 0.42], Math.PI / 2, ry, 0, scale, 1, scale);
        });
      };

      if (venueIdx < 0.5) {
        drawCafeSet(-9.4, -5.8, 'ahwa');
        drawCafeSet(9.4, -5.6, 'ahwa');
        drawShisha(-6.7, -5.5, -1);
        drawShisha(6.7, -5.3, 1);
        drawWorld(this.furnitureBoxMesh, 1.0, [0, -1.55, -12.6], 0, 0, 0, 1.65, 1.05, 0.9);
        drawWorld(this.teaKettleMesh, 2.0, [-1.6, -0.46, -12.5], 0, 0, 0, 1.2, 1.2, 1.2);
        drawWorld(this.trayMesh, 2.0, [1.3, -0.78, -12.5], 0, 0, 0, 1.15, 1, 1.15);
        drawWorld(this.tvBoxMesh, 1.0, [0, 3.25, -14.12]);
        drawSpeakers(-3.95, 3.95, 3.25, -13.95, 0.14, 1.0);
        // Lively swaying brass Ramadan fanous lanterns around the baladi ahwa
        const lanCount = qCfg.dprCap <= 1.0 ? 4 : 8;
        for (let w = 0; w < lanCount; w++) {
          const wa = (w / lanCount) * Math.PI * 2 + Math.PI / 8;
          const sway = Math.sin(this.time * 1.9 + w * 1.3) * 0.11;
          const bobY = 2.75 + (w % 2) * 0.45 + Math.sin(this.time * 1.2 + w) * 0.05;
          drawWorld(this.lanternMesh, 6.0, [Math.cos(wa) * 13.8, bobY, Math.sin(wa) * 13.8], sway, 0, Math.cos(this.time * 1.5 + w) * 0.06);
        }
      } else if (venueIdx < 1.5) {
        drawWorld(this.furnitureBoxMesh, 1.0, [0, -1.50, -12.4], 0, 0, 0, 2.15, 1.12, 0.95);
        drawWorld(this.espressoMachineMesh, 2.0, [-2.2, -0.05, -12.3]);
        drawWorld(this.teaKettleMesh, 7.0, [0.2, -0.35, -12.3], 0, 0, 0, 0.95, 1.1, 0.95);
        drawCafeSet(-9.4, -5.8, 'cafe');
        drawCafeSet(9.4, -5.8, 'cafe');
        drawWorld(this.tvBoxMesh, 1.0, [0, 3.25, -14.12]);
        drawSpeakers(-3.95, 3.95, 3.25, -13.95, 0.14, 0.92);
        // Warm Edison pendant lights softly swaying above cafe side tables
        [-9.2, 9.2].forEach((lx, li) => {
          const sway = Math.sin(this.time * 1.3 + li * 2.1) * 0.05;
          drawWorld(this.lampPoleMesh, 2.0, [lx, 4.6, -5.8], sway, 0, 0, 0.45, 0.55, 0.45);
          drawWorld(this.lanternMesh, 6.0, [lx, 3.05, -5.8], sway, 0, 0, 1.15, 0.65, 1.15);
        });
      } else {
        drawWorld(this.furnitureBoxMesh, 9.0, [-7.2, -1.55, -8.8], 0, 0.45, 0, 1.75, 0.95, 1.25);
        drawWorld(this.furnitureBoxMesh, 9.0, [-7.7, -0.55, -9.6], 0, 0.45, 0, 1.75, 0.85, 0.38);
        drawWorld(this.pillowMesh, 6.0, [-8.4, -0.55, -8.3], 0.15, 0.72, 0.1);
        drawWorld(this.furnitureBoxMesh, 1.0, [0, -1.62, -13.0], 0, 0, 0, 1.85, 0.9, 0.8);
        drawWorld(this.tvBoxMesh, 1.0, [0, 3.25, -14.12], 0, 0, 0, 1.06, 1.06, 1);
        drawSpeakers(-4.2, 4.2, 3.15, -13.9, 0.16, 0.95);
        drawCafeSet(9.2, -5.6, 'none');
        drawWorld(this.snackBowlMesh, 6.0, [9.2, 0.08, -5.6]);
        drawWorld(this.sodaCanMesh, 7.0, [8.35, 0.16, -5.2]);
        drawWorld(this.lampPoleMesh, 2.0, [7.6, 0.35, -9.2]);
        drawWorld(this.lampShadeMesh, 6.0, [7.6, 2.9, -9.2]);
        drawWorld(this.clockFaceMesh, 7.0, [6.2, 3.4, -14.08], Math.PI / 2, 0, 0);
        drawWorld(this.clockHandMesh, 2.0, [6.2, 3.4, -13.96], 0, 0, -this.time * 0.45, 1, 1, 0.8);
      }

      // Tabletop (Felt, Brass Trim, Wood Rail)
      drawWorld(this.feltMesh, 0.0);
      drawWorld(this.brassMesh, 2.0);
      drawWorld(this.woodMesh, 1.0);

      // 2. Contact Shadows & Shockwaves
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(this.shadowProg);
      const { uVP: sVP, uModel: sModel, uColor: sColor, uMode: sMode, aPos: sPosLoc } = this.shadowLoc;
      gl.uniformMatrix4fv(sVP, false, this.vpMat);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
      gl.enableVertexAttribArray(sPosLoc);
      gl.vertexAttribPointer(sPosLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(sMode, 0.0);
      // Floor shadows for table pedestal & surrounding venue furniture
      const drawShadowAt = (x, y, z, rotY, sx, sz, alpha) => {
        Mat4.fromTRSTo(this._matTmp, [x, y, z], 0, rotY, 0, sx, 1, sz);
        gl.uniformMatrix4fv(sModel, false, this._matTmp);
        gl.uniform4f(sColor, 0, 0, 0, alpha);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
      };
      drawShadowAt(0, -2.22, 0, 0, 2.7, 2.7, 0.48);
      if (qCfg.steam && venueIdx < 1.5) {
        [-9.4, 9.4].forEach((tx, idx) => {
          const tz = idx === 0 ? -5.8 : -5.6;
          drawShadowAt(tx, -2.22, tz, 0, 2.2, 2.2, 0.40);
          drawShadowAt(tx - 2.45, -2.22, tz + 0.35, 0, 1.35, 1.35, 0.34);
          drawShadowAt(tx + 2.45, -2.22, tz - 0.35, 0, 1.35, 1.35, 0.34);
        });
        if (venueIdx < 0.5) {
          drawShadowAt(-6.7, -2.22, -5.5, 0, 0.72, 0.72, 0.36);
          drawShadowAt(6.7, -2.22, -5.3, 0, 0.72, 0.72, 0.36);
        }
      } else {
        drawShadowAt(9.2, -2.22, -5.6, 0, 2.2, 2.2, 0.40);
        drawShadowAt(-8.6, -2.22, -8.2, 0, 3.4, 2.2, 0.42);
      }
      drawShadowAt(0, -2.22, -12.6, 0, 3.6, 1.6, 0.42);

      if (st && st.deckCount > 1) {
        drawShadowAt(-0.80, 0.006, -0.09, 0.02, 0.54, 0.74, 0.48);
      }
      if (st && st.players && st.settings?.enableDrinks !== false) {
        const players = st.players;
        const youIdx = Math.max(0, players.findIndex((p) => p.id === this.youId));
        players.forEach((p, idx) => {
          const rel = (idx - youIdx + players.length) % players.length;
          const baseAng = Math.PI / 2 + (rel / players.length) * Math.PI * 2;
          const cupAng = baseAng + (rel === 0 ? -0.34 : 0.30);
          drawShadowAt(4.62 * Math.cos(cupAng) - 0.05, 0.006, 4.62 * Math.sin(cupAng) - 0.05, 0, 0.48, 0.48, 0.38);
          if (venueIdx < 0.5 && p.id === this.youId && p.smokeKind === 'cigarette') {
            const restAng = baseAng - 0.54;
            drawShadowAt(4.53 * Math.cos(restAng) - 0.04, 0.006, 4.53 * Math.sin(restAng) - 0.04, 0, 0.40, 0.40, 0.36);
          }
        });
      }
      for (const [, ent] of this.entities) {
        const h = Math.max(0, ent.pos[1]);
        const sx = (0.52 + h * 0.14) * ent.scale;
        const sz = (0.74 + h * 0.16) * ent.scale;
        const ox = -h * 0.10;
        const oz = -h * 0.12;
        const alpha = Math.max(0.14, 0.50 - h * 0.14);
        Mat4.fromTRSTo(this._matTmp, [ent.pos[0] + ox, 0.008, ent.pos[2] + oz], 0, ent.rotY, 0, sx, 1, sz);
        gl.uniformMatrix4fv(sModel, false, this._matTmp);
        gl.uniform4f(sColor, 0, 0, 0, alpha);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
      }

      gl.uniform1f(sMode, 1.0);
      for (const rg of this.rings) {
        const p = rg.age / rg.duration;
        const scale = 0.4 + p * rg.maxScale;
        const alpha = (1 - p) * 0.85;
        Mat4.fromTRSTo(this._matTmp, [rg.pos[0], 0.016, rg.pos[2]], 0, 0, 0, scale, 1, scale);
        gl.uniformMatrix4fv(sModel, false, this._matTmp);
        gl.uniform4f(sColor, rg.color[0], rg.color[1], rg.color[2], alpha);
        gl.drawArrays(gl.TRIANGLE_FAN, 0, 4);
      }

      // 3. Draw Solid Deck Stack Block + True Rounded 3D Cards (with bound state cache)
      gl.depthMask(true);
      gl.enable(gl.CULL_FACE);

      gl.useProgram(this.cardProg);
      const { uVP: cVP, uModel: cModel, uCamPos: cCam, uTime: cTime, uHighlight: cHighlight, uUseTex: cUseTex, uFoil: cFoil, uSolidColor: cSolid, uTex: cTex, uFlex: cFlex, uFlutter: cFlutter } = this.cardLoc.u;

      gl.uniform1i(cTex, 0);
      gl.uniformMatrix4fv(cVP, false, this.vpMat);
      gl.uniform3fv(cCam, this.camEye);
      gl.uniform1f(cTime, this.time);
      gl.uniform1f(cFoil, 0.0);
      gl.uniform4f(cFlex, 0, 0, 0, 0);
      gl.uniform2f(cFlutter, 0, 0);

      let boundCardMesh = null;
      let boundTex = null;
      const bindCardMesh = (mesh) => {
        if (boundCardMesh !== mesh) {
          this.bindMeshAttributes(this.cardLoc, mesh);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
          boundCardMesh = mesh;
        }
      };
      const bindCardTex = (tex) => {
        if (boundTex !== tex) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          boundTex = tex;
        }
      };

      // 1. Draw Solid Deck Stack Block + True Rounded 3D Cards (with bound state cache)
      if (st && st.deckCount > 1) {
        const layers = Math.min(qCfg.deckLayersCap, Math.max(2, Math.ceil(st.deckCount / 4)));
        const deckH = Math.min(0.32, Math.max(0.03, st.deckCount * 0.0065));
        const stepH = deckH / layers;
        gl.uniform1f(cHighlight, 0.0);
        gl.uniform1f(cUseTex, 0.0);
        for (let li = 0; li < layers; li++) {
          const ly = 0.005 + (li + 0.5) * stepH;
          const jRot = (((li * 7) % 5) - 2) * 0.009;
          const shade = li % 2 === 0 ? 0.30 : 0.22;
          gl.uniform4f(cSolid, shade, 0.035, 0.075, 1.0);
          Mat4.fromTRSTo(this._matTmp, [-0.74, ly, -0.05], 0, 0.02 + jRot, 0, 0.80, stepH * 0.92, 0.80);
          gl.uniformMatrix4fv(cModel, false, this._matTmp);
          bindCardMesh(this.deckBlockMesh);
          gl.drawElements(gl.TRIANGLES, this.deckBlockMesh.count, gl.UNSIGNED_SHORT, 0);
        }
      }

      const FOIL_KEYS = new Set(['ramadan_cannon', 'ramadan_khoshaf', 'ramadan_mesaharaty', 'minus_1', 'red_skrew', 'screwdriver', 'ala_kefak']);
      for (const [id, ent] of this.entities) {
        Mat4.fromTRSTo(this._matTmp, ent.pos, ent.rotX, ent.rotY, ent.rotZ, ent.scale, ent.scale, ent.scale);
        gl.uniformMatrix4fv(cModel, false, this._matTmp);
        gl.uniform4f(cFlex, ent.bendX || 0, ent.bendZ || 0, ent.twist || 0, ent.peel || 0);
        gl.uniform2f(cFlutter, ent.flutter || 0, ent.flutterPhase || 0);

        let hi = ent.target.highlight || 0;
        if (this.hoveredId === id && ent.target.selectable) hi = Math.max(hi, 1);
        gl.uniform1f(cHighlight, hi);
        const foilAmt = qCfg.foil && ent.card && FOIL_KEYS.has(ent.card.key) ? (ent.card.ramadan ? 1.0 : 0.65) : 0.0;

        const cosZ = Math.cos(ent.rotZ);
        if (ent.pos[1] > 0.05 || hi > 0) {
          gl.uniform1f(cFoil, 0.0);
          gl.uniform1f(cUseTex, 0.0);
          gl.uniform4f(cSolid, 0.94, 0.90, 0.82, 1.0);
          bindCardMesh(this.cardSlab.edgeMesh);
          gl.drawElements(gl.TRIANGLES, this.cardSlab.edgeMesh.count, gl.UNSIGNED_SHORT, 0);
        }

        if (cosZ > -0.99) {
          gl.uniform1f(cFoil, qCfg.foil ? 0.14 : 0.0);
          gl.uniform1f(cUseTex, 1.0);
          gl.uniform4f(cSolid, 1, 1, 1, 1);
          bindCardTex(this.backTexture);
          bindCardMesh(this.cardSlab.backMesh);
          gl.drawElements(gl.TRIANGLES, this.cardSlab.backMesh.count, gl.UNSIGNED_SHORT, 0);
        }

        if (cosZ < 0.99 && ent.card) {
          gl.uniform1f(cFoil, foilAmt);
          gl.uniform1f(cUseTex, 1.0);
          gl.uniform4f(cSolid, 1, 1, 1, 1);
          bindCardTex(this.getCardFaceTexture(ent.card));
          bindCardMesh(this.cardSlab.faceMesh);
          gl.drawElements(gl.TRIANGLES, this.cardSlab.faceMesh.count, gl.UNSIGNED_SHORT, 0);
        }
      }
      // Reset paper deformation & foil before rendering solid props, cups, wall art, smoke & dust motes
      gl.uniform4f(cFlex, 0, 0, 0, 0);
      gl.uniform2f(cFlutter, 0, 0);
      gl.uniform1f(cFoil, 0.0);

      // 4. Player Drink Cups + Ahwa Shisha Hose / Cigarette & Ashtray (Proportional Real-World Scale)
      this.cupHits = [];
      this.smokeHits = [];
      gl.disable(gl.CULL_FACE);
      gl.uniform1f(cUseTex, 0.0);
      gl.uniform1f(cHighlight, 0.0);

      const parseHexRgb = (hex) => {
        const clean = String(hex || '#c25e1a').replace('#', '');
        if (clean.length !== 6) return [0.76, 0.37, 0.10];
        return [
          parseInt(clean.slice(0, 2), 16) / 255,
          parseInt(clean.slice(2, 4), 16) / 255,
          parseInt(clean.slice(4, 6), 16) / 255
        ];
      };

      const drawCupPart = (mesh, pos, rotX, rotY, rotZ, sx, sy, sz, col, hi = 0) => {
        Mat4.fromTRSTo(this._matTmp, pos, rotX, rotY, rotZ, sx, sy, sz);
        gl.uniformMatrix4fv(cModel, false, this._matTmp);
        gl.uniform1f(cHighlight, hi);
        gl.uniform4f(cSolid, col[0], col[1], col[2], col[3]);
        bindCardMesh(mesh);
        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
      };

      if (st && st.players && st.settings?.enableDrinks !== false) {
        const players = st.players;
        const youIdx = Math.max(0, players.findIndex((p) => p.id === this.youId));
        const isAhwa = venueIdx < 0.5;
        players.forEach((p, idx) => {
          const rel = (idx - youIdx + players.length) % players.length;
          const baseAng = Math.PI / 2 + (rel / players.length) * Math.PI * 2;
          const cupAng = baseAng + (rel === 0 ? -0.34 : 0.30);
          const isSelf = p.id === this.youId;
          const sipRem = this.sipTimers.get(p.id) || 0;
          const sipPulse = Math.sin(sipRem * Math.PI);
          const rCup = 4.65 + (isSelf ? sipPulse * 0.45 : -sipPulse * 0.25);
          const cx = rCup * Math.cos(cupAng);
          const cz = rCup * Math.sin(cupAng);
          const cy = 0.015 + sipPulse * 0.92;
          const tilt = isSelf ? -sipPulse * 0.38 : sipPulse * 0.32;

          const sips = typeof p.drinkSips === 'number' ? p.drinkSips : 5;
          const fillRatio = Math.max(0.08, sips / 5);
          const rgb = parseHexRgb(p.drinkColor);
          const style = p.drinkStyle || 'glass';
          const isTall = style === 'tall' || style === 'iced';
          const isDemitasse = style === 'demitasse';
          const isMug = style === 'mug';
          const scaleW = isDemitasse ? 0.78 : 1.0;
          const scaleH = isDemitasse ? 0.66 : 1.0;
          const hiCup = isSelf && this.hoveredId === '__self_drink' ? 1.0 : 0.0;

          if (isSelf) {
            this.cupHits.push({ pos: [cx, cy + 0.14, cz] });
          }

          const saucerCol = isTall ? [0.48, 0.30, 0.14, 1] : (isMug || isDemitasse ? [0.90, 0.87, 0.80, 1] : [0.80, 0.75, 0.65, 0.94]);
          drawCupPart(this.saucerMesh, [4.65 * Math.cos(cupAng), 0.018, 4.65 * Math.sin(cupAng)], 0, 0, 0, scaleW, 1.0, scaleW, saucerCol);

          const liqBase = cy + 0.03;
          const liqMaxH = (isTall ? 0.46 : 0.31) * scaleH;
          const liqScaleY = (liqMaxH * fillRatio) / 0.34;
          drawCupPart(this.cupLiquidMesh, [cx, liqBase + (liqMaxH * fillRatio) * 0.5, cz], tilt, cupAng, 0, scaleW, liqScaleY, scaleW, [rgb[0], rgb[1], rgb[2], 0.96], hiCup);

          const wallMesh = isTall ? this.cupTallMesh : this.cupMesh;
          const wallCenterY = cy + (isTall ? 0.275 : 0.195 * scaleH);
          const isPorcelain = isMug || isDemitasse;
          const wallCol = isPorcelain ? [0.94, 0.92, 0.88, 0.94] : [0.82, 0.93, 0.99, 0.42];
          const glassMat = isPorcelain ? hiCup : (hiCup > 0.5 ? hiCup : -2.0);
          drawCupPart(wallMesh, [cx, wallCenterY, cz], tilt, cupAng, 0, 1.03 * scaleW, scaleH, 1.03 * scaleW, wallCol, glassMat);

          if (isPorcelain) {
            drawCupPart(this.cupHandleMesh, [cx + Math.cos(cupAng + Math.PI / 2) * (0.20 * scaleW), wallCenterY, cz + Math.sin(cupAng + Math.PI / 2) * (0.20 * scaleW)], tilt, cupAng, 0, scaleW, scaleH, scaleW, [0.92, 0.89, 0.83, 1], hiCup);
          }
          if (isTall) {
            drawCupPart(this.strawMesh, [cx + 0.04, wallCenterY + 0.20, cz], tilt + 0.16, cupAng, 0.12, 1, 1, 1, [0.98, 0.82, 0.28, 1]);
          }

          // Ahwa-Only: Player's Personal Shisha Hose (enters from off-frame bottom-right when smoked) OR Cigarette + Ashtray
          if (isAhwa && isSelf) {
            const smokeAnim = this.smokeTimers.get(p.id);
            let liftT = 0;
            let glowing = false;
            if (smokeAnim) {
              const pn = smokeAnim.t / smokeAnim.duration;
              if (pn < 0.35) liftT = pn / 0.35;
              else if (pn < 0.55) { liftT = 1.0; glowing = true; }
              else if (pn < 0.85) liftT = Math.max(0, 1 - (pn - 0.55) / 0.30);
              liftT = liftT * liftT * (3 - 2 * liftT);
            }

            const camBasis = this.getCameraMouthBasis();
            const mouthPos = camBasis.mouthPos;
            const restAng = baseAng - 0.54;
            const rx = 4.55 * Math.cos(restAng);
            const rz = 4.55 * Math.sin(restAng);
            const hiSmoke = this.hoveredId === '__self_smoke' ? 1.0 : 0.0;

            if (p.smokeKind === 'cigarette') {
              this.smokeHits.push({ pos: [rx, 0.09, rz] });
              // Ceramic & Brass Tabletop Ashtray
              drawCupPart(this.ashtrayMesh, [rx, 0.036, rz], 0, 0, 0, 1, 1, 1, [0.42, 0.08, 0.12, 1], hiSmoke);
              drawCupPart(this.ashtrayInnerMesh, [rx, 0.058, rz], 0, 0, 0, 1, 1, 1, [0.14, 0.13, 0.14, 1], hiSmoke);

              // Cigarette smoothly travels from ashtray groove straight to bottom-center mouthPos!
              const cxPos = rx + (mouthPos[0] - rx) * liftT;
              const cyPos = 0.082 + (mouthPos[1] - 0.082) * liftT;
              const czPos = rz + (mouthPos[2] - rz) * liftT;
              const cYaw = 0.45 * (1 - liftT) + 0.12 * liftT;
              const cPitch = Math.PI / 2 - 0.06 * (1 - liftT) - 0.32 * liftT;

              drawCupPart(this.cigBodyMesh, [cxPos, cyPos, czPos], cPitch, cYaw, 0, 1, 1, 1, [0.97, 0.96, 0.93, 1], hiSmoke);
              const dirX = Math.sin(cYaw) * Math.sin(cPitch);
              const dirY = Math.cos(cPitch);
              const dirZ = Math.cos(cYaw) * Math.sin(cPitch);
              drawCupPart(this.cigFilterMesh, [cxPos + dirX * 0.14, cyPos + dirY * 0.14, czPos + dirZ * 0.14], cPitch, cYaw, 0, 1, 1, 1, [0.82, 0.56, 0.25, 1], hiSmoke);
              const emberCol = glowing ? [1.0, 0.45, 0.05, 1] : [0.95, 0.28, 0.06, 1];
              drawCupPart(this.cigEmberMesh, [cxPos - dirX * 0.14, cyPos - dirY * 0.14, czPos - dirZ * 0.14], cPitch, cYaw, 0, glowing ? 1.3 : 1, 1, glowing ? 1.3 : 1, emberCol, glowing ? 1.0 : 0);
            } else if (liftT > 0.01) {
              // Rigid thick Shisha hose & turned walnut mouthpiece slides in from off-frame bottom-right to mouthPos (no table clutter!)
              const off = camBasis.offFramePos;
              const tipX = off[0] + (mouthPos[0] - off[0]) * liftT;
              const tipY = off[1] + (mouthPos[1] - off[1]) * liftT;
              const tipZ = off[2] + (mouthPos[2] - off[2]) * liftT;
              const ax = tipX - off[0], ay = tipY - off[1], az = tipZ - off[2];
              const hYaw = Math.atan2(ax, az);
              const hPitch = Math.PI / 2 - Math.atan2(ay, Math.hypot(ax, az) || 1);
              const dx = Math.sin(hYaw) * Math.sin(hPitch);
              const dy = Math.cos(hPitch);
              const dz = Math.cos(hYaw) * Math.sin(hPitch);
              // Fixed-length brass tip -> carved walnut grip -> thick velvet hose body extending off-frame
              drawCupPart(this.shishaTipMesh, [tipX - dx * 0.10, tipY - dy * 0.10, tipZ - dz * 0.10], hPitch, hYaw, 0, 1, 1, 1, [0.95, 0.78, 0.26, 1]);
              drawCupPart(this.shishaGripMesh, [tipX - dx * 0.40, tipY - dy * 0.40, tipZ - dz * 0.40], hPitch, hYaw, 0, 1, 1, 1, [0.34, 0.15, 0.06, 1]);
              drawCupPart(this.shishaPipeMesh, [tipX - dx * 1.25, tipY - dy * 1.25, tipZ - dz * 1.25], hPitch, hYaw, 0, 1, 1, 1, [0.46, 0.07, 0.12, 1]);
            }
          }
        });
      }

      // 4b. Framed Wall Pictures & Live Venue Screens (صور حائط + شاشات عرض مرسومة في كل مكان)
      gl.uniform1f(cHighlight, 0.0);
      const drawWallPicture = (texKey, pos, rotY, w, h, hasFrame = true) => {
        const tex = this.getVenueArtTexture(texKey);
        if (!tex) return;
        if (hasFrame) {
          gl.uniform1f(cUseTex, 0.0);
          gl.uniform4f(cSolid, 0.58, 0.40, 0.12, 1.0);
          Mat4.fromTRSTo(this._matTmp, pos, 0, rotY, 0, w * 1.04, h * 1.04, 1.0);
          gl.uniformMatrix4fv(cModel, false, this._matTmp);
          bindCardMesh(this.wallFrameMesh);
          gl.drawElements(gl.TRIANGLES, this.wallFrameMesh.count, gl.UNSIGNED_SHORT, 0);
        }
        const fwd = [Math.sin(rotY) * 0.09, 0, Math.cos(rotY) * 0.09];
        gl.uniform1f(cUseTex, 1.0);
        gl.uniform4f(cSolid, 1, 1, 1, 1);
        bindCardTex(tex);
        Mat4.fromTRSTo(this._matTmp, [pos[0] + fwd[0], pos[1], pos[2] + fwd[2]], 0, rotY, 0, w, h, 1);
        gl.uniformMatrix4fv(cModel, false, this._matTmp);
        bindCardMesh(this.wallPicPlaneMesh);
        gl.drawElements(gl.TRIANGLES, this.wallPicPlaneMesh.count, gl.UNSIGNED_SHORT, 0);
      };

      if (venueIdx < 0.5) {
        drawWallPicture('ahwa_tv', [0, 3.25, -13.99], 0, 5.0, 2.75, false);
        drawWallPicture('ahwa_portrait', [-9.92, 3.35, -9.92], Math.PI / 4, 3.25, 3.25, true);
        drawWallPicture('ahwa_sign', [9.92, 3.35, -9.92], -Math.PI / 4, 3.4, 2.95, true);
        drawWallPicture('ahwa_window', [-12.2, 2.95, -5.8], Math.PI / 2.6, 5.4, 3.2, true);
        drawWallPicture('ahwa_window', [12.2, 2.95, -5.8], -Math.PI / 2.6, 5.4, 3.2, true);
      } else if (venueIdx < 1.5) {
        drawWallPicture('cafe_tv', [0, 3.25, -13.99], 0, 5.0, 2.75, false);
        drawWallPicture('cafe_menu', [-9.92, 3.35, -9.92], Math.PI / 4, 3.3, 3.3, true);
        drawWallPicture('cafe_art', [9.92, 3.35, -9.92], -Math.PI / 4, 3.3, 3.0, true);
        drawWallPicture('cafe_window', [-12.2, 2.95, -5.8], Math.PI / 2.6, 5.6, 3.3, true);
        drawWallPicture('cafe_window', [12.2, 2.95, -5.8], -Math.PI / 2.6, 5.6, 3.3, true);
      } else {
        drawWallPicture('room_tv', [0, 3.25, -13.98], 0, 5.3, 2.95, false);
        drawWallPicture('room_photos', [-9.92, 3.35, -9.92], Math.PI / 4, 3.4, 3.15, true);
        drawWallPicture('room_poster', [9.92, 3.35, -9.92], -Math.PI / 4, 3.1, 3.45, true);
        drawWallPicture('room_window', [-12.2, 2.95, -5.8], Math.PI / 2.6, 5.4, 3.2, true);
        drawWallPicture('room_window', [12.2, 2.95, -5.8], -Math.PI / 2.6, 5.4, 3.2, true);
      }

      // 5. Draw 3D Burst Particles + Rising Tea Steam & Shisha Smoke Wisps
      gl.uniform1f(cUseTex, 0.0);
      gl.uniform1f(cHighlight, 0.0);
      for (const pt of this.particles) {
        const pAlpha = 1 - pt.age / pt.life;
        const pm = Mat4.fromTRS(pt.pos, pt.age * 7, pt.age * 5, pt.age * 9, pt.size, pt.size, pt.size);
        gl.uniformMatrix4fv(cModel, false, pm);
        gl.uniform4f(cSolid, pt.color[0], pt.color[1], pt.color[2], pAlpha);
        this.bindMeshAttributes(this.cardLoc, this.cardSlab.backMesh);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.cardSlab.backMesh.idxBuf);
        gl.drawElements(gl.TRIANGLES, this.cardSlab.backMesh.count, gl.UNSIGNED_SHORT, 0);
      }

      if (qCfg.steam && venueIdx < 1.5) {
        gl.uniform1f(cHighlight, -1.0);
        for (const sm of this.steamMotes) {
          if (sm.kind === 'shisha' && venueIdx >= 0.5) continue;
          const t = ((this.time * sm.speed + sm.phase) % 2.8) / 2.8;
          let sx, sy, sz, alpha;
          if (sm.kind === 'shisha') {
            sx = (sm.side < 0 ? -6.7 : 6.7) + Math.sin(this.time * 1.4 + sm.phase) * 0.25 + sm.drift * t;
            sy = 0.85 + t * 2.5;
            sz = (sm.side < 0 ? -5.5 : -5.3) + Math.cos(this.time * 1.2 + sm.phase) * 0.2;
            alpha = (1 - t) * 0.34;
          } else {
            sx = sm.side * 3.8 + Math.sin(this.time * 2 + sm.phase) * 0.08 + sm.drift * t;
            sy = 0.44 + t * 0.90;
            sz = -2.6 + Math.cos(this.time * 1.5 + sm.phase) * 0.06;
            alpha = (1 - t) * 0.30;
          }
          const puffScale = sm.size * (3.2 + t * 3.8);
          const mm = Mat4.fromTRS([sx, sy, sz], -0.45, 0, 0, puffScale, puffScale, puffScale);
          gl.uniformMatrix4fv(cModel, false, mm);
          gl.uniform4f(cSolid, 0.96, 0.96, 0.98, alpha);
          bindCardMesh(this.smokeSpriteMesh);
          gl.drawElements(gl.TRIANGLES, this.smokeSpriteMesh.count, gl.UNSIGNED_SHORT, 0);
        }
      }

      // Billowing Exhaled Smoke Plumes (from Ahwa Shisha Hose / Cigarette)
      if (this.smokePlumes.length > 0) {
        gl.uniform1f(cHighlight, -1.0);
        for (const sp of this.smokePlumes) {
          const p = sp.age / sp.life;
          const fade = Math.sin(p * Math.PI) * (1 - p * 0.45);
          const alpha = sp.maxAlpha * Math.max(0, fade);
          const mm = Mat4.fromTRS(sp.pos, -0.55, 0, p * 0.8, sp.size, sp.size, sp.size);
          gl.uniformMatrix4fv(cModel, false, mm);
          gl.uniform4f(cSolid, 0.93, 0.94, 0.97, alpha);
          bindCardMesh(this.smokeSpriteMesh);
          gl.drawElements(gl.TRIANGLES, this.smokeSpriteMesh.count, gl.UNSIGNED_SHORT, 0);
        }
      }

      // Ambient floating dust motes illuminated inside the warm overhead lamp shaft
      if (qCfg.dust && this.dustMotes && this.dustMotes.length > 0) {
        gl.uniform1f(cHighlight, -3.0);
        gl.uniform1f(cUseTex, 0.0);
        const moteCol = venueIdx < 0.5 ? [1.0, 0.86, 0.52] : (venueIdx < 1.5 ? [0.76, 0.88, 1.0] : [1.0, 0.90, 0.68]);
        for (const dm of this.dustMotes) {
          const ang = dm.angle + this.time * dm.speed * 0.25;
          const dx = Math.cos(ang) * dm.radius;
          const dz = Math.sin(ang) * dm.radius;
          const dy = dm.y + Math.sin(this.time * 0.6 + dm.bob) * 0.28;
          const pulse = 0.65 + 0.35 * Math.sin(this.time * 1.4 + dm.bob);
          const mm = Mat4.fromTRS([dx, dy, dz], -0.45, 0, 0, dm.size * 2.2, dm.size * 2.2, dm.size * 2.2);
          gl.uniformMatrix4fv(cModel, false, mm);
          gl.uniform4f(cSolid, moteCol[0], moteCol[1], moteCol[2], dm.alpha * pulse);
          bindCardMesh(this.smokeSpriteMesh);
          gl.drawElements(gl.TRIANGLES, this.smokeSpriteMesh.count, gl.UNSIGNED_SHORT, 0);
        }
      }

      gl.disable(gl.BLEND);
    }

    bindMeshAttributes(locInfo, mesh) {
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.enableVertexAttribArray(locInfo.aPos);
      gl.vertexAttribPointer(locInfo.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.enableVertexAttribArray(locInfo.aNorm);
      gl.vertexAttribPointer(locInfo.aNorm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
      gl.enableVertexAttribArray(locInfo.aUv);
      gl.vertexAttribPointer(locInfo.aUv, 2, gl.FLOAT, false, 0, 0);
    }

    renderFallback2D() {
      const ctx = this.ctx2d;
      if (!ctx) return;
      const w = this.canvas.width;
      const h = this.canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
      bg.addColorStop(0, '#162860');
      bg.addColorStop(1, '#050b20');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const rect = this.canvas.getBoundingClientRect();
      const dprX = rect.width ? w / rect.width : 1;
      const dprY = rect.height ? h / rect.height : 1;
      const toCanvas = (wp) => {
        const sp = this.projectToScreen(wp);
        return sp ? { x: (sp.x - rect.left) * dprX, y: (sp.y - rect.top) * dprY } : null;
      };
      const center = toCanvas([0, 0, 0]) || { x: w / 2, y: h / 2 };
      const rim = toCanvas([5.3, 0, 0]) || { x: w * 0.9, y: h / 2 };
      const rx = Math.abs(rim.x - center.x);
      const ry = rx * 0.72;

      ctx.save();
      ctx.beginPath();
      ctx.ellipse(center.x, center.y, rx + 26 * dprX, ry + 20 * dprY, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#470917';
      ctx.fill();
      ctx.lineWidth = 4 * dprX;
      ctx.strokeStyle = '#eab930';
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(center.x, center.y, rx, ry, 0, 0, Math.PI * 2);
      const fg = ctx.createRadialGradient(center.x, center.y, 10, center.x, center.y, rx);
      fg.addColorStop(0, '#12317a');
      fg.addColorStop(1, '#071436');
      ctx.fillStyle = fg;
      ctx.fill();
      ctx.restore();

      const sorted = Array.from(this.entities.values()).sort((a, b) => (a.pos[2] - b.pos[2]) || (a.pos[1] - b.pos[1]));
      const backImg = this.getCardBackCanvasCached();

      for (const ent of sorted) {
        const sp = toCanvas(ent.pos);
        if (!sp) continue;
        const cw = 62 * ent.scale * dprX;
        const ch = 90 * ent.scale * dprY;
        const flipScale = Math.cos(ent.rotZ);
        const showFace = flipScale < 0 && ent.card;
        const img = showFace ? this.getCardFaceTexture(ent.card) : backImg;

        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(-ent.rotY);
        ctx.scale(Math.max(0.08, Math.abs(flipScale)), 1);
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 10 + ent.pos[1] * 8;
        ctx.drawImage(img, -cw / 2, -ch / 2, cw, ch);
        if (ent.target.highlight) {
          ctx.lineWidth = 3;
          ctx.strokeStyle = ent.target.highlight === 3 ? '#ff5252' : '#ffd863';
          ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);
        }
        ctx.restore();
      }
    }
  }

  globalScope.SkrewTableScene3D = SkrewTableScene3D;
})(window);
