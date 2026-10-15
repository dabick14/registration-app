// Ghana numbers: 0XXXXXXXXX (10 digits) or +233XXXXXXXXX / 233XXXXXXXXX.
// Stored in the local 0XXXXXXXXX format.
export function normalizeGhPhone(input: string): string | null {
  let d = input.replace(/[\s\-().]/g, "");
  if (d.startsWith("+233")) d = "0" + d.slice(4);
  else if (d.startsWith("00233")) d = "0" + d.slice(5);
  else if (d.startsWith("233") && d.length === 12) d = "0" + d.slice(3);
  return /^0\d{9}$/.test(d) ? d : null;
}
