export type Friend = {
  id: string;
  name: string;
  username: string;
  initials: string;
  color: string;
  streak: number;
  activity: string;
  online?: boolean;
};

export type ReadingGroup = {
  id: string;
  name: string;
  initials: string;
  color: string;
  members: number;
  streak: number;
  completed: number;
  target: string;
};

export const mockFriends: Friend[] = [
  { id: "1", name: "Maryam Hassan", username: "maryam.h", initials: "MH", color: "#D9A441", streak: 18, activity: "Completed her wird 2h ago", online: true },
  { id: "2", name: "Omar Rahman", username: "omar.r", initials: "OR", color: "#547C93", streak: 12, activity: "Started reading Al-Kahf", online: true },
  { id: "3", name: "Aisha Karim", username: "aisha.k", initials: "AK", color: "#B47773", streak: 7, activity: "Reached a 7 day streak" },
  { id: "4", name: "Yusuf Ali", username: "yusuf.a", initials: "YA", color: "#758A67", streak: 24, activity: "Completed his group wird" },
];

export const mockGroups: ReadingGroup[] = [
  { id: "family", name: "Family Wird", initials: "FW", color: "#176B5B", members: 8, streak: 14, completed: 6, target: "Half Juz daily" },
  { id: "sisters", name: "Sisters in Reflection", initials: "SR", color: "#A26B72", members: 12, streak: 9, completed: 9, target: "Quarter Juz daily" },
  { id: "quiet", name: "Quiet Companions", initials: "QC", color: "#647B91", members: 5, streak: 21, completed: 3, target: "4 pages daily" },
];

export const mockRequests = [
  { id: "req-1", name: "Fatima Noor", username: "fatima.n", initials: "FN", color: "#C68B5D" },
  { id: "req-2", name: "Bilal Ahmed", username: "bilal.a", initials: "BA", color: "#6C8C78" },
];

export const mockActivity = [
  { day: "M", date: 15, complete: true },
  { day: "T", date: 16, complete: true },
  { day: "W", date: 17, complete: true },
  { day: "T", date: 18, complete: false },
  { day: "F", date: 19, complete: true },
  { day: "S", date: 20, complete: true },
  { day: "S", date: 21, complete: false },
];

export const mockQuranPages = [
  { page: 1, surah: "Al-Fatihah", juz: 1, lines: ["In the name of Allah, the Most Compassionate, Most Merciful", "All praise is for Allah—Lord of the worlds", "The Most Compassionate, Most Merciful", "Master of the Day of Judgment"] },
  { page: 2, surah: "Al-Baqarah", juz: 1, lines: ["Alif-Lam-Mim", "This is the Book! There is no doubt about it—a guide for those mindful of Allah", "Those who believe in the unseen, establish prayer, and donate from what We have provided for them"] },
  { page: 3, surah: "Al-Baqarah", juz: 1, lines: ["And who believe in what has been revealed to you and what was revealed before you, and have sure faith in the Hereafter", "It is they who are truly guided by their Lord, and it is they who will be successful"] },
];
