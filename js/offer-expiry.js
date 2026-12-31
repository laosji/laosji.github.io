// Both offer lists import this module. Browsers execute it once per document.
const cards = document.querySelectorAll('.offer-item[data-end], .coupon-card[data-end]')
const home = document.querySelector('.home-offers')
let timer

function refreshOffers() {
  clearTimeout(timer)
  const now = Date.now()
  let next = Infinity
  for (const card of cards) {
    const end = Date.parse(card.dataset.end)
    if (end <= now) card.remove()
    else if (end < next) next = end
  }
  if (home) home.hidden = !home.querySelector('.offer-item')
  // Browsers clamp delays beyond the signed 32-bit timer limit.
  if (Number.isFinite(next)) timer = setTimeout(refreshOffers, Math.min(next - now, 2147483647))
}

refreshOffers()
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshOffers()
})
