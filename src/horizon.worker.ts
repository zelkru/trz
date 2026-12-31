import { createHorizon, type HorizonState } from "./horizon";

let update: ReturnType<typeof createHorizon> = null;

addEventListener("message", (e: MessageEvent<OffscreenCanvas | HorizonState>) => {
  if (e.data instanceof OffscreenCanvas) {
    update = createHorizon(e.data);
    if (!update) postMessage("unsupported");
  } else {
    update?.(e.data);
  }
});
