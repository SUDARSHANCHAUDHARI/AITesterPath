# Security Policy

## What AITesterPath is, in security terms

AITesterPath is a static website: HTML, CSS and JavaScript files with no server code, no
accounts and no forms. By design it:

- Loads only its own files. There are no third-party scripts, fonts, analytics, embeds or
  trackers, and each page sets a Content-Security-Policy that blocks them.
- Stores study progress only in your browser's `localStorage`. Nothing is sent anywhere.
  "Reset progress" on the site clears it, as does clearing site data in your browser.
- Uses no cookies.
- Treats its question and glossary files as text. Content is never inserted as HTML.
- Caches its own pages with a service worker so it works offline. The cache holds only this
  site's files.

## Reporting a vulnerability

Please report privately, not as a public issue: use GitHub's private vulnerability reporting
on this repository (**Security → Report a vulnerability**).

Include what you did, what happened and what you expected.

I maintain this in my own time, so I cannot promise a response time, but I will acknowledge
a genuine report and say plainly whether I intend to fix it.

## Content errors

A wrong answer or an inaccurate explanation is not a security issue. Please open a normal
issue for it.
