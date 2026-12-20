/** Downscale a user-chosen photo to a compact JPEG data URL (local mode stores it in the DB). */
export async function fileToDataUrl(file: File, maxSide = 900, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", quality);
}

/** In AWS mode store a stable object path, not an expiring presigned URL. */
export async function storePortfolioPhoto(file: File, id: string): Promise<{ imageUrl?: string; storagePath?: string }> {
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) throw new Error("Choose an image smaller than 10 MB.");
  const imageUrl = await fileToDataUrl(file);
  const { awsMode, configureAws } = await import("./aws-config");
  if (!awsMode) return { imageUrl };
  await configureAws();
  const { uploadData } = await import("aws-amplify/storage");
  const blob = await (await fetch(imageUrl)).blob();
  const result = await uploadData({
    path: ({ identityId }) => {
      if (!identityId) throw new Error("Sign in before uploading.");
      return `portfolio/${identityId}/${id}.jpg`;
    },
    data: blob, options: { contentType: "image/jpeg" },
  }).result;
  return { storagePath: result.path };
}
export async function getPortfolioImageUrl(path: string) {
  const { configureAws } = await import("./aws-config");
  await configureAws();
  const { getUrl } = await import("aws-amplify/storage");
  return (await getUrl({ path, options: { expiresIn: 900 } })).url.toString();
}
export async function removePortfolioPhoto(path: string) {
  const { configureAws } = await import("./aws-config");
  await configureAws();
  const { remove } = await import("aws-amplify/storage");
  await remove({ path });
}
