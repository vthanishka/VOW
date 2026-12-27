cutout.onnx finds the subject of a photo, for "Remove background" and stickers.
It is IS-Net (general use) by Xuebin Qin and others, from https://github.com/xuebinqin/DIS, licensed under Apache 2.0
(https://www.apache.org/licenses/LICENSE-2.0), as converted to ONNX by https://github.com/danielgatis/rembg (MIT).
Changed for VOW: weights stored as 8-bit numbers to make the download smaller, any input size, and only the final output kept.
If this file changes, change MODEL_BYTES and SHELF in lib/cutout.worker.ts too.
