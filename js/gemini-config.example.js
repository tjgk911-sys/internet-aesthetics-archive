/* Copy to js/gemini-config.js and put your Gemini API key in it.
   js/gemini-config.js is in .gitignore so the key is not committed.
   Note: on a static site the key is visible to every visitor (DevTools ->
   Network). Before publishing, restrict the key (Google AI Studio / Cloud
   console: HTTP referrer + Gemini API only) or move the call to a server. */
window.GEMINI_API_KEY = "";
