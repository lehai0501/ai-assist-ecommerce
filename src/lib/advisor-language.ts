export function fold(value: string) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
}

export function normalize(value: string) {
  return fold(value).replace(/[^a-z0-9]+/g, " ").trim();
}

function numericText(value: string) {
  return fold(value).replace(/₫/g, "d").replace(/\b(mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)\s+(thang|nam|ngay|trieu)\b/g,
    (_, number: string, unit: string) => `${({mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10} as Record<string, number>)[number]} ${unit}`);
}

export function parseBudget(value: string): number | null {
  const text = numericText(value);
  const shorthand = text.match(/\b(\d+)tr(\d{1,3})\b/);
  if (shorthand) return Number(shorthand[1]) * 1_000_000 + Number(`0.${shorthand[2]}`) * 1_000_000;
  const matches = [...text.matchAll(/(\d+(?:[.,]\d+)*)\s*(trieu|tr|k|nghin|ngan|vnd|dong|d)(?=$|[^a-z])/g)]
    .filter((match) => !(match[2] === "k" && /^(2|4|8)$/.test(match[1]) && !/(?:duoi|gia|ngan sach|toi da|tam|khoang)\s*$/.test(text.slice(0, match.index))));
  if (matches.length) {
    // A range such as 100-200k states an upper budget of 200k. The latest
    // amount also handles corrections such as "100k, à tối đa 150k".
    const match = matches.at(-1)!;
    const multiplier = /^(trieu|tr)$/.test(match[2]) ? 1_000_000 : /^(k|nghin|ngan)$/.test(match[2]) ? 1_000 : 1;
    const amount = multiplier === 1 ? Number(match[1].replace(/[.,]/g, "")) : Number(match[1].replace(",", "."));
    return Number.isFinite(amount) ? Math.round(amount * multiplier) : null;
  }
  const bare = text.match(/(?:ngan sach|budget|toi da|duoi|tam|khoang|chi co)\s*(\d{4,9})(?!\d)/)?.[1]
    || text.trim().match(/^\d{4,9}$/)?.[0];
  return bare ? Number(bare) : null;
}

export function durationRange(value: string): [number, number] | null {
  const text = numericText(value);
  const matches = [...text.matchAll(/(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|den)\s*(\d+(?:[.,]\d+)?))?\s*(thang|nam|ngay)\b/g)];
  const match = matches.at(-1);
  if (!match) return null;
  const multiplier = match[3] === "nam" ? 12 : match[3] === "ngay" ? 1 / 30 : 1;
  return [Math.max(1 / 30, Number(match[1].replace(",", ".")) * multiplier), Math.max(1 / 30, Number((match[2] || match[1]).replace(",", ".")) * multiplier)];
}

export function parseDurationMonths(value: string): number | null {
  const range = durationRange(value);
  return range ? Math.round(range[1] * 100) / 100 : null;
}

export function fitsDuration(value: string | undefined, months: number | null) {
  if (months === null) return true;
  const range = durationRange(value || "");
  return Boolean(range && months >= range[0] - 0.04 && months <= range[1] + 0.04);
}
