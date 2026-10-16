import type { RendererImageAsset } from "@the-mapper/renderer";

export async function rendererImageFromFile(file: File, id: string): Promise<RendererImageAsset> {
  if (!file.type.startsWith("image/") && !file.name.toLowerCase().endsWith(".svg")) {
    throw new Error("Choose an SVG, PNG, WebP, or JPEG image.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("The image has no dimensions.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot prepare images.");
    const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
    return {
      id,
      image: context.getImageData(0, 0, canvas.width, canvas.height),
      pixelRatio: 2,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
