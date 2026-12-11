export const COMMON_WEAK_PINS = [
  "0000",
  "1111",
  "1234",
  "4321",
  "000000",
  "111111",
  "222222",
  "333333",
  "444444",
  "555555",
  "666666",
  "777777",
  "888888",
  "999999",
  "123456",
  "654321",
  "012345",
  "543210",
  "234567",
  "345678",
  "456789",
  "987654",
  "876543",
  "765432",
  "121212",
  "112233",
  "123123",
];

const TRIVIAL_PIN_SET = new Set(COMMON_WEAK_PINS);

/**
 * Validate that a PIN is exactly 6 digits and not trivial, sequential, or repeated
 * in EVERY environment.
 */
export function validateStrongSixDigitPin(pin: string): string | null {
  if (!/^\d{6}$/.test(pin)) {
    return "PIN poore 6 digits ka hona chahiye.";
  }

  const isSequentialAsc = "0123456789012345".includes(pin);
  const isSequentialDesc = "9876543210987654".includes(pin);
  const isRepeatedDigit = /^(\d)\1{5}$/.test(pin);
  const isRepeatingPattern =
    /^(\d{2})\1{2}$/.test(pin) || /^(\d{3})\1$/.test(pin);

  if (
    TRIVIAL_PIN_SET.has(pin) ||
    isSequentialAsc ||
    isSequentialDesc ||
    isRepeatedDigit ||
    isRepeatingPattern
  ) {
    return "Yeh PIN bahut aasan hai (jaise 123456 ya 111111). Majboot 6-digit PIN rakhein.";
  }

  return null;
}
