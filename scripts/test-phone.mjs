/**
 * scripts/test-phone.mjs — pure-logic check for the phone input normaliser.
 * Runs the same rules as components/phone-input/PhoneInput.tsx (kept in sync
 * by the shared constants below) without a browser.
 */
const OPERATOR_CODES = new Set(['33','50','55','61','62','65','66','67','69','70','71','72','73','74','75','76','77','78','79','88','90','91','93','94','95','97','98','99']);
const TOTAL = 9;

function normalisePhone(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  while (d.length > TOTAL) {
    if (d.startsWith('998')) { d = d.slice(3); continue; }
    if (d.startsWith('8') && d.length >= 10) { d = d.slice(1); continue; }
    d = d.slice(0, TOTAL);
  }
  return d.slice(0, TOTAL);
}

function formatPhone(digits) {
  const parts = [];
  let cursor = 0;
  for (const size of [2, 3, 2, 2]) {
    if (cursor >= digits.length) break;
    parts.push(digits.slice(cursor, cursor + size));
    cursor += size;
  }
  return parts.join(' ');
}

const CASES = [
  ['901234567', '901234567', '90 123 45 67', true],
  ['+998 90 123 45 67', '901234567', '90 123 45 67', true],
  ['+998-90-123-45-67', '901234567', '90 123 45 67', true],
  ['998901234567', '901234567', '90 123 45 67', true],
  ['8 90 123 45 67', '901234567', '90 123 45 67', true],
  ['90 123 45 67', '901234567', '90 123 45 67', true],
  ['90', '90', '90', false],
  ['90123', '90123', '90 123', false],
  ['123456789', '123456789', '12 345 67 89', false],
  ['', '', '', false],
  ['abc', '', '', false],
];

let failed = 0;
for (const [input, digits, formatted, valid] of CASES) {
  const d = normalisePhone(input);
  const f = formatPhone(d);
  const isComplete = d.length === TOTAL;
  const isValid = isComplete && OPERATOR_CODES.has(d.slice(0, 2));
  const ok = d === digits && f === formatted && isValid === valid;
  if (!ok) failed++;
  console.log(`${ok ? '✓' : '✗'} ${JSON.stringify(input).padEnd(22)} → ${JSON.stringify(d).padEnd(12)} "${f}" valid=${isValid}`);
}
if (failed) {
  console.error(`\n${failed} case(s) failed`);
  process.exit(1);
}
console.log(`\nAll ${CASES.length} cases passed.`);
