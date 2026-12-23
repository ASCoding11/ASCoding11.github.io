/*
 * Firsthand's content: the two applications and the questions. This file is public, so only put real essays and
 * details here once both of you are happy for anyone to read them.
 *
 * Don't edit it by hand: fill it in on the admin page (College tab), then use "Download content.js" there and replace
 * this file with the download. The shape is described in kit.js. Prompts are short summaries in our own words, never
 * the schools' official wording. `basics` are facts checked on the linked pages in December 2026; `nico` and `arjun`
 * are each one's own answer, in their own words.
 */
window.FIRSTHAND = {
  "v": 1,
  "people": {
    "nico": {
      "name": "Nico",
      "school": "UChicago",
      "full": "University of Chicago",
      "essays": [
        { "id": "personal", "title": "Personal statement", "prompt": "The main Common App essay, which goes to every school", "limit": 650 },
        { "id": "why", "title": "Why UChicago", "prompt": "How UChicago's learning, community and future fit what you want, with specifics", "limit": 0 },
        { "id": "extended", "title": "The extended essay", "prompt": "One of UChicago's playful questions, or one of your own", "limit": 0 }
      ]
    },
    "arjun": {
      "name": "Arjun",
      "school": "Princeton",
      "full": "Princeton University",
      "essays": [
        { "id": "personal", "title": "Personal statement", "prompt": "The main Common App essay, which goes to every school", "limit": 650 },
        { "id": "academic", "title": "What you want to study", "prompt": "Your academic interests and why Princeton suits them (engineering and A.B. applicants each get their own version)", "limit": 250 },
        { "id": "voice", "title": "Your voice", "prompt": "How your lived experience would shape conversations on campus, and what classmates would learn from you", "limit": 500 },
        { "id": "service", "title": "Service", "prompt": "Where your own story meets Princeton's commitment to service", "limit": 250 },
        { "id": "skill", "title": "A new skill", "prompt": "A skill you'd like to learn in college", "limit": 50 },
        { "id": "joy", "title": "What brings you joy", "prompt": "Something that brings you joy", "limit": 50 },
        { "id": "song", "title": "Your soundtrack", "prompt": "The song that's the soundtrack of your life right now", "limit": 50 }
      ]
    }
  },
  "qa": [
    { "id": "when", "topic": "start", "q": "When should I start?",
      "basics": "The Common App opens for the new cycle on August 1. Many early deadlines land around November 1 and many regular ones in the first days of January. The personal statement goes to every school that asks for it, so it's the one piece you can finish before you have a final list." },
    { "id": "howmany", "topic": "start", "q": "How many schools should I apply to?",
      "basics": "There's no right number. Each selective school adds its own essays, so count essays, not schools: ten schools can easily mean twenty or more extra pieces of writing. Include some you'd be glad to attend and are likely to get into." },
    { "id": "topic", "topic": "write", "q": "What should my personal statement be about?",
      "basics": "It's 250 to 650 words on one of the Common App's prompts, and one of those lets you pick your own topic. The same essay goes to every school you send it to, so keep school names out of it." },
    { "id": "whyus", "topic": "write", "q": "How do I write a \"why this school\" essay?",
      "basics": "Swap test: put another school's name in. If the essay still works, it isn't finished. Look for things only that school has, on department pages, course lists and student papers, and connect each one to something you've already done." },
    { "id": "readers", "topic": "write", "q": "Who should read my essays?",
      "basics": "One person who knows you well, to say whether it sounds like you, and one who knows writing, to say where they got lost. More readers than that usually pull a draft in different directions." },
    { "id": "ai", "topic": "write", "q": "Can I use AI on my essays?",
      "basics": "The Common App's fraud policy counts handing in the substantive output of an AI tool as your own work as fraud, the same as plagiarism. Schools can set stricter rules, so check each one's.",
      "link": "https://www.commonapp.org/fraud-policy" },
    { "id": "activities", "topic": "list", "q": "How do I fill in the activities list?",
      "basics": "You get up to ten entries, and 150 characters to say what you did in each. Put what matters most to you first. Jobs, looking after family and things you do on your own all count." },
    { "id": "scores", "topic": "list", "q": "Should I send my test scores?",
      "basics": "It depends on the school and the year. Princeton is test-optional for students starting in fall 2027 and will require the SAT or ACT from the cycle after that. UChicago calls its policy No Harm: a score is only used if it helps you.",
      "link": "https://admission.princeton.edu/apply/standardized-testing" },
    { "id": "early", "topic": "plan", "q": "What's the difference between early action and early decision?",
      "basics": "Early decision is binding: if you get in, you go. Early action isn't. Some early action is restrictive: Princeton's single-choice plan means no early applications to other private US colleges, though early applications to public universities are allowed if they're nonbinding. UChicago offers early action and two rounds of early decision.",
      "link": "https://admission.princeton.edu/apply/first-year-application-dates-deadlines" },
    { "id": "recs", "topic": "plan", "q": "Who should I ask for recommendations, and when?",
      "basics": "Check what each school asks for; UChicago, for one, wants two teacher evaluations. Ask before the summer or in the first weeks of senior year, and give each teacher a short note on what you'd like them to remember.",
      "link": "https://collegeadmissions.uchicago.edu/apply/first-year-applicants" },
    { "id": "cost", "topic": "plan", "q": "What if the fees or the cost worry me?",
      "basics": "The Common App has a fee waiver that your counselor confirms, and many schools have their own. Nearly every US college has a net price calculator on its site. Try it before you rule a school out, because the price on the website often isn't the price you'd pay.",
      "link": "https://www.commonapp.org/apply/first-year-students" },
    { "id": "deferred", "topic": "after", "q": "I got deferred. What now?",
      "basics": "A deferral moves you to the regular round; it isn't a no. Read exactly what the school asks for next, because some want a form or a short update by a set date and others want nothing. Then finish your other applications as if this one weren't there." }
  ]
};
