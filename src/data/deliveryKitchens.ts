/** Explicit delivery-kitchen labels only: multiple brands or long names do not prove absence of seating. */
export function isDeliveryKitchen(name: string): boolean {
  return /\b(?:dark|ghosts?|cloud|virtual|delivery)[\s-]+kitchens?\b|\bdeliveroo[\s-]+editions\b/i.test(name);
}