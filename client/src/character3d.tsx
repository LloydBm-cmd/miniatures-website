import { useEffect, useRef, useState, type PointerEvent } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import heroSkull from "./assets/hero-skull.webp";
import { RARITY_META, type Rarity } from "./studio";

/* Interactive 3D Miniatures characters.
   Each preview character is built in code (skull, visor, head trait,
   jacket, accessory) and carries its own unique rarity: the exact trait
   combination belongs to that character alone. No rarity scores or
   percentages are claimed here; the tier badge matches the look. */

type Headwear = "bandana" | "bandana-crown" | "crown" | "helmet" | "mohawk" | "halo";
type VisorStyle = "band" | "glasses" | "patch";
type Pattern = "dots" | "stars" | "rainbow" | "checker" | "stripes" | "plain";

export type CharacterConfig = {
  name: string;
  tier: Rarity;
  studioIndex: number;
  blurb: string;
  traits: string[];
  headwear: Headwear;
  bandana: string;
  bandanaAccent: string;
  bandanaPattern: Pattern;
  visor: string;
  visorStyle: VisorStyle;
  jacket: string;
  jacketAccent: string;
  jacketPattern: Pattern;
  accessory: "chain" | "flower" | "wings" | "cape" | "pipe" | "none";
  headphones?: boolean;
};

export const CHARACTERS: CharacterConfig[] = [
  {
    name: "Crew Blue",
    tier: "Common",
    studioIndex: 0,
    blurb: "The original crew look, now standing in 3D. Blue bandana, cyan visor, checker jacket, pipe in place.",
    traits: ["Crew blue bandana", "Cyan wide visor", "Checker jacket", "Pipe"],
    headwear: "bandana",
    bandana: "#2f6bff",
    bandanaAccent: "#93c5fd",
    bandanaPattern: "dots",
    visor: "#22d3ee",
    visorStyle: "band",
    jacket: "#15181d",
    jacketAccent: "#2f6bff",
    jacketPattern: "checker",
    accessory: "pipe",
  },
  {
    name: "Red Bandana",
    tier: "Rare",
    studioIndex: 1,
    blurb: "Red paisley energy with an amber visor and a gold chain doing the talking.",
    traits: ["Red paisley bandana", "Amber wide visor", "Gold chain", "Checker jacket"],
    headwear: "bandana",
    bandana: "#dc2626",
    bandanaAccent: "#fecaca",
    bandanaPattern: "stars",
    visor: "#f59e0b",
    visorStyle: "band",
    jacket: "#1c1410",
    jacketAccent: "#dc2626",
    jacketPattern: "checker",
    accessory: "chain",
  },
  {
    name: "Rainbow Dream",
    tier: "Epic",
    studioIndex: 3,
    blurb: "Every colour on one bandana, pink visor, flower at the knot. Hard to miss from any angle.",
    traits: ["Rainbow bandana", "Pink wide visor", "Flower at the knot", "Star jacket"],
    headwear: "bandana",
    bandana: "#f472b6",
    bandanaAccent: "#facc15",
    bandanaPattern: "rainbow",
    visor: "#f472b6",
    visorStyle: "band",
    jacket: "#22102e",
    jacketAccent: "#f472b6",
    jacketPattern: "stars",
    accessory: "flower",
  },
  {
    name: "Mohawk Punk",
    tier: "Rare",
    studioIndex: 14,
    blurb: "Pink mohawk, bone horns and a purple visor. The loudest character on the pedestal.",
    traits: ["Pink mohawk", "Bone horns", "Purple visor", "Studded jacket"],
    headwear: "mohawk",
    bandana: "#ec4899",
    bandanaAccent: "#f9a8d4",
    bandanaPattern: "plain",
    visor: "#a78bfa",
    visorStyle: "band",
    jacket: "#171321",
    jacketAccent: "#e879f9",
    jacketPattern: "dots",
    accessory: "chain",
  },
  {
    name: "Halo Wings",
    tier: "Epic",
    studioIndex: 15,
    blurb: "Golden halo, little wings and round gold glasses. Soft character, big glow.",
    traits: ["Golden halo", "Little wings", "Round gold glasses", "Patch jacket"],
    headwear: "halo",
    bandana: "#facc15",
    bandanaAccent: "#fef3c7",
    bandanaPattern: "plain",
    visor: "#facc15",
    visorStyle: "glasses",
    jacket: "#1d1a12",
    jacketAccent: "#facc15",
    jacketPattern: "checker",
    accessory: "wings",
  },
  {
    name: "Astro Helmet",
    tier: "Epic",
    studioIndex: 13,
    blurb: "Red astronaut helmet and a gold eye patch, ready for whatever Robinhood throws at it.",
    traits: ["Astronaut helmet", "Gold eye patch", "Bomber jacket", "Chain"],
    headwear: "helmet",
    bandana: "#dc2626",
    bandanaAccent: "#fca5a5",
    bandanaPattern: "plain",
    visor: "#e5e7eb",
    visorStyle: "patch",
    jacket: "#201512",
    jacketAccent: "#f97316",
    jacketPattern: "stripes",
    accessory: "chain",
  },
  {
    name: "Crown Royal",
    tier: "Legendary",
    studioIndex: 12,
    blurb: "No bandana at all. A gem crown, purple cape and diamond chain do the whole job.",
    traits: ["Gem crown, no bandana", "Cyan wide visor", "Purple cape", "Diamond chain"],
    headwear: "crown",
    bandana: "#facc15",
    bandanaAccent: "#fef3c7",
    bandanaPattern: "plain",
    visor: "#22d3ee",
    visorStyle: "band",
    jacket: "#1e1033",
    jacketAccent: "#a78bfa",
    jacketPattern: "stars",
    accessory: "cape",
  },
  {
    name: "Gold Legend",
    tier: "Legendary",
    studioIndex: 2,
    blurb: "Gold bandana under a tilted crown, cyan visor, diamond chain. The face of the crew.",
    traits: ["Gold bandana", "Tilted crown", "Cyan wide visor", "Diamond chain"],
    headwear: "bandana-crown",
    bandana: "#facc15",
    bandanaAccent: "#fff7cc",
    bandanaPattern: "stars",
    visor: "#22d3ee",
    visorStyle: "band",
    jacket: "#241a05",
    jacketAccent: "#facc15",
    jacketPattern: "stars",
    accessory: "chain",
  },
];

const TIERS: Rarity[] = ["Common", "Rare", "Epic", "Legendary"];

/* ---------------- materials and textures ---------------- */

function patternTexture(base: string, accent: string, pattern: Pattern): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (pattern === "rainbow") {
      const bands = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#3b82f6", "#a855f7"];
      bands.forEach((color, i) => {
        ctx.fillStyle = color;
        ctx.fillRect((i * 256) / bands.length, 0, 256 / bands.length + 1, 256);
      });
    } else {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = accent;
      if (pattern === "dots") {
        for (let y = 16; y < 256; y += 42)
          for (let x = 16; x < 256; x += 42) {
            ctx.beginPath();
            ctx.arc(x + ((y / 42) % 2) * 18, y, 6, 0, Math.PI * 2);
            ctx.fill();
          }
      } else if (pattern === "checker") {
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++)
            if ((x + y) % 2 === 0) ctx.fillRect(x * 32, y * 32, 32, 32);
      } else if (pattern === "stripes") {
        for (let x = 0; x < 256; x += 42) ctx.fillRect(x, 0, 15, 256);
      } else if (pattern === "stars") {
        for (let y = 24; y < 256; y += 52)
          for (let x = 24; x < 256; x += 52) {
            const cx = x + ((y / 52) % 2) * 20;
            ctx.beginPath();
            for (let p = 0; p < 10; p++) {
              const r = p % 2 === 0 ? 11 : 5;
              const a = (p * Math.PI) / 5 - Math.PI / 2;
              const px = cx + Math.cos(a) * r;
              const py = y + Math.sin(a) * r;
              if (p === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
          }
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.anisotropy = 4;
  return texture;
}

function std(
  color: string,
  roughness = 0.55,
  metalness = 0,
  extra: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/* ---------------- character builder ---------------- */

type BuiltCharacter = {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  halo: THREE.Mesh | null;
  wings: THREE.Group[];
};

function buildCharacter(config: CharacterConfig): BuiltCharacter {
  const bone = std("#e3e6ea", 0.5);
  const boneDark = std("#a7aeb8", 0.65);
  const dark = std("#0b0d10", 0.7);
  const gold = std("#facc15", 0.28, 0.9);
  const accentMat = std(config.jacketAccent, 0.5);
  const bandanaMat = new THREE.MeshStandardMaterial({
    map: patternTexture(config.bandana, config.bandanaAccent, config.bandanaPattern),
    roughness: 0.72,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    map: patternTexture(config.jacket, config.jacketAccent, config.jacketPattern),
    roughness: 0.62,
  });

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  /* legs and boots */
  for (const side of [-1, 1]) {
    const leg = mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 14), std("#23262b", 0.75), side * 0.26, 0.52, 0);
    body.add(leg);
    const boot = mesh(new THREE.BoxGeometry(0.34, 0.2, 0.54), accentMat, side * 0.26, 0.13, 0.08);
    body.add(boot);
    const sole = mesh(new THREE.BoxGeometry(0.38, 0.07, 0.58), dark, side * 0.26, 0.035, 0.08);
    body.add(sole);
  }

  /* cape behind the torso */
  if (config.accessory === "cape") {
    const cape = mesh(
      new THREE.CylinderGeometry(0.4, 1.0, 1.55, 32, 1, true, Math.PI - 1.15, 2.3),
      std("#5b21b6", 0.8, 0, { side: THREE.DoubleSide }),
      0,
      1.02,
      -0.14,
    );
    body.add(cape);
  }

  /* wings */
  const wings: THREE.Group[] = [];
  if (config.accessory === "wings") {
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.42, 1.5, -0.34);
      for (let i = 0; i < 3; i++) {
        const feather = mesh(
          new THREE.SphereGeometry(0.5, 20, 14),
          std(i === 0 ? "#f8fafc" : "#e2e8f0", 0.6),
          side * (0.34 + i * 0.1),
          0.16 - i * 0.2,
          -0.04 * i,
        );
        feather.scale.set(1.05 - i * 0.14, 0.3, 0.14);
        feather.rotation.z = side * (0.5 - i * 0.34);
        wing.add(feather);
      }
      body.add(wing);
      wings.push(wing);
    }
  }

  /* torso: lathe profile so the jacket has a belly and shoulders */
  const profile = [
    new THREE.Vector2(0.05, -0.5),
    new THREE.Vector2(0.44, -0.48),
    new THREE.Vector2(0.56, -0.28),
    new THREE.Vector2(0.58, 0.02),
    new THREE.Vector2(0.52, 0.34),
    new THREE.Vector2(0.38, 0.5),
    new THREE.Vector2(0.18, 0.56),
  ];
  const torso = mesh(new THREE.LatheGeometry(profile, 40), jacketMat, 0, 1.18, 0);
  torso.scale.set(1, 1, 0.84);
  body.add(torso);
  const collar = mesh(new THREE.TorusGeometry(0.33, 0.1, 14, 32), accentMat, 0, 1.68, 0);
  collar.rotation.x = Math.PI / 2;
  body.add(collar);
  const zipper = mesh(new THREE.BoxGeometry(0.07, 0.82, 0.04), dark, 0, 1.16, 0.48);
  zipper.rotation.x = 0.06;
  body.add(zipper);
  for (const side of [-1, 1]) {
    const pocket = mesh(new THREE.BoxGeometry(0.2, 0.16, 0.04), dark, side * 0.3, 0.94, 0.44);
    pocket.rotation.y = side * -0.35;
    body.add(pocket);
  }

  /* chain */
  if (config.accessory === "chain" || config.accessory === "cape") {
    const chain = mesh(new THREE.TorusGeometry(0.34, 0.045, 12, 40, Math.PI), gold, 0, 1.62, 0.3);
    chain.rotation.z = Math.PI;
    chain.rotation.x = -0.28;
    body.add(chain);
    const pendant = mesh(
      new THREE.OctahedronGeometry(0.13),
      std("#a5f3fc", 0.15, 0.2, { emissive: "#164e63", emissiveIntensity: 0.7 }),
      0,
      1.24,
      0.52,
    );
    body.add(pendant);
  }

  /* arms, pivoted at the shoulder so they can wave and dance */
  function buildArm(side: number): THREE.Group {
    const arm = new THREE.Group();
    arm.position.set(side * 0.56, 1.52, 0);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.17, 0.5, 6, 16), jacketMat, 0, -0.34, 0);
    arm.add(sleeve);
    const cuff = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.13, 20), accentMat, 0, -0.62, 0);
    arm.add(cuff);
    const hand = mesh(new THREE.SphereGeometry(0.17, 20, 16), bone, 0, -0.8, 0.02);
    hand.scale.set(0.9, 1.1, 0.9);
    arm.add(hand);
    arm.rotation.z = side * 0.28;
    body.add(arm);
    return arm;
  }
  const armL = buildArm(-1);
  const armR = buildArm(1);

  /* head */
  const head = new THREE.Group();
  head.position.set(0, 2.38, 0);
  body.add(head);

  const cranium = mesh(new THREE.SphereGeometry(0.78, 48, 36), bone, 0, 0.02, 0);
  cranium.scale.set(0.94, 1.0, 0.9);
  head.add(cranium);
  for (const side of [-1, 1]) {
    const cheek = mesh(new THREE.SphereGeometry(0.3, 24, 18), bone, side * 0.42, -0.3, 0.26);
    cheek.scale.set(0.9, 0.95, 0.9);
    head.add(cheek);
    const socket = mesh(new THREE.SphereGeometry(0.19, 20, 16), dark, side * 0.3, 0.04, 0.6);
    socket.scale.set(1, 1.15, 0.45);
    head.add(socket);
  }
  const jaw = mesh(new THREE.SphereGeometry(0.5, 32, 24), bone, 0, -0.56, 0.1);
  jaw.scale.set(0.78, 0.52, 0.72);
  head.add(jaw);
  const mouth = mesh(new THREE.BoxGeometry(0.6, 0.24, 0.05), dark, 0, -0.6, 0.42);
  head.add(mouth);
  for (let i = 0; i < 5; i++) {
    const tooth = mesh(
      new THREE.BoxGeometry(0.1, 0.2, 0.04),
      i === 3 && config.tier === "Legendary" ? gold : std("#f8fafc", 0.4),
      -0.24 + i * 0.12,
      -0.6,
      0.46,
    );
    head.add(tooth);
  }
  const nose = mesh(new THREE.ConeGeometry(0.13, 0.26, 4), dark, 0, -0.28, 0.66);
  nose.rotation.z = Math.PI;
  nose.rotation.y = Math.PI / 4;
  nose.scale.set(1, 1, 0.45);
  head.add(nose);
  const crack = mesh(new THREE.BoxGeometry(0.035, 0.3, 0.02), boneDark, 0.34, 0.42, 0.62);
  crack.rotation.z = 0.5;
  head.add(crack);

  /* visor styles */
  if (config.visorStyle === "band") {
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: config.visor,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1,
      transparent: true,
      opacity: 0.94,
      emissive: config.visor,
      emissiveIntensity: 0.32,
      side: THREE.DoubleSide,
    });
    const band = mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.36, 48, 1, true, -1.08, 2.16),
      visorMat,
      0,
      0.06,
      0,
    );
    band.scale.set(0.96, 1, 0.94);
    head.add(band);
    for (const y of [0.26, -0.14]) {
      const rim = mesh(
        new THREE.CylinderGeometry(0.82, 0.82, 0.07, 48, 1, true, -1.08, 2.16),
        dark,
        0,
        y,
        0,
      );
      rim.scale.set(0.96, 1, 0.94);
      head.add(rim);
    }
    const shine = mesh(
      new THREE.BoxGeometry(0.34, 0.07, 0.02),
      std("#ffffff", 0.2, 0, { transparent: true, opacity: 0.85 }),
      -0.32,
      0.14,
      0.74,
    );
    shine.rotation.z = -0.35;
    shine.rotation.y = -0.4;
    head.add(shine);
  } else if (config.visorStyle === "glasses") {
    for (const side of [-1, 1]) {
      const ring = mesh(new THREE.TorusGeometry(0.22, 0.04, 12, 32), gold, side * 0.3, 0.04, 0.66);
      head.add(ring);
      const lens = mesh(
        new THREE.CircleGeometry(0.2, 32),
        std("#fef9c3", 0.1, 0, { transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
        side * 0.3,
        0.04,
        0.65,
      );
      head.add(lens);
    }
    head.add(mesh(new THREE.BoxGeometry(0.2, 0.05, 0.04), gold, 0, 0.08, 0.68));
  } else {
    const strap = mesh(new THREE.TorusGeometry(0.76, 0.035, 10, 48), dark, 0, 0.1, 0);
    strap.rotation.x = Math.PI / 2.25;
    strap.rotation.z = 0.35;
    strap.scale.set(0.95, 0.92, 1);
    head.add(strap);
    const patch = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 28), dark, 0.3, 0.04, 0.68);
    patch.rotation.x = Math.PI / 2;
    head.add(patch);
    const star = mesh(new THREE.OctahedronGeometry(0.09), gold, 0.3, 0.04, 0.73);
    star.scale.set(1, 1, 0.4);
    head.add(star);
  }

  /* head traits */
  let halo: THREE.Mesh | null = null;
  const wantsBandana = config.headwear === "bandana" || config.headwear === "bandana-crown";
  if (wantsBandana) {
    const cap = mesh(
      new THREE.SphereGeometry(0.82, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.54),
      bandanaMat,
      0,
      0.1,
      0,
    );
    cap.scale.set(0.96, 0.94, 0.92);
    cap.rotation.x = -0.1;
    head.add(cap);
    const rim = mesh(new THREE.TorusGeometry(0.76, 0.09, 14, 48), bandanaMat, 0, 0.3, 0);
    rim.rotation.x = Math.PI / 2 - 0.1;
    rim.scale.set(0.98, 0.94, 1);
    head.add(rim);
    const knot = mesh(new THREE.SphereGeometry(0.17, 20, 16), bandanaMat, -0.76, 0.3, 0.12);
    head.add(knot);
    for (let i = 0; i < 2; i++) {
      const tail = mesh(new THREE.ConeGeometry(0.13, 0.52, 12), bandanaMat, -0.86 - i * 0.1, -0.02 - i * 0.06, 0.1);
      tail.scale.set(1, 1, 0.45);
      tail.rotation.z = Math.PI + 0.35 - i * 0.4;
      head.add(tail);
    }
    if (config.accessory === "flower") {
      const flower = new THREE.Group();
      flower.position.set(-0.82, 0.44, 0.3);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const petal = mesh(
          new THREE.SphereGeometry(0.09, 14, 10),
          std("#f9a8d4", 0.55),
          Math.cos(a) * 0.12,
          Math.sin(a) * 0.12,
          0,
        );
        petal.scale.set(1, 1, 0.45);
        flower.add(petal);
      }
      flower.add(mesh(new THREE.SphereGeometry(0.08, 14, 10), gold, 0, 0, 0.04));
      head.add(flower);
    }
  }

  if (config.headwear === "crown" || config.headwear === "bandana-crown") {
    const crown = new THREE.Group();
    crown.position.set(config.headwear === "crown" ? 0 : 0.34, config.headwear === "crown" ? 0.78 : 0.86, 0);
    crown.rotation.z = config.headwear === "crown" ? -0.06 : 0.22;
    const bandMesh = mesh(
      new THREE.CylinderGeometry(0.44, 0.48, 0.3, 32, 1, true),
      std("#facc15", 0.25, 0.9, { side: THREE.DoubleSide }),
    );
    crown.add(bandMesh);
    const gemColors = ["#38bdf8", "#f472b6", "#a3e635", "#e879f9", "#f87171"];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const point = mesh(new THREE.ConeGeometry(0.12, 0.38, 10), gold, Math.cos(a) * 0.4, 0.32, Math.sin(a) * 0.4);
      crown.add(point);
      const gem = mesh(
        new THREE.OctahedronGeometry(0.07),
        std(gemColors[i] ?? "#38bdf8", 0.15, 0.2, { emissive: gemColors[i] ?? "#38bdf8", emissiveIntensity: 0.45 }),
        Math.cos(a) * 0.47,
        0,
        Math.sin(a) * 0.47,
      );
      crown.add(gem);
    }
    head.add(crown);
  }

  if (config.headwear === "mohawk") {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const spike = mesh(
        new THREE.ConeGeometry(0.16, 0.62 - Math.abs(t - 0.5) * 0.5, 10),
        std(i % 2 ? "#db2777" : "#ec4899", 0.55),
        0,
        0.78 + Math.sin(t * Math.PI) * 0.14,
        0.5 - t * 1.0,
      );
      spike.scale.set(0.55, 1, 1);
      spike.rotation.x = (t - 0.5) * 0.7;
      head.add(spike);
    }
    for (const side of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(0.13, 0.52, 12), bone, side * 0.58, 0.62, 0);
      horn.rotation.z = side * -0.75;
      head.add(horn);
      const hoop = mesh(new THREE.TorusGeometry(0.11, 0.03, 10, 24), gold, side * 0.74, -0.34, 0.18);
      head.add(hoop);
    }
  }

  if (config.headwear === "halo") {
    halo = mesh(
      new THREE.TorusGeometry(0.44, 0.055, 14, 48),
      std("#fde68a", 0.2, 0.7, { emissive: "#f59e0b", emissiveIntensity: 0.85 }),
      0,
      1.08,
      0,
    );
    halo.rotation.x = Math.PI / 2.4;
    head.add(halo);
  }

  if (config.headwear === "helmet") {
    const shell = mesh(
      new THREE.SphereGeometry(0.98, 48, 36),
      new THREE.MeshPhysicalMaterial({
        color: "#bae6fd",
        roughness: 0.08,
        metalness: 0,
        transparent: true,
        opacity: 0.16,
        clearcoat: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      0,
      0.08,
      0,
    );
    shell.castShadow = false;
    shell.renderOrder = 5;
    head.add(shell);
    const rim = mesh(new THREE.TorusGeometry(0.84, 0.1, 14, 48), std("#dc2626", 0.4), 0, -0.52, 0);
    rim.rotation.x = Math.PI / 2;
    head.add(rim);
    const stripe = mesh(
      new THREE.SphereGeometry(1.0, 32, 16, Math.PI * 0.42, Math.PI * 0.16, 0, Math.PI * 0.62),
      std("#dc2626", 0.4),
      0,
      0.08,
      0,
    );
    head.add(stripe);
    const antenna = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 8), boneDark, 0.72, 0.92, -0.2);
    antenna.rotation.z = -0.3;
    head.add(antenna);
    head.add(
      mesh(
        new THREE.SphereGeometry(0.08, 14, 10),
        std("#f87171", 0.3, 0, { emissive: "#dc2626", emissiveIntensity: 0.8 }),
        0.8,
        1.16,
        -0.2,
      ),
    );
  }

  if (config.headphones) {
    const bandMesh = mesh(new THREE.TorusGeometry(0.84, 0.07, 12, 40, Math.PI), std("#f97316", 0.5), 0, 0.05, 0);
    head.add(bandMesh);
    for (const side of [-1, 1]) {
      const cup = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.17, 24), std("#ea580c", 0.5), side * 0.82, 0, 0);
      cup.rotation.z = Math.PI / 2;
      head.add(cup);
    }
  }

  if (config.accessory === "pipe") {
    const stem = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), std("#3f3f46", 0.6), 0.42, -0.62, 0.5);
    stem.rotation.z = Math.PI / 2.4;
    head.add(stem);
    const bowl = mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 16), std("#27272a", 0.6), 0.62, -0.52, 0.5);
    head.add(bowl);
    head.add(
      mesh(
        new THREE.SphereGeometry(0.07, 12, 10),
        std("#a3e635", 0.5, 0, { emissive: "#365314", emissiveIntensity: 0.6 }),
        0.62,
        -0.42,
        0.5,
      ),
    );
  }

  return { group, body, head, armL, armR, halo, wings };
}

function disposeGroup(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const material of materials) {
        if (material instanceof THREE.MeshStandardMaterial && material.map) {
          material.map.dispose();
        }
        material.dispose();
      }
    }
  });
}

/* ---------------- viewer component ---------------- */

type ActionKind = "wave" | "jump" | "spin" | "dance";

export function Character3D({
  variant = "full",
  onPick,
}: {
  variant?: "hero" | "full";
  onPick?: (studioIndex: number) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(variant === "hero" ? 7 : 0);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [zoom, setZoom] = useState(7.4);
  const [actionLabel, setActionLabel] = useState("");

  const config = CHARACTERS[index] ?? CHARACTERS[0]!;
  const meta = RARITY_META[config.tier];

  const stateRef = useRef<{
    scene: THREE.Scene | null;
    character: BuiltCharacter | null;
    ringMat: THREE.MeshStandardMaterial | null;
    rimLight: THREE.PointLight | null;
    cubes: THREE.InstancedMesh | null;
    targetRot: number;
    currentRot: number;
    targetTilt: number;
    currentTilt: number;
    zoom: number;
    autoRotate: boolean;
    action: { kind: ActionKind; started: number } | null;
    spinBase: number;
  }>({
    scene: null,
    character: null,
    ringMat: null,
    rimLight: null,
    cubes: null,
    targetRot: -0.35,
    currentRot: -0.35,
    targetTilt: 0,
    currentTilt: 0,
    zoom: 7.4,
    autoRotate: true,
    action: null,
    spinBase: 0,
  });
  stateRef.current.autoRotate = autoRotate;
  stateRef.current.zoom = zoom;

  /* scene setup, once */
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x050505, 11, 20);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 2.1, 7.4);
    camera.lookAt(0, 1.7, 0);

    scene.add(new THREE.HemisphereLight(0xd9f99d, 0x111827, 0.55));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(4, 7, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 5;
    key.shadow.camera.bottom = -2;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xbae6fd, 0.7);
    fill.position.set(-5, 3, 4);
    scene.add(fill);
    const rim = new THREE.PointLight(0xfacc15, 26, 18);
    rim.position.set(-3.4, 3.4, -3.6);
    scene.add(rim);
    stateRef.current.rimLight = rim;
    stateRef.current.scene = scene;

    /* pedestal and backdrop ring */
    const pedestal = mesh(
      new THREE.CylinderGeometry(1.42, 1.58, 0.16, 56),
      std("#14171c", 0.45, 0.25),
      0,
      0.08,
      0,
    );
    pedestal.castShadow = false;
    scene.add(pedestal);
    const ringMat = std("#facc15", 0.3, 0.4, { emissive: "#facc15", emissiveIntensity: 0.75 });
    const ring = mesh(new THREE.TorusGeometry(1.44, 0.035, 12, 72), ringMat, 0, 0.17, 0);
    ring.rotation.x = Math.PI / 2;
    ring.castShadow = false;
    scene.add(ring);
    stateRef.current.ringMat = ringMat;
    const backdrop = mesh(
      new THREE.TorusGeometry(2.55, 0.045, 12, 96),
      std("#2c3327", 0.5, 0.3, { emissive: "#a3e635", emissiveIntensity: 0.18 }),
      0,
      2.05,
      -1.7,
    );
    backdrop.castShadow = false;
    scene.add(backdrop);
    const shadowCatcher = new THREE.Mesh(
      new THREE.CircleGeometry(3.4, 48),
      new THREE.ShadowMaterial({ opacity: 0.38 }),
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = 0.005;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    /* floating pixel cubes */
    const cubeCount = 42;
    const cubes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.09),
      std("#a3e635", 0.4, 0.1, { emissive: "#3f6212", emissiveIntensity: 0.5 }),
      cubeCount,
    );
    const dummy = new THREE.Object3D();
    const cubeSeeds: { angle: number; radius: number; height: number; speed: number }[] = [];
    for (let i = 0; i < cubeCount; i++) {
      cubeSeeds.push({
        angle: (i / cubeCount) * Math.PI * 2 + (i % 5) * 0.23,
        radius: 2.0 + (i % 4) * 0.34,
        height: 0.5 + ((i * 37) % 30) / 10,
        speed: 0.12 + (i % 3) * 0.05,
      });
    }
    scene.add(cubes);
    stateRef.current.cubes = cubes;

    const resize = () => {
      const width = mount.clientWidth || 320;
      const height = mount.clientHeight || 320;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.fov = camera.aspect < 0.85 ? 46 : 38;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let firstFrame = true;
    const startedAt = performance.now();
    const loop = () => {
      raf = requestAnimationFrame(loop);
      try {
        const now = performance.now();
        const t = (now - startedAt) / 1000;
        const s = stateRef.current;
        if (s.autoRotate && !reduced) s.targetRot += 0.0038;
        s.currentRot += (s.targetRot - s.currentRot) * 0.09;
        s.currentTilt += (s.targetTilt - s.currentTilt) * 0.09;
        camera.position.z += (s.zoom - camera.position.z) * 0.08;
        camera.position.y = 2.1 + s.currentTilt * 1.6;
        camera.lookAt(0, 1.7, 0);
        backdrop.rotation.z = t * 0.05;

        cubeSeeds.forEach((seed, i) => {
          const a = seed.angle + t * seed.speed;
          dummy.position.set(
            Math.cos(a) * seed.radius,
            seed.height + Math.sin(t * 1.3 + i) * 0.09,
            Math.sin(a) * seed.radius - 0.4,
          );
          dummy.rotation.set(t * 0.7 + i, t * 0.5, 0);
          dummy.updateMatrix();
          cubes.setMatrixAt(i, dummy.matrix);
        });
        cubes.instanceMatrix.needsUpdate = true;

        const built = s.character;
        if (built) {
          const idle = reduced ? 0 : Math.sin(t * 2.1) * 0.045;
          let jumpY = 0;
          let squash = 1;
          let spinOffset = 0;
          let danceSway = 0;
          let wave = 0;
          if (s.action) {
            const elapsed = (now - s.action.started) / 1000;
            if (s.action.kind === "jump") {
              const p = elapsed / 0.75;
              if (p >= 1) s.action = null;
              else {
                jumpY = Math.sin(p * Math.PI) * 0.72;
                squash = 1 - Math.sin(p * Math.PI) * 0.08;
              }
            } else if (s.action.kind === "spin") {
              const p = Math.min(1, elapsed / 0.95);
              const eased = 1 - Math.pow(1 - p, 3);
              spinOffset = eased * Math.PI * 2;
              jumpY = Math.sin(p * Math.PI) * 0.22;
              if (p >= 1) {
                s.targetRot += Math.PI * 2;
                s.currentRot += Math.PI * 2;
                s.action = null;
              }
            } else if (s.action.kind === "wave") {
              if (elapsed > 1.6) s.action = null;
              else wave = Math.sin(elapsed * 11) * 0.55;
            } else if (s.action.kind === "dance") {
              if (elapsed > 2.4) s.action = null;
              else {
                danceSway = Math.sin(elapsed * 7.5) * 0.14;
                jumpY = Math.abs(Math.sin(elapsed * 7.5)) * 0.16;
              }
            }
          }
          built.group.rotation.y = s.currentRot + spinOffset;
          built.group.position.y = 0.16 + jumpY;
          built.body.position.y = idle;
          built.body.scale.set(2 - squash > 1.08 ? 1.04 : 1, squash, 1);
          built.body.rotation.z = danceSway;
          built.head.rotation.y = reduced ? 0 : Math.sin(t * 0.9) * 0.1;
          built.head.rotation.z = danceSway * 0.7;
          built.armL.rotation.z = -0.28 - danceSway * 2.2;
          built.armR.rotation.z =
            wave !== 0 ? 2.55 + wave : 0.28 + danceSway * 2.2;
          if (built.halo) {
            built.halo.position.y = 1.08 + Math.sin(t * 2.4) * 0.05;
            built.halo.rotation.z = Math.sin(t * 1.6) * 0.12;
          }
          built.wings.forEach((wing, i) => {
            wing.rotation.z = (i === 0 ? -1 : 1) * (0.08 + Math.sin(t * 3.2) * 0.1);
          });
        }
        renderer.render(scene, camera);
        if (firstFrame) {
          firstFrame = false;
          setReady(true);
        }
      } catch {
        /* keep the loop alive; poster stays visible if rendering fails */
      }
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      if (stateRef.current.character) {
        disposeGroup(stateRef.current.character.group);
        stateRef.current.character = null;
      }
      disposeGroup(scene);
      pmrem.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      stateRef.current.scene = null;
    };
  }, []);

  /* rebuild the character when the roster pick changes */
  useEffect(() => {
    const s = stateRef.current;
    if (!s.scene) return;
    if (s.character) {
      s.scene.remove(s.character.group);
      disposeGroup(s.character.group);
    }
    const built = buildCharacter(config);
    built.group.position.y = 0.16;
    s.scene.add(built.group);
    s.character = built;
    const color = new THREE.Color(RARITY_META[config.tier].color);
    if (s.ringMat) {
      s.ringMat.color.copy(color);
      s.ringMat.emissive.copy(color);
    }
    if (s.rimLight) s.rimLight.color.copy(color);
    if (s.cubes && s.cubes.material instanceof THREE.MeshStandardMaterial) {
      s.cubes.material.color.copy(color);
      s.cubes.material.emissive.copy(color).multiplyScalar(0.35);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    stateRef.current.targetRot += dx * 0.012;
    stateRef.current.targetTilt = Math.max(
      -0.55,
      Math.min(0.55, stateRef.current.targetTilt + dy * 0.004),
    );
  }
  function endDrag(event: PointerEvent<HTMLDivElement>) {
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
  }

  function runAction(kind: ActionKind, label: string) {
    stateRef.current.action = { kind, started: performance.now() };
    setActionLabel(label);
  }

  function step(direction: number) {
    setIndex((i) => (i + direction + CHARACTERS.length) % CHARACTERS.length);
    setActionLabel("");
  }

  const stage = (
    <div
      className="pixel-frame relative overflow-hidden bg-black"
      style={{
        ["--frame" as string]: meta.color,
        boxShadow: meta.glow === "none" ? undefined : meta.glow,
        background: `radial-gradient(circle at 50% 34%, ${meta.color}33 0%, #101a10 46%, #050505 100%)`,
      }}
    >
      {/* Poster art shows instantly and fades out on the first 3D frame,
          so the stage never flashes black while WebGL warms up. */}
      <img
        src={heroSkull}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          ready && !failed ? "opacity-0" : "opacity-90"
        }`}
      />
      <div
        ref={mountRef}
        role="application"
        tabIndex={0}
        aria-label={`3D character stage. ${config.name}, ${config.tier}. Drag sideways to rotate, use arrow keys to rotate, plus and minus to zoom.`}
        className={`relative w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ${
          variant === "hero" ? "aspect-[4/5] max-h-[520px] sm:aspect-square" : "aspect-[4/5] max-h-[600px] sm:aspect-square"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") stateRef.current.targetRot -= 0.45;
          else if (event.key === "ArrowRight") stateRef.current.targetRot += 0.45;
          else if (event.key === "+" || event.key === "=")
            setZoom((z) => Math.max(5.4, z - 0.7));
          else if (event.key === "-") setZoom((z) => Math.min(9.6, z + 0.7));
          else return;
          event.preventDefault();
        }}
      />
      <span
        className="font-pixel absolute left-3 top-3 px-2 py-1 text-[9px]"
        style={{ background: meta.color, color: meta.ink }}
      >
        {config.tier.toUpperCase()} · UNIQUE RARITY
      </span>
      <span className="font-pixel absolute right-3 top-3 bg-black/80 px-2 py-1 text-[9px] text-[var(--cyan)]">
        3D · DRAG TO SPIN
      </span>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-3 pt-10">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous 3D character"
          className="pixel-btn shrink-0 border-2 border-[var(--border)] bg-black/80 px-3 py-2.5 font-pixel text-[10px] text-[var(--text)]"
        >
          ◂ PREV
        </button>
        <p className="min-w-0 text-center" aria-live="polite">
          <span className="font-display block truncate text-lg leading-tight sm:text-2xl" style={{ color: meta.color }}>
            {config.name.toUpperCase()}
          </span>
          <span className="text-xs font-semibold text-[var(--dim)]">
            {index + 1} of {CHARACTERS.length} previews · one of 3,333
          </span>
        </p>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next 3D character"
          className="pixel-btn shrink-0 border-2 border-[var(--border)] bg-black/80 px-3 py-2.5 font-pixel text-[10px] text-[var(--text)]"
        >
          NEXT ▸
        </button>
      </div>
      {failed && (
        <p className="absolute inset-x-3 top-12 bg-black/85 px-3 py-2 text-center text-sm font-semibold" role="status">
          3D could not start on this device. The crew art below still shows every look.
        </p>
      )}
    </div>
  );

  const controls = (
    <div className="mt-4" role="group" aria-label="Character actions">
      <div className="grid grid-cols-4 gap-2">
      {(
        [
          ["wave", "WAVE"],
          ["jump", "JUMP"],
          ["spin", "SPIN"],
          ["dance", "DANCE"],
        ] as [ActionKind, string][]
      ).map(([kind, label]) => (
        <button
          key={kind}
          type="button"
          onClick={() => runAction(kind, `${config.name} ${label.toLowerCase()}s.`)}
          aria-label={`Make ${config.name} ${label.toLowerCase()}`}
          className="pixel-btn px-1 py-2.5 font-pixel text-[10px] text-black"
          style={{ background: meta.color }}
        >
          {label}
        </button>
      ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => {
          stateRef.current.targetRot -= Math.PI / 3;
        }}
        aria-label="Rotate character left"
        className="pixel-btn flex-1 border-2 border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-pixel text-[10px]"
      >
        ⟲ LEFT
      </button>
      <button
        type="button"
        onClick={() => {
          stateRef.current.targetRot += Math.PI / 3;
        }}
        aria-label="Rotate character right"
        className="pixel-btn flex-1 border-2 border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-pixel text-[10px]"
      >
        RIGHT ⟳
      </button>
      <button
        type="button"
        onClick={() => setZoom((z) => Math.max(5.4, z - 0.7))}
        aria-label="Zoom in on character"
        className="pixel-btn flex-1 border-2 border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-pixel text-[10px]"
      >
        ZOOM +
      </button>
      <button
        type="button"
        onClick={() => setZoom((z) => Math.min(9.6, z + 0.7))}
        aria-label="Zoom out from character"
        className="pixel-btn flex-1 border-2 border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-pixel text-[10px]"
      >
        ZOOM −
      </button>
      <button
        type="button"
        onClick={() => setAutoRotate((v) => !v)}
        aria-pressed={autoRotate}
        className="pixel-btn flex-1 border-2 border-[var(--border)] bg-[var(--surface)] px-2 py-2.5 font-pixel text-[10px]"
      >
        {autoRotate ? "PAUSE TURN" : "AUTO TURN"}
      </button>
      </div>
      <span className="sr-only" role="status">
        {actionLabel}
      </span>
    </div>
  );

  if (variant === "hero") {
    return (
      <div className="mx-auto w-full max-w-[420px] lg:max-w-none">
        {stage}
        {controls}
        <p className="mt-3 text-center text-sm text-[var(--dim)]">
          Drag {config.name} around, make it wave, jump, spin or dance. Every one
          of the 3,333 is a 3D interactive character with its own unique rarity.
        </p>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
      <div>
        {stage}
        {controls}
      </div>
      <div>
        <article
          className="bg-[var(--surface)] p-5"
          style={{
            boxShadow:
              meta.glow === "none"
                ? `inset 0 6px 0 0 ${meta.color}`
                : `inset 0 6px 0 0 ${meta.color}, ${meta.glow}`,
          }}
          aria-live="polite"
        >
          <p className="font-pixel text-[10px] leading-relaxed" style={{ color: meta.color }}>
            {config.tier.toUpperCase()} · UNIQUE RARITY
          </p>
          <h3 className="font-display mt-2 text-2xl leading-tight sm:text-3xl">
            {config.name.toUpperCase()}
          </h3>
          <p className="mt-2 leading-relaxed text-[var(--dim)]">{config.blurb}</p>
          <ul className="mt-4 grid gap-1.5 text-sm font-semibold" aria-label={`${config.name} traits`}>
            {config.traits.map((trait) => (
              <li key={trait} className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block h-2 w-2 shrink-0" style={{ background: meta.color }} />
                {trait}
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-4 gap-1.5 text-center" aria-label="Rarity tiers, common to legendary">
            {TIERS.map((tier) => (
              <span
                key={tier}
                aria-current={tier === config.tier ? "true" : undefined}
                className={`px-1 py-1.5 text-[10px] font-bold uppercase ${
                  tier === config.tier ? "" : "opacity-40"
                }`}
                style={{ background: RARITY_META[tier].color, color: RARITY_META[tier].ink }}
              >
                {tier}
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
            This exact trait combination belongs to this character alone. That is
            what unique rarity means across the 3,333: no two characters share
            the same look, and every one can be turned, posed and played with
            in 3D.
          </p>
          {onPick && (
            <button
              type="button"
              onClick={() => onPick(config.studioIndex)}
              className="pixel-btn mt-5 w-full px-4 py-3 font-pixel text-[10px] text-black"
              style={{ background: meta.color }}
            >
              MAKE WITH THIS LOOK
            </button>
          )}
        </article>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Choose a 3D character">
          {CHARACTERS.map((character, i) => {
            const tierMeta = RARITY_META[character.tier];
            return (
              <button
                key={character.name}
                type="button"
                onClick={() => setIndex(i)}
                aria-pressed={index === i}
                aria-label={`Show ${character.name}, ${character.tier}, in 3D`}
                className="border-2 bg-[var(--surface)] px-2 py-3 text-left"
                style={{
                  borderColor: index === i ? tierMeta.color : "var(--border)",
                  boxShadow: `inset 0 5px 0 0 ${tierMeta.color}`,
                }}
              >
                <span className="block text-[13px] font-bold leading-tight">{character.name}</span>
                <span className="mt-1 block text-[10px] font-bold uppercase" style={{ color: tierMeta.color }}>
                  {character.tier}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
