// French typography: keeps ? ! : ; » % ° attached to the previous word.
export function glueFrenchPunctuation(text: string) {
  return text.replace(/ ([?!:;»%°])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
}
