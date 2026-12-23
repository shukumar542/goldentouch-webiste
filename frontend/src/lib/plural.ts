/** "1 job", "3 jobs", "1 photo selected": a count with the right word form. */
export const plural = (count: number, word: string, many = `${word}s`) =>
  `${count} ${count === 1 ? word : many}`
