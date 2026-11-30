// The hands in the three-dimensional world: held keys (WASD or the arrows) walk the wanderer the way the camera looks, Shift runs, Q and
// E turn the camera; a drag on the screen turns and tilts it, a pinch or the wheel brings it in or out, and a touch that does not move
// is a tap. A gamepad's left stick walks and its right stick turns the camera.
export interface Hands3d {
  // Where the hands push, relative to the camera (x to the right, z ahead), and whether to run.
  read(): {
    readonly push: { readonly x: number; readonly z: number };
    readonly run: boolean;
    readonly turn: number;
    readonly tilt: number;
  };
  stop(): void;
}

export interface Hands3dTargets {
  readonly orbit: (yaw: number, pitch: number) => void;
  readonly tap: (clientX: number, clientY: number) => void;
  readonly zoom: (by: number) => void;
}

const walkKeys: Readonly<Record<string, readonly [number, number]>> = {
  ArrowDown: [0, -1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyS: [0, -1],
  KeyW: [0, 1],
};

interface Press {
  readonly id: number;
  moved: number;
  x: number;
  y: number;
}

export function attachHands3d(
  page: Window,
  screen: HTMLElement,
  targets: Hands3dTargets,
  pads: () => readonly (Gamepad | null)[] = () => [],
): Hands3d {
  const held = new Set<string>();
  const presses = new Map<number, Press>();
  let pinch = 0;
  const typing = (event: Event): boolean =>
    event.target instanceof HTMLInputElement;
  const down = (event: KeyboardEvent): void => {
    if (!typing(event)) held.add(event.code);
  };
  const up = (event: KeyboardEvent): void => void held.delete(event.code);
  const blur = (): void => held.clear();
  const pointerDown = (event: PointerEvent): void => {
    presses.set(event.pointerId, {
      id: event.pointerId,
      moved: 0,
      x: event.clientX,
      y: event.clientY,
    });
  };
  const pointerMove = (event: PointerEvent): void => {
    const press = presses.get(event.pointerId);
    if (press === undefined) return;
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    press.x = event.clientX;
    press.y = event.clientY;
    press.moved += Math.abs(dx) + Math.abs(dy);
    if (presses.size >= 2) {
      const [a, b] = [...presses.values()];
      const apart =
        a === undefined || b === undefined
          ? 0
          : Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0 && apart > 0) targets.zoom(Math.log(pinch / apart));
      pinch = apart;
      return;
    }
    if (press.moved > 8) targets.orbit(-dx * 0.006, dy * 0.004);
  };
  const pointerUp = (event: PointerEvent): void => {
    const press = presses.get(event.pointerId);
    presses.delete(event.pointerId);
    if (presses.size < 2) pinch = 0;
    if (press !== undefined && press.moved <= 8 && presses.size === 0)
      targets.tap(event.clientX, event.clientY);
  };
  const wheel = (event: WheelEvent): void => {
    event.preventDefault();
    targets.zoom(event.deltaY * 0.0015);
  };
  page.addEventListener("keydown", down);
  page.addEventListener("keyup", up);
  page.addEventListener("blur", blur);
  screen.addEventListener("pointerdown", pointerDown);
  screen.addEventListener("pointermove", pointerMove);
  screen.addEventListener("pointerup", pointerUp);
  screen.addEventListener("pointercancel", pointerUp);
  screen.addEventListener("wheel", wheel, { passive: false });
  return {
    read() {
      let x = 0;
      let z = 0;
      for (const code of held) {
        const [kx, kz] = walkKeys[code] ?? [0, 0];
        x += kx;
        z += kz;
      }
      let turn = (held.has("KeyE") ? 1 : 0) - (held.has("KeyQ") ? 1 : 0);
      let tilt = 0;
      const pad = pads().find((one) => one !== null && one.connected);
      if (pad !== undefined && pad !== null) {
        const axis = (index: number): number => {
          const value = pad.axes[index] ?? 0;
          return Math.abs(value) < 0.15 ? 0 : value;
        };
        x += axis(0);
        z -= axis(1);
        turn += axis(2);
        tilt += axis(3);
      }
      const length = Math.hypot(x, z);
      const scale = length > 1 ? 1 / length : 1;
      return {
        push: { x: x * scale, z: z * scale },
        run:
          held.has("ShiftLeft") ||
          held.has("ShiftRight") ||
          (pad?.buttons[0]?.pressed ?? false),
        tilt,
        turn,
      };
    },
    stop() {
      page.removeEventListener("keydown", down);
      page.removeEventListener("keyup", up);
      page.removeEventListener("blur", blur);
      screen.removeEventListener("pointerdown", pointerDown);
      screen.removeEventListener("pointermove", pointerMove);
      screen.removeEventListener("pointerup", pointerUp);
      screen.removeEventListener("pointercancel", pointerUp);
      screen.removeEventListener("wheel", wheel);
    },
  };
}
