# SuitApp (a full-stack web app)

*SuitApp is a social media site founded on the idea of bringing together the most passionate and creative minds in the world of Cosplay and giving them the tools to reach a wide audience of fans who appreciate and celebrate their work.*

![Landing Page Screenshot](./readme/screencap_home_suitapp.png)

## Developers
+ [Amine Bensalem](https://github.com/AminesCodes)
+ [Douglas MacKrell](https://github.com/DouglasMacKrell)
+ [Joseph P. Pasaoa](https://github.com/joseph-p-pasaoa)

## Contributor
+ [Savita Madray](https://github.com/SavitaMadray)

### Roles
+ Tech Lead, Project Manager, Head of UI/UX, PR Review Chief

### Tech
+ PostgreSQL
+ Express.js 5
+ React 19, built with Vite
+ Node.js 24
+ JavaScript / ECMAScript 6
+ HTML5
+ CSS3
+ Bootstrap CSS 4
+ Pg-Promise
+ Axios
+ Toastify
+ Git / Github
+ Trello

## Run It Locally

You need Node 24 and PostgreSQL.

```bash
psql -f database/suitapp_db.sql postgres   # creates and seeds suitapp_db (it replaces a database with that name)
npm ci --prefix server
npm ci --prefix client
npm start --prefix server                  # API on http://localhost:3129
npm start --prefix client                  # app on http://localhost:3000
```

Log in as `abbydarkstar@gmail.com` with the password `password123`. Every seeded user has that password.

The photo files for the seeded posts and avatars are not in the repo, so the sample data shows broken images until you upload your own.

Tests: `npm test --prefix server` needs the seeded database. `npm test --prefix client` needs nothing else.

## Project History

The team built this app in January 2020. That code is preserved at the [`original-2020`](https://github.com/joseph-p-pasaoa/suitApp__FullStack/tree/original-2020) tag.

In 2026, Joseph P. Pasaoa updated the tools and fixed security problems. The design and features are still the team's work.

- **Tools:** Create React App was replaced by Vite, and React, Express, pg-promise, multer, axios, react-toastify and Node.js were upgraded.
- **Passwords:** they are stored as scrypt hashes. Before, they were plain text.
- **Posts:** the server did not wait for the password check before it edited or deleted a post, so the check never blocked anyone. It does now.
- **Uploads:** only JPEG, PNG, GIF and WebP images up to 5 MB are saved, under generated names. A rejected request no longer leaves its file behind.
- **Errors and logs:** error responses no longer show database details, and deleting a comment no longer writes the password to the log.
- **Browser scripts:** Bootstrap and jQuery load from pinned versions, and the browser checks them against their hashes.
- **Headers and network:** the server sends Helmet's security headers, and it listens on localhost only unless `NODE_ENV` is `production`.
- **Logout:** it did nothing after a page refresh. It works now.

## Security Note

This is a demo to run on your own machine. It has no sessions: the browser keeps the password in `sessionStorage` and sends it with each request that changes something. There is no rate limiting. Do not host it publicly as it is.
