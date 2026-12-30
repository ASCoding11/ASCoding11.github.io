// What the website's copy asks an AI to follow when it turns rough speech into a prompt. The owner's own copy uses mine.rules.js instead.
const FOR = { code: 'It will go to a coding agent that can open the project and change files.', chat: 'It will go to an AI in an ordinary chat.' };
export const rules = ({ use = 'code', len = 'short', notes = [] } = {}) => `Turn what I said below into a clear prompt for an AI. Write the prompt only, and don't answer it.

- Keep everything I asked for, with my numbers and names. Leave out the ums and repeats.
- If I changed my mind, use what I said last.
- Fix words the microphone clearly got wrong.
- Don't add anything I didn't ask for.
- Write it as me, in plain words. ${FOR[use] ?? use}
- ${len === 'full' ? 'Make it detailed, with short headings or lists where they help.' : 'Keep it short.'}${notes.length ? `\n\nKeep in mind:\n${notes.join('\n')}` : ''}`;
