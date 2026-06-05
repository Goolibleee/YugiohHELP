import type { Card } from '../types/game';

const API_BASE = 'https://db.ygoprodeck.com/api/v7';

const cache = new Map<string, Card>();

export async function fetchCardByName(name: string): Promise<Card | null> {
  if (cache.has(name)) return cache.get(name)!;

  try {
    const res = await fetch(`${API_BASE}/cardinfo.php?name=${encodeURIComponent(name)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const cardData = data.data[0];
    
    const card: Card = {
      id: cardData.id,
      name: cardData.name,
      type: cardData.type,
      race: cardData.race,
      attribute: cardData.attribute,
      level: cardData.level,
      atk: cardData.atk,
      def: cardData.def,
      desc: cardData.desc,
      imageUrl: cardData.card_images[0].image_url,
      smallImageUrl: cardData.card_images[0].image_url_small,
    };
    
    cache.set(name, card);
    return card;
  } catch {
    return null;
  }
}

export async function fetchCardsByNames(names: string[]): Promise<Card[]> {
  const uniqueNames = [...new Set(names)];
  const results = await Promise.all(uniqueNames.map(name => fetchCardByName(name)));
  return results.filter((c): c is Card => c !== null);
}

export async function searchCardsByName(query: string): Promise<Card[]> {
  if (!query.trim()) return [];
  try {
    const res = await fetch(`${API_BASE}/cardinfo.php?fname=${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.data.map((cardData: any) => ({
      id: cardData.id,
      name: cardData.name,
      type: cardData.type,
      race: cardData.race,
      attribute: cardData.attribute,
      level: cardData.level,
      atk: cardData.atk,
      def: cardData.def,
      desc: cardData.desc,
      imageUrl: cardData.card_images[0].image_url,
      smallImageUrl: cardData.card_images[0].image_url_small,
    }));
  } catch {
    return [];
  }
}

export async function fetchArchetypes(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE}/archetypes.php`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.map((a: any) => a.archetype_name as string);
  } catch {
    return [];
  }
}

export async function fetchCardsByArchetype(archetype: string): Promise<Card[]> {
  if (!archetype.trim()) return [];
  try {
    const res = await fetch(`${API_BASE}/cardinfo.php?archetype=${encodeURIComponent(archetype)}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.data.map((cardData: any) => ({
      id: cardData.id,
      name: cardData.name,
      type: cardData.type,
      race: cardData.race,
      attribute: cardData.attribute,
      level: cardData.level,
      atk: cardData.atk,
      def: cardData.def,
      desc: cardData.desc,
      imageUrl: cardData.card_images[0].image_url,
      smallImageUrl: cardData.card_images[0].image_url_small,
    }));
  } catch {
    return [];
  }
}