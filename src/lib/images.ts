// Legacy-CDN images come in -640w / -1280w / -1920w variants; serve the width the layout needs.
const VARIANT = /-(\d{3,4})w(\.(?:jpe?g|png|webp))$/i;

export function responsive(url: string, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  if (!url || !url.includes('irp.cdn-website.com') || !VARIANT.test(url)) return { src: url };
  const at = (w: number) => url.replace(VARIANT, `-${w}w$2`);
  return { src: at(1280), srcSet: `${at(640)} 640w, ${at(1280)} 1280w, ${at(1920)} 1920w`, sizes };
}

export const SIZES = {
  full: '(max-width: 1080px) 100vw, 66vw',
  third: '(max-width: 720px) 100vw, (max-width: 1080px) 50vw, 33vw',
  card: '(max-width: 720px) 100vw, (max-width: 1080px) 50vw, 25vw',
  half: '(max-width: 720px) 50vw, 25vw',
  thumb: '120px',
};
