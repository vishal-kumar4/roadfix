# RoadFix

Run with Node.js 24 and npm. Install with `npm ci`, then run `npm run dev` and open http://127.0.0.1:5180. This builds React and starts Express. Run `npm run build` and refresh after frontend edits. Restart for server edits.

## Try the roles

With DATABASE_URL empty, the development server uses embedded PostgreSQL (PGlite) in .demo. Select Sign in, then Driver, Owner or Admin. All demo accounts and messages are shared locally. Use sample data only. Example shops, ratings, hours and numbers are fictional. Example calls are disabled.

- Drivers and guests can use GPS, drag the map and search an area, browse listings, save bookmarks on the device, get directions and dial approved shops. Sign in as a driver to chat. Insert my location puts coordinates in a draft for review before sending.
- Owners use My shops to submit a listing or edit details. Availability is manually controlled independently of the hours description. Changes to the profile hide the listing until approval. Conversations appear under Messages.
- Admins review submissions and can approve, reject, suspend or restore a shop. Check shop details independently before approval.

## PostgreSQL

Copy .env.example to .env and supply a dedicated empty PostgreSQL database URL, admin email and a unique admin password of at least 12 characters. The server creates tables at startup. Admin credentials only provision a new account on first use. Use a fresh email and verify admin login before opening registration. External databases start without demo accounts or sample shops. Restart after configuring .env.

Use `npm run build` then `npm start` behind HTTPS for production. Set DATABASE_URL and configure TLS for your provider. Production uses secure cookies. Keep secrets out of version control. Review public tile service capacity and use a suitable hosted provider before a public launch. Maps require internet access. Location permission works on localhost or HTTPS.

## Checks and limitations

`npm test` runs the moderation and messaging integration test against a temporary in-memory database. `npm run preview` uses installed Chrome with the local demo running and writes screenshots to /tmp.

Distances are straight-line estimates. Shop data refreshes every 30 seconds and the open inbox every 3 seconds. The MVP loads listings into the browser for filtering. For a larger deployment add server-side geographic queries, message pagination, notifications, account recovery and a retention policy for chat and location data.

## Admin workflow

On a configured PostgreSQL database, sign in using the initial admin email and password in the local .env. Open **Admin → Accounts** to create owners and drivers, or disable and restore accounts. Disabling an owner hides their shops. Admin accounts cannot be disabled here.

Use **Admin → Add shop** to publish a listing directly. Assign an active owner at creation or use the admin inbox. Existing conversations stay with their original owner. Tap the map to set precise coordinates. Suspending or archiving a listing hides it. Restore archived shops to the review queue before approving them again.

Run `npm run seed` once for ten labeled examples managed by the configured admin. The command skips insertion if samples already exist. These are fictional shops with illustrative ratings. Drivers can message their admin inbox for testing. Dialing, directions, GPS sharing and rating are reserved for real listings. Archive samples before launching.

Signed-in users' bookmarks and ratings persist in PostgreSQL. Guest bookmarks and conversation read indicators are stored on the device. Message updates poll every 3 seconds inside chat and every 15 seconds elsewhere while the page is visible.

Run `npm run build` then `npm run flows` to check publishing, phone links, private chat and bookmarks with temporary accounts in isolated Chrome sessions. Requires Google Chrome.

## Render deployment

Use the [Render dashboard](https://dashboard.render.com/) and select **New → Blueprint**. Authorize the private GitHub repository, connect the main branch and review render.yaml. It creates one free Node web service in Singapore. The service serves both the frontend and the API.

1. Set DATABASE_URL in Render to the pooled connection string from the existing Neon database. Rotate any previously shared database password before launch. Update your local .env too.
2. Keep the existing admin account. ADMIN_EMAIL and ADMIN_PASSWORD are unnecessary for this database. Render supplies PORT.
3. Select **Deploy Blueprint**. After deployment check /healthz, /api/shops and the home page on the assigned HTTPS domain. Verify sign-in and location permission. Production excludes fictional shops from listings. The live database is shared with local development.
4. Use the free instance for previews. Choose always-on compute before offering roadside assistance to drivers. Review the map provider's usage policy and capacity before launch.

Local verification runs with npm run build, npm test and npm run smoke. The smoke check starts the production server on loopback with the configured database and checks the public endpoints. It runs the same schema setup as normal startup.
