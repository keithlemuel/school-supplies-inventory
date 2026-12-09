// Creates a sign-in from the command line. There is no public sign-up page, so
// this is how people get in.
//
//   pnpm create-user --username rhum --name "Rhum Bernate"
//
// People sign in with the username. Supabase needs an email behind every
// sign-in, so the account's email is the username at a made-up staff domain;
// no mail is ever sent to it. Keep the domain the same as in
// src/features/auth/username.ts.
//
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY from .env.local.
// You are asked for the password; it is never written anywhere.

import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";

const STAFF_EMAIL_DOMAIN = process.env.STAFF_EMAIL_DOMAIN || "staff.rhumsvariety.store";

const { values } = parseArgs({
  options: { username: { type: "string" }, name: { type: "string" } },
});

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local first.");
  process.exit(1);
}

const username = (values.username ?? "").trim().toLowerCase();
if (!username || !values.name) {
  console.error('Usage: pnpm create-user --username <username> --name "<full name>"');
  process.exit(1);
}
if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)) {
  console.error("A username is 3 to 30 characters: letters, numbers, dots, dashes or underscores, starting with a letter or number.");
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
    rl._writeToOutput = (text) => {
      if (text.includes(question)) rl.output.write(question);
    };
  });
}

const password = await askHidden(`Password for ${username} (at least 10 characters): `);
if (password.length < 10) {
  console.error("Password too short.");
  process.exit(1);
}

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

// Checked up front: a clash on the username otherwise surfaces as a vague database error.
const { data: users, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
if (listError) {
  console.error(`Could not reach Supabase: ${listError.message}`);
  process.exit(1);
}
const taken = users.users.some(
  (user) => user.user_metadata?.username === username || user.email?.split("@")[0].toLowerCase() === username,
);
if (taken) {
  console.error(`The username "${username}" is taken. Pick another.`);
  process.exit(1);
}

const { error } = await supabase.auth.admin.createUser({
  email: `${username}@${STAFF_EMAIL_DOMAIN}`,
  password,
  email_confirm: true,
  user_metadata: { full_name: values.name, username },
  // Marks the account as staff. Only the admin tools can set this; without it
  // the account exists but can see nothing.
  app_metadata: { staff: true },
});
if (error) {
  console.error(`Could not create the sign-in: ${error.message}`);
  if (/email/i.test(error.message) && !/already/i.test(error.message)) {
    console.error(
      `Supabase did not accept the made-up address ${username}@${STAFF_EMAIL_DOMAIN}.\n` +
        "Set STAFF_EMAIL_DOMAIN to a domain you own, in .env.local and in Vercel, then run this again.",
    );
  }
  process.exit(1);
}

console.log(`Created an account for ${values.name} on ${new URL(url).host}. They sign in as "${username}".`);
