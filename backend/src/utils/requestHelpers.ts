export const getRouteParam = (value: string | string[]): string =>
  Array.isArray(value) ? value[0] : value;

export const getQueryValue = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;
