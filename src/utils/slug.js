export const generateSlug = (title) => {
  if (!title) return '';
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove diacritics
    .replace(/[đĐ]/g, 'd')
    .replace(/([^a-z0-9\s-]|_)+/g, '') // Remove special chars
    .trim()
    .replace(/\s+/g, '-') // Replace space with hyphen
    .replace(/-+/g, '-'); // Collapse multiple hyphens
};
