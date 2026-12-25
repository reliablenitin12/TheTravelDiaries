export function isPhonePeMobile(userAgent = navigator.userAgent) {
  return /iPhone|iPad|iPod|Android/i.test(userAgent);
}

export function openPhonePeApp(href: string) {
  window.location.assign(href);
}
