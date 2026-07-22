export const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const buildSearchRegex = (search: string): RegExp =>
  new RegExp(escapeRegExp(search.trim()), "i");
