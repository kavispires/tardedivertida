/**
 * Returns the full image URL for a given card ID and source type.
 *
 * This hook constructs the image URL by replacing hyphens in the `cardId` with slashes,
 * appending the `.jpg` extension, and prefixing it with the base URL determined by the `source`.
 *
 * @param cardId - The unique identifier of the card, with hyphens to be replaced by slashes.
 * @param source - The source type for the image, either `'images'` or `'classic'`. Defaults to `'images'`.
 * @returns The complete URL string for the card image.
 */
export function useTDImageCardUrl(cardId: string, source: 'images' | 'classic'): string {
  const prefixUrl = import.meta.env.VITE__TD_BASE_URL;

  const imageURL = cardId.replace(/-/g, '/');

  if (source === 'classic') {
    const tdImagesClassicBaseUrl = import.meta.env.VITE__TD_CLASSIC;
    return `${prefixUrl}/${tdImagesClassicBaseUrl}/${imageURL}.jpg`;
  }

  if (imageURL.startsWith('td')) {
    const tdImageDecksBaseUrl = import.meta.env.VITE__TD_IMAGES_DECKS;
    return `${prefixUrl}/${tdImageDecksBaseUrl}/${imageURL}.jpg`;
  }

  const tdCardImagesBaseUrl = import.meta.env.VITE__TD_IMAGES;
  return `${prefixUrl}/${tdCardImagesBaseUrl}/${imageURL}.jpg`;
}
