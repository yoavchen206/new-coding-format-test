export interface AutoCategorizeResult {
  suggested: string
  confidence: 'high' | 'medium' | 'low' | 'none'
  matchedKeyword: string | null
}

const categoryKeywords: Record<string, string[]> = {
  food_and_drink: [
    'uber eats', 'doordash', 'grubhub', 'postmates', 'instacart',
    'mcdonald', 'starbucks', 'chipotle', 'subway', 'pizza', 'burger',
    'coffee', 'restaurant', 'cafe', 'bar', 'food', 'drink', 'dining',
    'kitchen', 'bakery', 'smoothie', 'boba', 'sushi', 'thai', 'mexican',
    'chinese', 'italian', 'grocery', 'whole foods', 'trader joe', 'kroger',
    'safeway', 'publix', 'target food', 'panera', 'chick-fil-a', 'wendy',
    'taco bell', 'kfc', 'domino', 'papa john', 'little caesar',
  ],
  fashion: [
    'zara', 'h&m', 'shein', 'asos', 'depop', 'nike', 'adidas', 'puma',
    'forever 21', 'urban outfitters', 'anthropologie', 'free people',
    'nordstrom', 'macy', 'bloomingdale', 'saks', 'neiman marcus',
    'gap', 'banana republic', 'old navy', 'j.crew', 'uniqlo', 'primark',
    'fashion nova', 'prettylittlething', 'boohoo', 'revolve', 'farfetch',
    'clothes', 'clothing', 'shoes', 'sneakers', 'handbag', 'purse',
    'dress', 'jeans', 'shirt', 'pants', 'jacket', 'coat',
  ],
  entertainment: [
    'concert', 'event', 'movie', 'theater', 'theatre', 'cinema',
    'regal', 'amc', 'fandango', 'ticketmaster', 'stubhub', 'eventbrite',
    'gaming', 'steam', 'playstation', 'xbox', 'nintendo', 'twitch',
    'bar tab', 'nightclub', 'club', 'bowling', 'mini golf', 'escape room',
    'comedy', 'show', 'festival', 'museum', 'zoo', 'aquarium',
  ],
  transport: [
    'uber', 'lyft', 'taxi', 'cab', 'metro', 'bus', 'transit',
    'gas', 'shell', 'bp', 'chevron', 'exxon', 'mobil', 'citgo',
    'parking', 'toll', 'flight', 'airline', 'amtrak', 'train',
    'enterprise', 'hertz', 'budget car', 'zipcar', 'bird', 'lime scooter',
  ],
  subscriptions: [
    'spotify', 'netflix', 'hulu', 'disney+', 'apple tv', 'amazon prime',
    'youtube premium', 'apple music', 'tidal', 'pandora', 'sirius',
    'hbo', 'peacock', 'paramount+', 'showtime', 'starz', 'espn+',
    'adobe', 'microsoft 365', 'google one', 'icloud', 'dropbox',
    'notion', 'figma', 'canva pro', 'grammarly', 'duolingo plus',
    'gym membership', 'planet fitness', 'equinox',
  ],
  health_and_beauty: [
    'sephora', 'ulta', 'cvs', 'walgreens', 'rite aid', 'pharmacy',
    'doctor', 'dentist', 'therapy', 'medical', 'clinic', 'hospital',
    'gym', 'yoga', 'pilates', 'massage', 'spa', 'nail', 'salon',
    'haircut', 'barbershop', 'beauty', 'makeup', 'skincare', 'vitamin',
    'supplement', 'protein', 'creatine',
  ],
  travel_and_experiences: [
    'airbnb', 'hotel', 'marriott', 'hilton', 'hyatt', 'westin',
    'expedia', 'booking.com', 'trip', 'vacation', 'travel',
    'spirit', 'delta', 'united', 'american airlines', 'southwest',
    'jetblue', 'frontier', 'alaska air', 'cruise', 'resort',
  ],
  education: [
    'udemy', 'coursera', 'skillshare', 'masterclass', 'linkedin learning',
    'textbook', 'book', 'amazon kindle', 'audible', 'scribd',
    'tutor', 'tutoring', 'school', 'university', 'college',
    'course', 'class', 'workshop', 'certification', 'training',
  ],
}

export function autoCategorize(description: string): AutoCategorizeResult {
  if (!description || description.trim().length === 0) {
    return { suggested: 'other', confidence: 'none', matchedKeyword: null }
  }

  const lower = description.toLowerCase().trim()

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        const confidence = keyword.length > 6 ? 'high' : lower === keyword ? 'high' : 'medium'
        return { suggested: category, confidence, matchedKeyword: keyword }
      }
    }
  }

  return { suggested: 'other', confidence: 'low', matchedKeyword: null }
}
