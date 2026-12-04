export const MARKETS = [['all', 'All'], ['india', 'India'], ['overseas', 'Overseas']]
export const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['month', 'This month']]

const shift = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10)

// A named range ending on the newest day with data -> [from, to].
export const resolveRange = (range, through) => ({
  today: [through, through], '7d': [shift(through, -6), through], '30d': [shift(through, -29), through], month: [`${through.slice(0, 8)}01`, through],
}[range])
