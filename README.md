
# স্মৃতি — বাংলা অনলাইন বই

**লেখক:** ব্যর্থ প্রেমিক

বাংলা সাহিত্য, স্মৃতি, গভীর অনুভূতি, বিষণ্ণ ক্যাপশন ও জীবনভিত্তিক লেখার একটি অনলাইন প্ল্যাটফর্ম।

## ওয়েবসাইটের বিভাগ

- Home
- About Author
- Book Contents
- Sad Captions
- Deep Writing
- Gallery
- Contact

## প্রযুক্তি

- HTML
- CSS
- JavaScript
- Supabase Database
- Supabase Authentication
- Supabase Storage
- Cloudflare Pages

## Admin Panel

`/admin.html`

অ্যাডমিন প্যানেল থেকে লেখা প্রকাশ, সম্পাদনা, মুছে ফেলা, ছবি আপলোড এবং মন্তব্য নিয়ন্ত্রণ করা যাবে।

## Setup

1. Supabase project তৈরি করতে হবে।
2. `supabase/schema.sql` SQL Editor-এ চালাতে হবে।
3. `src/supabase.js` ফাইলে Supabase Project URL ও public anon key বসাতে হবে।
4. Supabase Auth-এ Admin user তৈরি করতে হবে।
5. সেই user-এর UUID `public.admin_users` টেবিলে যোগ করতে হবে।
6. `gallery` নামে Public Storage bucket তৈরি করতে হবে এবং নিরাপদ upload policy দিতে হবে।
7. GitHub repository Cloudflare Pages-এর সঙ্গে Connect করতে হবে।

## Security

- Supabase service_role বা secret key কখনো frontend-এ রাখা যাবে না।
- Admin access database policy দিয়ে নিয়ন্ত্রণ করতে হবে।
- Public comments ও contact submissions-এর জন্য অতিরিক্ত spam protection প্রয়োজন।

## Domain

https://smriti.crxhub.org

**Project status:** Development
