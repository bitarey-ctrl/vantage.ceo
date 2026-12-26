const PREFERENCE = /\b(prefer|would rather|ideally|we'?d like|rather not|if possible|hope to|want to avoid)\b/i;
export function limitStrength(text, strength) {
  return strength === 'preference' || (strength !== 'hard' && PREFERENCE.test(text)) ? 'preference' : 'hard';
}
