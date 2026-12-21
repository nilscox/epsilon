const numberFormat = new Intl.NumberFormat('fr', { maximumFractionDigits: 10 });

// French typography: keeps ? ! : ; » % ° attached to the previous word.
export function glueFrenchPunctuation(text: string) {
  return text.replace(/ ([?!:;»%°])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

// The narrow no-break space used as thousands separator is not in the PDF font: use a regular no-break space.
export function formatNumber(value: number) {
  return numberFormat.format(value).replace(/\u202f/g, '\u00a0');
}
