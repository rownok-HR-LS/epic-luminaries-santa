# Talk to Santa – Epic Luminaries Christmas special

A one-minute live call with Santa Claus (voice or text). When the minute is up, Santa says goodbye
and the visitor lands on a wishlist page, so you can see how many people want Epic Luminaries.

- `public/index.html`: the Santa call page (name, language, 60-second call, farewell)
- `public/wishlist.html`: the page visitors land on after the call (email + "who would you call first?")
- `api/santa.js`: Santa's AI replies (Claude), with child-safety rules in the system prompt
- `api/wishlist.js`: saves wishlist entries to a Google Sheet through a webhook
- `dev-server.mjs`: local preview only (`npm run dev`, then open http://localhost:5210)

## How the call works

1. The visitor types a first name, picks English or বাংলা, and presses **Call Santa**.
2. Santa greets them by name and the 60-second ring starts. They can tap **Tap to talk** (Chrome, Edge,
   Android) or type. Santa answers out loud with the browser's own voice.
3. At 0:00 (or on **End call**) Santa says goodbye, mentions his friends at Epic Luminaries, and the page
   moves to `/wishlist?from=santa`.

If the AI key is missing or slow, Santa answers with scripted lines instead, so the page never breaks.
Bangla text works everywhere; Bangla *speech* only plays on devices that have a Bangla voice installed,
otherwise Santa's words are shown on screen.

## GitHub Pages + Google Sheet (no Vercel needed)

The site in `public/` is plain HTML, so GitHub Pages can host it. Santa's AI and the wishlist then run in one
Google Apps Script attached to a Google Sheet (`apps-script/Code.gs`).

1. Create a Google Sheet, for example "Epic Luminaries wishlist".
2. **Extensions → Apps Script**. Delete the sample code and paste all of `apps-script/Code.gs`. Save.
3. **Project Settings (gear) → Script properties → Add**: `ANTHROPIC_API_KEY` = your key from console.anthropic.com
   (set a monthly spend limit on the key). Skip this to keep Santa on scripted answers.
4. Optional: in the editor pick `testSanta` and press **Run** to check the key (approve the permissions it asks for).
5. **Deploy → New deployment → type: Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy
   the web app URL (it ends in `/exec`).
6. Paste that URL into `public/config.js` (`endpoint: "…/exec"`), commit, then publish (below).

**Publishing to GitHub Pages:** Pages serves the `gh-pages` branch, which holds only the `public/` folder.
After committing on `main`, run:

```
git push origin main
git push origin `git subtree split --prefix public main`:refs/heads/gh-pages --force
```

Without the URL the site still works: Santa uses scripted answers, but wishlist signups can't be saved.

## Deploy on Vercel

1. Push this folder to a GitHub repository and import it in Vercel (Framework preset: **Other**, no build command).
2. In **Project → Settings → Environment Variables** add:

| Name | Required | What it is |
|---|---|---|
| `ANTHROPIC_API_KEY` | yes, for real AI replies | A key from console.anthropic.com. Set a monthly spend limit on it. |
| `SANTA_MODEL` | no | Defaults to `claude-opus-5-5`. `claude-haiku-5-5` is far cheaper per call if cost matters more than polish. |
| `WISHLIST_WEBHOOK_URL` | yes, to keep signups | The Google Apps Script web app URL below. |
| `WISHLIST_SECRET` | no | Any random text; put the same text in the Apps Script so only this site can write to the sheet. |

3. Redeploy after adding variables.

## Wishlist → Google Sheet

1. Create a Google Sheet (for example "Epic Luminaries wishlist").
2. **Extensions → Apps Script**, replace the code with:

```js
const SECRET = ""; // same text as WISHLIST_SECRET in Vercel, or leave empty

function doPost(e) {
  const data = JSON.parse(e.postData.contents);
  if (SECRET && data.secret !== SECRET) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName("Wishlist") || book.insertSheet("Wishlist");
  if (sheet.getLastRow() === 0) sheet.appendRow(["Time", "Email", "Would call first", "Came from"]);
  sheet.appendRow([data.time, data.email, data.luminary, data.source]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. **Deploy → New deployment → Web app**, "Execute as: Me", "Who has access: Anyone". Copy the URL into
   `WISHLIST_WEBHOOK_URL`.

Locally (no webhook set) entries go to `data/wishlist.jsonl`, which is git-ignored.

## Sending visitors to the main landing page instead

When the main Epic Luminaries landing page gets its own wishlist section, change `NEXT_URL` at the top of
`public/santa.js` to that address (for example `https://epic-luminaries.vercel.app/?from=santa#wishlist`).

## Safety notes

- Santa never asks for personal details, never promises a gift, points sad or scared callers to a trusted
  grown-up, and says he is an AI character if asked.
- The wishlist asks for consent and states 13+ or a parent's email.
- `api/santa.js` caps message length, history and requests per visitor, but a public AI endpoint can still be
  abused: keep a spend limit on the API key and take the page down after the campaign.
