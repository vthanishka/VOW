import type { ImageAsset } from "@/lib/types";

export const IMAGE_DRAG_TYPE = "application/x-vow-image";

/** The picture being dragged now. Browsers hide what's being dragged until it's dropped, and the preview needs it sooner. */
export const dragged: { image: ImageAsset | null } = { image: null };
