export type EnumOption<T extends string = string> = {
  value: T | "";
  label: string;
};

export function buildEnumLookup<T extends string>(options: EnumOption<T>[]): (value: T) => string {
  const map = new Map(options.map((o) => [o.value as string, o.label]));
  return (value: T) => map.get(value) ?? value;
}
