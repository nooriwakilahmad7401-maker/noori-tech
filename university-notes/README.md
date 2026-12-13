# University Notes web app

This directory is served directly from the Noori Tech website. Users open its
URL in Safari and use Add to Home Screen. The first open requires a connection
so the browser can cache the app. The web app stores notes in the browser;
moving data between installations requires a JSON backup.

The HTML is based on UniversityNotes commit
`9b97173cf5adc75b2880a6cfb8b74406dfae8692`, file `noori-1.html`. When replacing it
with a later version, keep the manifest/icon links, the installation panel,
and the `web.js` and `web.css` references. Change the cache version in
`sw.js` whenever a cached file is updated.

Serve the parent directory over HTTPS for deployment, or use localhost for
testing. Test the website link, installation in Safari, offline relaunch, and
a backup and restore before announcing it to students.
