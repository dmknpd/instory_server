import sharp from 'sharp';

export async function resizeToWebP(
  input: string,
  output: string,
  width: number,
  quality: number,
): Promise<void> {
  await sharp(input)
    .resize(width, undefined, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality })
    .toFile(output);
}
