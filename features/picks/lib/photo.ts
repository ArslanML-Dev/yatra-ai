// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { MAX_PHOTO_BYTES } from "./pick";

const LONGEST = 1200;
const SMALLEST = 480;

const toJpeg = (canvas: HTMLCanvasElement, quality: number) => new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));

/**
 * Makes a phone photo small enough to send. Drawing it again leaves out
 * everything hidden in the file: where it was taken, when, and on what phone.
 * Throws with a sentence for the traveller.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!image) throw new Error("This phone can't open that photo. Try a JPG or PNG, or a screenshot of it.");
  if (Math.min(image.width, image.height) < SMALLEST) throw new Error("That photo is too small to look good. Choose a bigger one.");
  const canvas = document.createElement("canvas");
  for (let longest = LONGEST; longest >= 700; longest -= 200) {
    const scale = Math.min(1, longest / Math.max(image.width, image.height));
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const ink = canvas.getContext("2d")!;
    ink.fillStyle = "#fff";
    ink.fillRect(0, 0, canvas.width, canvas.height);
    ink.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.58]) {
      const jpeg = await toJpeg(canvas, quality);
      if (jpeg && jpeg.size <= MAX_PHOTO_BYTES) {
        image.close();
        return jpeg;
      }
    }
  }
  image.close();
  throw new Error("That photo couldn't be made small enough. Try another one.");
}

export async function toBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
