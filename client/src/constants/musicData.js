/**
 * Shared music data constants
 *
 * Single source of truth for genres, moods, and categories
 * used across Browse page, Admin filters, and Upload forms.
 */

export const GENRES = [
  { id: "pop", name: "Pop", color: "#E91E63" },
  { id: "rock", name: "Rock", color: "#FF5722" },
  { id: "hiphop", name: "HipHop", color: "#FFC107" },
  { id: "electronic", name: "Electronic", color: "#00BCD4" },
  { id: "rnb", name: "R&B", color: "#9C27B0" },
  { id: "jazz", name: "Jazz", color: "#795548" },
  { id: "classical", name: "Classical", color: "#607D8B" },
  { id: "country", name: "Country", color: "#8BC34A" },
  { id: "indie", name: "Indie", color: "#FF7043" },
  { id: "metal", name: "Metal", color: "#37474F" },
  { id: "reggae", name: "Reggae", color: "#4CAF50" },
  { id: "latin", name: "Latin", color: "#E040FB" },
];

export const GENRE_IMAGES = {
  pop: "https://images.unsplash.com/photo-1514525253440-b393452e8d26?w=500&auto=format&fit=crop&q=60",
  rock: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=500&auto=format&fit=crop&q=60",
  hiphop:
    "https://images.unsplash.com/photo-1619983081563-430f63602796?w=500&auto=format&fit=crop&q=60",
  electronic:
    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&auto=format&fit=crop&q=60",
  rnb: "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?w=500&auto=format&fit=crop&q=60",
  jazz: "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=500&auto=format&fit=crop&q=60",
  classical:
    "https://images.unsplash.com/photo-1507838153414-b4b713384ebd?w=500&auto=format&fit=crop&q=60",
  country:
    "https://images.unsplash.com/photo-1549421263-6064833b071b?w=500&auto=format&fit=crop&q=60",
  indie:
    "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=500&auto=format&fit=crop&q=60",
  metal:
    "https://images.unsplash.com/photo-1588693244243-9823f66c04f9?w=500&auto=format&fit=crop&q=60",
  reggae:
    "https://images.unsplash.com/photo-1596706459385-d69818ab3508?w=500&auto=format&fit=crop&q=60",
  latin:
    "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=500&auto=format&fit=crop&q=60",
};

export const MOODS = [
  {
    id: "workout",
    name: "Workout",
    icon: "fitness_center",
    color: "#f44336",
  },
  { id: "focus", name: "Focus", icon: "psychology", color: "#2196F3" },
  { id: "chill", name: "Chill", icon: "spa", color: "#9C27B0" },
  { id: "party", name: "Party", icon: "celebration", color: "#E040FB" },
  { id: "sleep", name: "Sleep", icon: "bedtime", color: "#5C6BC0" },
  {
    id: "happy",
    name: "Happy",
    icon: "sentiment_very_satisfied",
    color: "#FFC107",
  },
  {
    id: "sad",
    name: "Sad",
    icon: "sentiment_dissatisfied",
    color: "#607D8B",
  },
  { id: "romance", name: "Romance", icon: "favorite", color: "#E91E63" },
];

export const MOOD_IMAGES = {
  workout:
    "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=500&auto=format&fit=crop&q=60",
  focus:
    "https://images.unsplash.com/photo-1456324504439-367cee110fa7?w=500&auto=format&fit=crop&q=60",
  chill:
    "https://images.unsplash.com/photo-1479839672679-a46483c0e7c8?w=500&auto=format&fit=crop&q=60",
  party:
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&auto=format&fit=crop&q=60",
  sleep:
    "https://images.unsplash.com/photo-1531353826977-0941b4779a1c?w=500&auto=format&fit=crop&q=60",
  happy:
    "https://images.unsplash.com/photo-1543269865-cbf427effbad?w=500&auto=format&fit=crop&q=60",
  sad: "https://images.unsplash.com/photo-1518481852452-9415b262a547?w=500&auto=format&fit=crop&q=60",
  romance:
    "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=500&auto=format&fit=crop&q=60",
};
