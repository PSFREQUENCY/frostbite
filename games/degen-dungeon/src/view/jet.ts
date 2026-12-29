import type { Group } from "three";

import { one } from "./kit/kit.ts";

// A jet for Nakasato Airport (`airport.ts`), modelled (`kit/`), nose to -z, in its airline's colour.
export const jetOf = (livery: string): Group => one("jet", livery);
