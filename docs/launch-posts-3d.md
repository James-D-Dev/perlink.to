# Launch posts: 3D profile / 3D portfolio

Drafts to post by hand. One post per place, a few days apart; answer every
comment in the first hours (that is what keeps a post up). Link the page that
fits the place, never the same text everywhere.

---

## 1. three.js forum — category "Showcase"

https://discourse.threejs.org/c/showcase

**Title:** No-code 3D rooms for portfolios and link-in-bio pages (three.js)

**Body:**

Hi all, I've been building Perlink, a site builder where every page can have a
small 3D room behind it: a desk, a studio, a café corner, a neon bedroom. Owners
hang their photos on the walls and pin links to objects (the laptop opens their
GitHub, a poster opens their latest video), without touching code.

Try one: https://perlink.to/3d-portfolio (the room on the page is live)

Some things that were fun to solve:

- **Phones first.** A page can open as plain HTML with a "3D room" button (the
  room only loads on tap) or straight into the room; the renderer watches frame
  times and steps its quality down, and back up, to stay smooth on weaker GPUs.
- **User photos as frames.** Any uploaded photo becomes a framed texture with
  the right aspect ratio, so the room never looks stretched.
- **Clickable objects.** Raycasting on a small set of "link" meshes, with a
  hover label, so visitors know the laptop is a link.
- **Rooms as data.** Each room is a JSON list of objects and positions, so
  templates and "room packs" are just data the editor can change.

Built with three.js r186 + Nuxt on Cloudflare. Happy to go into detail on any
part, and I'd love feedback on performance on your devices.

---

## 2. Reddit — r/SideProject

**Title:** I built a link-in-bio where your profile has a 3D room people can walk around

**Body:**

Linktree pages all look the same, so I made Perlink: your photo, bio and links
as usual, plus a small 3D room behind them. You hang your photos on the walls
and pin links to objects. No code, works on phones, free for one site.

3D profile page: https://perlink.to/3d-profile

What I'd love feedback on:
1. Is the room something you'd actually open, or a gimmick?
2. Does it load OK on your phone?

---

## 3. Reddit — r/portfolios (or r/web_design "Showoff Saturday" only)

r/web_design allows self-promotion only on Saturdays, in the "Showoff Saturday" flair.

**Title:** Made a no-code 3D portfolio builder: a normal portfolio page plus a 3D room

**Body:**

For designers, developers and photographers who want a 3D portfolio without
spending weekends in Three.js: pick a room, hang your work on the walls, link
your projects from objects. The portfolio page underneath stays fast and
readable for recruiters in a hurry.

https://perlink.to/3d-portfolio

Feedback welcome, especially from people hiring: does the room help or distract?

---

## 4. dev.to / Medium article (a backlink that keeps working)

**Title:** How I turned link-in-bio pages into 3D rooms with three.js

Outline (write it in your own words, 800-1,200 words, 2-3 screenshots or a GIF):
1. Why: every link-in-bio looks the same; people remember places.
2. Rooms as data (JSON objects and positions), and how templates reuse them.
3. Performance on phones: load on demand, quality steps, texture sizes.
4. Clickable objects with raycasting and hover labels.
5. What I'd do differently.
End with: "You can make one free at https://perlink.to/3d-profile".

---

## 5. Directories (one-time, each a backlink)

- Product Hunt (launch on a Tuesday–Thursday, 00:01 PT)
- AlternativeTo: add Perlink as an alternative to Linktree, Beacons, Carrd
- There's An AI For That / Futurepedia only if an AI feature is shown
- SaaSHub, Uneed, Microlaunch, BetaList
