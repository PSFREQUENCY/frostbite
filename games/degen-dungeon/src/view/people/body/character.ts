import {
  Matrix4,
  type MeshStandardMaterial,
  Object3D,
  SkinnedMesh,
  Vector3,
} from "three";

import type { PersonId } from "../town.ts";
import { hairOf } from "../hair/hair.ts";
import type { Tone } from "../palette.ts";
import { clothsOf, sewn, type Wear } from "./cloths.ts";
import { faceOf, lookNames } from "./face.ts";
import { type Hands, handsOf } from "./hands.ts";
import { createMotion, type MotionInput } from "./motion.ts";
import { gaits, type MoveName } from "./moves.ts";
import { bindingsOf, coarser, giveLooks, personOf, shapeOf } from "./people.ts";
import { buildRig } from "./rig.ts";
import { skinsOf } from "./skins.ts";

// One of Nakasato's townspeople, whole (after Peaceful Savage's family): a person modelled and dressed (`art/people`), hung on a skeleton
// with every joint of their fingers, with a face that feels, eyes that look and hair that moves.
export interface Character extends Hands {
  readonly hero: PersonId;
  readonly height: number;
  // How high the hips stand over the feet.
  readonly legs: number;
  // Where a hand is in the world (for the gold line-work a hand-key draws).
  hand(side: "L" | "R"): Vector3;
  // Where one of its joints is in the world (a shoulder, say), for another's hand to find.
  joint(name: string): Vector3;
  // Puts the jacket on or takes it off.
  dress(jacket: boolean): void;
  place(x: number, z: number, heading: number): void;
  // Lifts the character off the ground by `offset` (the flight after the tree is lit; nothing, on the ground) and, flying, turns them
  // to the way they fly (`way`) and leans them into it.
  fly(offset: Vector3, way: number | null, lean: number): void;
  // Stands them at the middle of nothing, facing the front in a pose of their own, for as long as `paint` takes; then puts them back
  // as they were.
  pose(
    input: Pick<MotionInput, "expression" | "lookAt" | "pose">,
    paint: () => void,
  ): void;
  readonly root: Object3D;
  // Which movement is on them, if any (a wave, a dance: see moves.ts).
  doing(): MoveName | null;
  // How much they are talking (0 to 1); their lips shape words while they do.
  talk(much: number): void;
  update(input: MotionInput): void;
}

// How long they are given to settle into a pose, and how they are asked to, a frame at a time.
const settling = { dt: 0.05, frames: 44 } as const;

export interface CharacterOptions {
  readonly detail: number;
  readonly hairAmount: number;
  readonly tone: Tone;
  // A uniform instead of their own clothes (the beat cop's, a Vest's).
  readonly wear?: Wear;
}

const jacketParts = new Set(["jacket", "jacketKnit", "jacketMetal"]);
// What a jacket covers, which could show through it: bare arms, and the cuffs of a shirt.
const underJacket = new Set(["arms", "cuffs"]);
const faceParts = new Set(["face", "lash", "mouth"]);

export function buildCharacter(
  hero: PersonId,
  options: CharacterOptions,
): Character {
  const { detail, tone } = options;
  const person = personOf(hero);
  const rig = buildRig(person.build, {
    bindings: bindingsOf(person),
    legs: person.legs,
    offsets: person.offsets,
  });
  // No gold in the skin, and no galaxy in the hair: those were Peaceful Savage's family's own.
  const gold = { value: 0 };
  const galaxy = { value: 0 };
  const skins = skinsOf(person, tone, { gold });
  const cloths = clothsOf(hero, tone, options.wear);
  const stuffs: Readonly<Record<string, MeshStandardMaterial | undefined>> = {
    ...sewn(tone),
    ...cloths,
    ...skins,
  };
  const bones = person.names.map((name) => rig.boneIndex(name));
  const root = new Object3D();
  root.name = hero;
  root.add(rig.root);
  const still = new Matrix4();
  const meshes = new Map<string, SkinnedMesh>();
  const shirt = { all: 0, body: Number.POSITIVE_INFINITY };
  for (const part of person.parts) {
    const stuff = stuffs[part.name];
    if (stuff === undefined) continue;
    const shape = shapeOf(part, (packed) => bones[packed] ?? 0);
    if (faceParts.has(part.name)) giveLooks(shape, part, lookNames);
    if (part.first !== undefined) shirt.body = part.first;
    // In software a person is drawn in far fewer triangles; the shirt then keeps its sleeves under a jacket.
    if (detail === 0) {
      coarser(shape, faceParts.has(part.name) ? 0.009 : 0.022);
      shirt.body = Number.POSITIVE_INFINITY;
    }
    const mesh = new SkinnedMesh(shape, stuff);
    mesh.name = part.name;
    mesh.bind(rig.skeleton, still);
    mesh.frustumCulled = false;
    mesh.castShadow = part.name !== "lash" && part.name !== "mouth";
    mesh.receiveShadow = true;
    mesh.visible = !jacketParts.has(part.name);
    meshes.set(part.name, mesh);
    root.add(mesh);
  }
  const head = rig.joint("head");
  const face = faceOf(
    [...meshes.values()].filter((mesh) => faceParts.has(mesh.name)),
    head,
    person,
    tone,
    hero,
    detail,
  );
  const hair = hairOf(hero, head, person, tone, galaxy, {
    amount: options.hairAmount,
    detail,
  });
  const motion = createMotion(
    rig,
    face,
    hair,
    hero.length * 977 + hero.charCodeAt(0),
    gaits[hero],
  );
  const teeth = meshes.get("mouth")?.geometry;
  const hands = handsOf(rig, person, teeth, face);
  let last: MotionInput | null = null;
  return {
    ...hands,
    dress(jacket) {
      for (const [name, mesh] of meshes) {
        if (jacketParts.has(name)) mesh.visible = jacket;
        else if (underJacket.has(name)) mesh.visible = !jacket;
      }
      // Under a jacket the shirt's sleeves are not drawn.
      const top = meshes.get("top");
      shirt.all = top?.geometry.index?.count ?? 0;
      top?.geometry.setDrawRange(
        0,
        jacket ? Math.min(shirt.body, shirt.all) : shirt.all,
      );
    },
    doing: () => motion.doing(),
    hand(side) {
      return rig.joint(`wrist${side}`).getWorldPosition(new Vector3());
    },
    height: person.height,
    hero,
    legs: rig.legLength,
    joint(name) {
      return rig.joint(name).getWorldPosition(new Vector3());
    },
    place(x, z, heading) {
      rig.root.position.set(x, rig.root.position.y, z);
      rig.root.rotation.y = heading;
    },
    fly(offset, way, lean) {
      root.position.copy(offset);
      if (way !== null) rig.root.rotation.y = way;
      // Turned first, then leant: forward along the way they face.
      rig.root.rotation.order = "YXZ";
      rig.root.rotation.x = lean;
    },
    pose(input, paint) {
      const was = {
        at: rig.root.position.clone(),
        heading: rig.root.rotation.clone(),
        lift: root.position.clone(),
      };
      const settle = (how: MotionInput): void => {
        for (let k = 0; k < settling.frames; k += 1)
          motion.update({
            ...how,
            dt: settling.dt,
            speed: 0,
            time: 1 + k * settling.dt,
            turn: 0,
          });
        root.updateMatrixWorld(true);
      };
      const back = last;
      root.position.set(0, 0, 0);
      rig.root.position.set(0, 0, 0);
      rig.root.rotation.set(0, 0, 0);
      const again = motion.still();
      settle({
        ...input,
        dt: 0,
        ground: () => 0,
        poseArms: true,
        speed: 0,
        time: 0,
        turn: 0,
      });
      face.blink(0);
      face.settle(0);
      root.updateMatrixWorld(true);
      paint();
      root.position.copy(was.lift);
      rig.root.position.copy(was.at);
      rig.root.rotation.copy(was.heading);
      if (back === null) return;
      settle(back);
      again();
      motion.update({ ...back, dt: 0 });
      root.updateMatrixWorld(true);
    },
    root,
    talk(much) {
      face.talk(much);
    },
    update(input) {
      last = input;
      motion.update(input);
      rig.root.updateMatrixWorld(true);
    },
  };
}
