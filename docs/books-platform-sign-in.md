# One sign-in with the book translation platform

The book platform (`islamic-books-platform.vercel.app`, its own repository and database) is an extension of this one.
Whoever is signed in on one can open the other without signing in again. The two apps share no secret and no database.

| From → to | What happens |
|---|---|
| Quran → books | `/auth/to-books` signs a one-minute ticket (`signBooksTicket`) and opens the book platform with it. That platform's server asks `/api/auth/books-ticket` who it belongs to, accepts it once, and signs the person in. |
| Books → Quran | The book platform makes a one-minute, one-use ticket and opens `/auth/books`. Our server hands it back to that platform's `sso` function, learns who it is, and sets the usual gate cookies. |
| Signed out here | `/login` asks the book platform once (`middleware.ts`), then shows the form. Signing out goes to `/login?checked=1`, which does not ask. |

**Rights here for people coming from the book platform:** project lead → admin; may approve chapters → reviewer; everybody
else → read and comment. That session lasts 7 days, so a person removed there is out here within a week. An existing
session with the same or more rights is left alone.

**Rights there for people coming from here** are set in that platform's database: the admin password opens an admin, the
reviewer password a sheikh/imam (never the project lead), the volunteer password a reader. A name is matched to the person
with the same name; a new name becomes a new person (an imam who may edit but not approve).

Known limit: the passwords here are shared and the name is typed, so someone with the reviewer password can arrive under
another reviewer's name. That was already so on this platform.

It works on the live site only (`VERCEL_ENV=production`), never on previews or the public demo. To try it locally set
`BOOKS_URL` and `BOOKS_SSO_URL`.
