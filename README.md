# Hanzi Study

A free, private Traditional Chinese study site. It has no server, no account and no cost. It is a folder of plain files that you put on a free host.

**What is in it**

| Screen | What it does |
|---|---|
| Home | Progress, streak, next characters, a map of all 1000 characters, settings and backup |
| Characters | Your top-1000 character list in traditional form, with a simplified note, pinyin, meaning, stroke-order animation, a memory note, tracing boxes, common words and example sentences |
| Words | Your Wiktionary 1-1000 frequency list (906 words) with traditional, simplified note, pinyin, meaning, audio, search, and a "hide meanings" test mode |
| Study | A daily 5-step routine: learn 5–10 characters grouped by radical, review with spaced repetition, read a story or watch a subtitled clip, write the characters, and use the words in a sentence. Progress resets each day |
| Topics | 36 topics in four groups (Time, Everyday life, People & society, Language basics), each with words, about 370 everyday phrases, and a characters-in-this-topic list |
| Stories | Three short stories and dialogues. Tap any word for pinyin and meaning, save it, hear each line. Your dancing dialogue is the first story |
| Practice | Flashcards with spaced review of saved words, fill in the blank, build the sentence |
| Sentences | Paste any Chinese (traditional or simplified) to get traditional text, simplified note, pinyin, audio, word meanings and stroke order |
| Sheets | Printable practice sheets in the style of your PDF (characters with stroke strip and tracing boxes, or word copy sheets) |
| Guide | Tones, sounds, sound changes, stroke order rules and basic strokes |

## Try it on your computer

Open a terminal in this folder and run `python3 -m http.server`, then open http://localhost:8000. (Opening `index.html` by double-clicking does not work, because browsers block a page from reading the `data` folder that way.)

## Put it online for free

Pick one. All three are free for personal use and give you a link that works on your phone and computer.

**Option A: Netlify (easiest, no account on GitHub needed)**
1. Make a free account at netlify.com.
2. In the dashboard choose Add new site, then Deploy manually.
3. Drag this whole folder onto the page. You get a link in about a minute.

**Option B: GitHub Pages**
1. Make a free account at github.com and create a new public repository.
2. Choose Add file, then Upload files, and drag in everything from this folder (the `index.html`, and the `css`, `js` and `data` folders). Commit.
3. Open the repository's Settings, then Pages. Under Branch choose `main` and `/ (root)`, then Save.
4. After a minute your site is at `https://YOUR-NAME.github.io/REPOSITORY-NAME/`.

**Option C: Cloudflare Pages**
Make a free account, choose Workers & Pages, then Create, Pages, Upload assets. Drag the folder in.

To update the site later, upload the changed files again.

## Your progress

Learned characters, saved words, review schedule and streak are stored in your browser on that one device. They do not sync. On the home page use Download backup, and Restore backup on another device. Clearing your browser data erases progress unless you have a backup.

## Adding your own content (no coding)

Everything the app shows comes from plain text files. If you want to edit them, `tools/src` holds the sources and `tools/build_data.js` turns them into the `data` folder.

- **Example sentences**: edit `tools/src/examples.tsv`. One line per example: the word, a tab, the sentence in traditional characters, a tab, the English.
- **Topic lists**: edit `tools/src/topics_extra.txt` (a plain text file: `## id | Name | 中文 | Group`, then `w` lines of words and `p` lines of `中文 = English` phrases), then run the build script in `tools/`. Words missing from the dictionary can be added to `manualW` in `tools/build_data.js`.
- **Stories**: edit `tools/src/stories.json`. Each line has the Chinese (`t`) and English (`en`), and optionally a speaker (`sp`).
- Then rebuild: install Node.js, run `npm install` in `tools`, clone https://github.com/parsimonhi/animCJK into `tools/animCJK`, and run `node build_data.js`. Pinyin and word meanings are filled in automatically.

If this sounds like too much, you can ask Claude to make the edits and give you the updated folder.

## Where the data comes from

- **Word list**: Wiktionary, Appendix:Mandarin Frequency lists/1-1000, taken from the PDF you shared. It contains 906 entries (the PDF has 906 rows, not 1000). Its meanings are sometimes long or odd because they are generated, so the app shows a short version and keeps the full text in the word's popup. One pronunciation (嗎) was corrected to `ma`.
- **Character list**: the "top 1000 Chinese characters" PDF you shared. Characters in it are simplified; the app shows the traditional form first, using the Wiktionary pairs and Taiwan-style conversion for the rest.
- **Dictionary, simplified forms, origins, HSK levels**: CC-CEDICT (CC BY-SA 4.0) through the `chinese-lexicon` package, with character origins from Dong Chinese.
- **Stroke order**: AnimCJK (Arphic Public License), derived from Arphic fonts and Make Me a Hanzi.
- **Audio**: your device's built-in voice. Add a Chinese (Taiwan) voice in your device's speech settings if you hear nothing.

## Things to check yourself

- The 243 example sentences, the topic words, about 370 phrases and the 3 stories were written by Claude, not taken from a published source. They use common, natural Chinese, but a fluent speaker should look them over.
- Character "memory notes" are origin notes from a dictionary. They are not always an easy memory trick.
- Two characters in the top 1000 (黨 and 絲) have no stroke animation, because the open stroke data does not include them.
- Only 169 of the 906 words have example sentences so far. The rest show their meaning only.
- When you paste simplified text into the Sentences tool, it is converted to traditional. A few simplified characters have more than one traditional form, so check the result.
