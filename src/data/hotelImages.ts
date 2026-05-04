/** Curated hotel & resort photography (Unsplash) — illustrative pairing per stay card. */
export const HOTEL_STOCK_IMAGES = [
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1445019980597-94fa608832fc?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1590490360182-c33d57733454?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1566665797739-1674ab7b6518?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1631049307264-da0ec9a7035b?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1596436889106-bd35056693f3?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1631049552057-403cdb8f0656?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1590381105924-c72589b9ef3f?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1584132967334-10ddb056de27?auto=format&fit=crop&w=960&q=82',
  'https://images.unsplash.com/photo-1555854877-baa0e642b798?auto=format&fit=crop&w=960&q=82',
] as const;

function hashPick(id: string, mod: number): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % mod;
}

export function hotelImageForStayId(id: string): string {
  return HOTEL_STOCK_IMAGES[hashPick(id, HOTEL_STOCK_IMAGES.length)]!;
}
