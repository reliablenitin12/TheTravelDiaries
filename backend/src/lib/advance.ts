export const SEAT_BOOKING_PAISE = 100;

export function advancePerPersonPaise(_unitPricePaise?: number) {
  return SEAT_BOOKING_PAISE;
}

export function advanceForTravellers(_unitPricePaise: number, travellerCount: number) {
  return SEAT_BOOKING_PAISE * Math.max(1, travellerCount);
}
