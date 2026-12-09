// Achica y recodifica una imagen a WebP en el navegador.
// Al redibujarla en un canvas se descartan los metadatos (EXIF, incluida la ubicación GPS).
export async function compressImage(file, { maxSize = 1600, square = false, quality = 0.8 } = {}) {
  const bitmap = await createImageBitmap(file); // aplica la rotación EXIF por defecto
  let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height, dw, dh;

  if (square) {
    const side = Math.min(sw, sh);
    sx = (sw - side) / 2;
    sy = (sh - side) / 2;
    sw = sh = side;
    dw = dh = Math.min(maxSize, side);
  } else {
    const ratio = Math.min(1, maxSize / Math.max(sw, sh));
    dw = Math.round(sw * ratio);
    dh = Math.round(sh * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = dw;
  canvas.height = dh;
  canvas.getContext("2d").drawImage(bitmap, sx, sy, sw, sh, 0, 0, dw, dh);
  bitmap.close?.();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (!blob) throw new Error("No se pudo procesar la imagen");
  return blob;
}