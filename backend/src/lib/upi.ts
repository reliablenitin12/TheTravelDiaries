export function isUpiId(value: string) {
  return /^[\w.-]{2,}@[\w.-]{2,}$/.test(value.trim());
}

export function rupeesFromPaise(paise: number) {
  return (Math.max(0, paise) / 100).toFixed(2);
}

function encodeUpiValue(value: string) {
  return encodeURIComponent(value).replace(/%40/g, "@");
}

export function upiQuery(input: { upiId: string; payeeName: string; amountPaise: number; bookingNumber: string }) {
  const fields: Array<[string, string]> = [
    ["pa", input.upiId.trim()],
    ["pn", input.payeeName.trim() || "The Travel Diaries"],
    ["am", rupeesFromPaise(input.amountPaise)],
    ["cu", "INR"],
    ["tn", `Seat booking ${input.bookingNumber}`],
    ["tr", input.bookingNumber.replace(/[^A-Za-z0-9]/g, "").slice(0, 35)],
  ];
  return fields.map(([key, value]) => `${key}=${encodeUpiValue(value)}`).join("&");
}

export function upiIntents(input: { upiId: string; payeeName: string; amountPaise: number; bookingNumber: string }) {
  const query = upiQuery(input);
  return {
    upi: `upi://pay?${query}`,
    phonepe: `phonepe://pay?${query}`,
  };
}
