export type DestinationPhoto = {
  url: string;
  alt: string;
};

export function destinationPhotos(destination: {
  name: string;
  heroImageUrl?: string | null;
  images?: { url: string; alt?: string | null }[];
}): DestinationPhoto[] {
  const photos: DestinationPhoto[] = [];
  const seen = new Set<string>();
  function add(url?: string | null, alt?: string | null) {
    const value = url?.trim();
    if (!value || seen.has(value)) return;
    seen.add(value);
    photos.push({ url: value, alt: alt?.trim() || destination.name });
  }
  for (const image of destination.images ?? []) add(image.url, image.alt);
  add(destination.heroImageUrl, destination.name);
  return photos;
}
