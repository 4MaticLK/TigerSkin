/* How much the 3D picture asks of the graphics card. A phone cannot draw what a computer can, so on one the game runs
   in "light" mode: no edge smoothing, smaller shadow pictures, and fewer blades of grass and far trees. A computer is
   never changed. GraphicsQuality.light is the one switch: it is set from the device when the game starts, and a
   settings entry can flip it later (it takes effect with the next region or scene that is built). */

const PHONE_SCREEN_SIDE = 900; // CSS pixels: the short side of a phone's screen is below this, a tablet's is not
const FEW_CORES = 4; // a device with this many processor cores or fewer is slow
const LITTLE_MEMORY = 4; // gigabytes, as the browser reports it (deviceMemory is rounded, and capped at 8)

function looksLikeAPhone() {
  const hasFingerOnly =
    matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
  if (!hasFingerOnly) return false;
  const shortSide = Math.min(screen.width, screen.height);
  const isSmallScreen = shortSide < PHONE_SCREEN_SIDE;
  const isWeak =
    navigator.hardwareConcurrency <= FEW_CORES || navigator.deviceMemory <= LITTLE_MEMORY;
  return isSmallScreen || isWeak;
}

export const GraphicsQuality = {
  light: looksLikeAPhone(),
  // sizes of shadow pictures in pixels (a square), what each size is in light mode
  shadowPicture(fullSize) {
    return this.light ? fullSize / 2 : fullSize;
  },
  // how many of a thing to make: its full number, or a share of it in light mode
  amount(fullCount, lightShare) {
    return this.light ? Math.round(fullCount * lightShare) : fullCount;
  },
};
