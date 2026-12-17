import sharp from 'sharp';

export async function GET() {
  const image = await sharp('public/lunar-study.jpg').resize(1200).webp({quality:82}).toBuffer();
  return new Response(new Uint8Array(image), {headers:{'Content-Type':'image/webp'}});
}
