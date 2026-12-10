This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

### Staff authentication

1. Set `DATABASE_URL` to the writable MySQL database for Prisma and staff accounts. Use `.env.example` as a template. The CLI defaults to development and reads shell variables first, then `.env.development.local`, `.env.local`, `.env.development`, and `.env`. Set `NODE_ENV=production` for the CLI to use production-specific files. Set `BETTER_AUTH_URL` to the application's origin and set `BETTER_AUTH_SECRET` to a generated secret, for example from `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
2. Set `AUTH_SMTP_URL` to the SMTP connection URL and `AUTH_MAIL_FROM` to the sender's address. Password reset emails go to each staff account's registered address.
3. Run `pnpm auth:migrate` to apply the auth schema and `pnpm auth:generate` to generate Prisma Client.
4. Run `pnpm auth:create-user USERNAME EMAIL "Full name" ROLE` and enter a six-character temporary password when prompted. Terminal input is hidden. For non-interactive runs, provide `AUTH_INITIAL_PASSWORD` through the environment. Staff sign in at `/login`.

Each account has one role: `admin`, `doctor`, `nurse`, or `user`. Omitting the role creates a `user` account. The migration also assigns `user` to existing accounts. The role is server-managed and available as `session.user.role`. Existing workspace access rules are session-based.

Example in PowerShell:

```powershell
pnpm auth:create-user nurse01 nurse01@example.com "ชื่อ นามสกุล" nurse
```

Use `requireSession()` on protected server entry points and check the user's authorization before reading HOSxP records.

### HOSxP read-only connection

Copy `.env.example` to `.env.local` and enter the HOSxP MySQL host and credentials. Use a database account with only `SELECT` on `patient`, `ovst` and `ipt`. Point the host at the read replica if available. Set the charset to match the database.

Import `hosxp` from `@/lib/hosxp` in server-side code using the Node.js runtime. Use `hosxp.ping()` to test connectivity with `SELECT 1`. Check the user's permission before reading a record. Patient, visit and admission lookups and paginated lists by HN use parameterized queries in read-only transactions.

The staff page at `/palliative` additionally needs `SELECT` on `vn_stat`, `ovst_community_service`, `thaiaddress`, `zbm_rpst` and `zbm_rpst_name`.
The home visit dialog also needs `SELECT` on `opdscreen`, `doctor` and `ovst_community_service_type`.

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
