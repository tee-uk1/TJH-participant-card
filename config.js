/* =====================================================================
 *  SETTINGS: safe to edit
 *
 *  This is the only file you need to change to update the wording,
 *  hashtags, links, quote rules or suggested LinkedIn post.
 *
 *  How to edit:
 *   - Change only the text inside the quote marks. Text is wrapped in
 *     either 'single' or "double" quotes; keep whichever is there.
 *   - Keep the comma at the end of each line.
 *   - If your text contains an apostrophe (I'm, you're), wrap it in
 *     "double quotes" rather than 'single quotes'.
 *   - Save, commit to the main branch, and the live site updates in about
 *     2 minutes.
 *
 *  Colors, fonts and the card design live in app.js (developers only).
 * ===================================================================== */
const SETTINGS = {

  /* ---------- Names ---------- */
  org: 'The Job Hackers',
  program: 'Agile MBA™',

  /* ---------- Quote ----------
   * Everyone writes their own quote: why they're taking the Agile MBA™
   * and what they hope to achieve. It's required, and fills the circle. */
  quoteMinLength: 40,     // characters needed before the card can be downloaded (about one real sentence)
  quoteMaxLength: 120,    // keeps the quote big in the circle; keep in step with maxlength on the quote box in index.html

  /* ---------- Links ---------- */
  courseUrl: 'https://www.thejobhackers.org/participant/',
  linkedinPage: 'https://www.linkedin.com/company/the-job-hackers/', // linked from the "How to post" guide

  /* ---------- Suggested LinkedIn post ----------
   * Placeholders filled in automatically:
   *   {cohort}    e.g. "the Q1 2027 cohort"
   *   {quote}     the participant's quote
   *   {country}   their country (the postCountry line is left out if they skip it)
   *   {courseUrl} the course link above
   * Anything in [square brackets] is a prompt for the participant to
   * replace in their own words. */
  postOpeners: [
    "I've just joined {cohort} of The Job Hackers' Agile MBA™! 🚀",
    "New chapter: I'm taking part in the Agile MBA™ from The Job Hackers ({cohort}).",
    "Back in learning mode 📚 I've signed up for The Job Hackers' Agile MBA™, {cohort}.",
    "Some personal news: I'm part of {cohort} of the Agile MBA™ with The Job Hackers.",
    '[Write your own opening line, e.g. a question or a moment that made you sign up]',
  ],
  postCountry: 'Joining from {country}, alongside people from all over the world. 🌍',
  postQuote: 'Why I signed up: “{quote}”',
  postQuoteMissing: 'Why I signed up: [your quote from the form will appear here]',
  postParagraphs: [
    "Over six weeks of live sessions we'll cover [name 2 or 3 topics you're most curious about, e.g. Scrum, product development flow, systems thinking, psychological safety].",
    '[Optional: thank someone who recommended the course, or invite your network to join a future cohort.]',
    'Thanks to [type @The Job Hackers and pick their page from the list so they get tagged], a volunteer-led nonprofit helping people around the world grow their careers in modern knowledge work.',
    'Find out more about the Agile MBA™: {courseUrl}',
  ],
  postHashtags: ['#AgileMBA', '#AlwaysAJobHacker', '#TheJobHackers', '#Agile', '#Scrum'],

  /* ---------- Cohort dropdown ----------
   * The list moves forward automatically each quarter (see README).
   * Only change these if the course schedule changes. */
  cohorts: {
    firstYear: 2026,      // earliest cohort ever offered...
    firstQuarter: 4,      // ...is Q4 2026
    pastQuarters: 1,      // how many past quarters stay selectable
    totalOptions: 4,      // how many quarters the dropdown shows
  },
};
