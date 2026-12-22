const numberFormat = new Intl.NumberFormat('fr', { maximumFractionDigits: 10 });
const yearFormat = new Intl.NumberFormat('fr', { useGrouping: false });

// French typography: keeps ? ! : ; » % ° attached to the previous word.
export function glueFrenchPunctuation(text: string) {
  return text.replace(/ ([?!:;»%°])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}

// The narrow no-break space used as thousands separator is not in the PDF font: use a regular no-break space.
export function formatNumber(value: number) {
  return minusSign(numberFormat.format(value).replace(/\u202f/g, '\u00a0'));
}

// A date has no unit, but its bounds are a number of years.
export function boundUnit(card: { kind: string; unit: string }, bound: number) {
  if (card.kind !== 'date') {
    return card.unit;
  }

  return bound >= 2 ? 'ans' : 'an';
}

// A year is written without thousands separator.
export function formatValue(card: { kind: string; value: number }) {
  return card.kind === 'date' ? minusSign(yearFormat.format(card.value)) : formatNumber(card.value);
}

function minusSign(text: string) {
  return text.replace(/-/g, '−');
}
