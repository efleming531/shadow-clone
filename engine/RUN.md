# Yuzu content engine — run playbook

APPROVAL FLOW (set by Eric 2026-12-11): the engine builds tomorrow's 3 posts the night before, Eric approves or rejects each one in the CRM (Content → Approve), and only approved posts ever go to Buffer. Rejections (with Eric's reason) teach the engine what not to make.

Runs (America/New_York), all from one scheduled task:
- **8:47pm = BUILD run.** Build tomorrow's 3 posts: am (posts 9:00am), mid (1:00pm), pm (7:00pm). Save them for review. Nothing goes to Buffer.
- **7:47am, 11:47am, 5:47pm = SCHEDULE runs.** Sync, put every approved post whose post time is still 10+ minutes away into Buffer at its slot time, build any replacements Eric asked for, and expire posts nobody approved once their slot passes.
Decide the run type from the current ET hour: 19:00 or later = BUILD; otherwise SCHEDULE.

Slot mix: am = headline_static (photo + headline), mid = photo (clean photo, short caption) or headline_static, pm = clip_reel (video). If no fitting clip exists, pm falls back to headline_static.
Supabase project `yebqfyuqxzejkpxtktdh`. Buffer org `6b1c420df7898ed910a5f3b0` (account timezone America/New_York). Facebook Page channel `6b1c4dbf5ead0a865d9b67e1`, Instagram channel `6b1c4c8e5ead0a865d9b5864`.

## Hard rules (never break)
- Nothing reaches Buffer unless its content_posts rows are `status='approved'` (Eric approved it in the CRM). Never auto-approve. A post still in `review` when its slot passes is set to `skipped`, never posted.
- Post only to Eric's Yuzu Lighting Facebook Page and Instagram. No Facebook groups. No TikTok until a TikTok channel exists in Buffer.
- No boosting, no ad spend, no Meta ads changes.
- Value-based copy only. Never "$ off", discounts or sales. Copy says "we", never "I".
- `source = 'bosso'` is brand footage: never caption it as a South Jersey job, never use the `location` concept with it.
- Never use assets with `source` in ('unknown','competitor'), `people = true`, or `status <> 'active'`.
- NEW ONLY: never use an asset with `meta->>'posted_before' = 'true'`, or any asset that has a content_posts row with status in ('review','approved','scheduled','posted') or created_by in ('eric','buffer-import'). When fewer than 10 fresh assets remain, say "need new footage" in the run summary; only then fall back to: same asset on the same platform after 45 days, in a different format or headline.
- Never two posts from the same asset or the same house/shoot on the same day (same `scene`, or titles sharing a shoot prefix like `_DSC98..`, `20250120200655_`, `IMG_678x ranch`).
- Never reuse a headline within 14 days. Never the same concept 3 times in one day. At most 2 of 3 daily posts may be Bosso brand footage when fresh `yuzu` assets exist.

## LEARN FROM ERIC (read before choosing anything, every BUILD and replacement)
Read content_posts rows from the last 60 days with status 'approved'/'scheduled'/'posted' (liked) and 'rejected' (with review_reason, review_note). Apply:
- A rejected asset is never proposed again. If review_reason = 'already_posted', also set that asset's meta.posted_before = true.
- review_reason 'bad_headline' → set that headline's content_ideas row to status 'paused'.
- 'wrong_photo' / 'ugly' → avoid assets from the same folder/shoot for 14 days; prefer the colors/concepts of recently approved posts.
- 'off_brand' / 'too_salesy' → avoid that idea's concept+format combo for 14 days and write softer copy.
- 'not_local' → do not use bosso footage in that slot type for 7 days.
- Free-text review_note is guidance from Eric: follow it (it cannot override the hard rules).
- Concepts/formats Eric approves most get picked more (weight by approval rate over 30 days, then by performance score).
Summarize in the run summary what you avoided because of Eric's feedback.

## 0. Start the run
Insert into `automation_runs` (automation_id `content-engine`, status `running`, started_at now(), summary 'BUILD' or 'SCHEDULE') and keep its id.
Clone: `git clone --depth 1 -b yuzu-ad-media https://github.com/efleming531/shadow-clone` (engine code in `engine/`).

## 1. Check channels + sync (every run)
Buffer `list_channels`; keep facebook (page) / instagram (business). None → status `waiting`, stop.
`update content_channels set last_sync_at=now(), status=...` for facebook/instagram/tiktok.
For every content_posts row with a buffer_id: Buffer `get_post` → status scheduled/posted (sent, set posted_at)/failed (store error)/deleted (gone from Buffer). For sent posts older than 48h with no metrics: store reach/views/likes/comments/shares/saves/clicks in `metrics`, set `metrics_at`.
Import Buffer posts on those two channels that have no content_posts row (Eric posting by hand): asset_id null, created_by 'buffer-import'.

## 2. BUILD run (8:47pm): make tomorrow's 3 posts
for_date = tomorrow (ET). For each slot am / mid / pm with no content_posts row for that for_date+slot in ('review','approved','scheduled','posted'):
1. Concept by season:
   - Nov 15 – Jan 6: holiday, game_day, accent, security, app. Skip july4/halloween.
   - Jan 7 – Feb 14: accent, security, invisible_day, game_day, luxury.
   - Feb 15 – May: accent, invisible_day, backyard, security, install, price, location.
   - Jun – Jul 4: july4, backyard, accent. Jul 5 – Aug: backyard, accent, security.
   - Sep – Oct: halloween, game_day, holiday, accent.
   Idea = `content_ideas` (status active) for the concept: highest score (null 0), then fewest uses, skipping headlines used in 14 days and anything LEARN FROM ERIC excludes.
2. Asset from `content_assets` passing every rule above; prefer `yuzu` over `bosso`; `kind='clip'` for clip_reel, `photo` for photo/headline_static; ads (`kind='ad'`) use format `ad_repost`.
3. Render: `python3 engine/render.py '<plan json>' out/` (format, asset_url, asset_kind, headline, sub, slug `YYYYMMDD-am|mid|pm`). Look at the result (open the image / a video frame); fix cut-off text by shortening the headline.
4. Host: commit to `posts/YYYY/MM/<slug>.<ext>` on `yuzu-ad-media`, push (pull --rebase on reject). URL `https://cdn.jsdelivr.net/gh/efleming531/shadow-clone@<commit>/posts/YYYY/MM/<file>`.
5. Save for review: one content_posts row per platform (facebook, instagram): asset_id, platform, kind 'organic', status 'review', for_date, slot, scheduled_for (slot time with ET offset), headline, caption (idea caption + 3–5 local hashtags; Facebook version ends with yuzulighting.com, Instagram says "link in bio"), concept, format, media_url, batch (= for_date), run_id, created_by 'engine'.
Summary line: "3 posts ready to approve for <day> in the CRM (Content → Approve)" — this goes to Eric's phone.

## 3. SCHEDULE runs (7:47am, 11:47am, 5:47pm)
a. Replacements: for rows with status 'rejected' and `want_replacement = true` (and no replacement built yet — set want_replacement=false on the rejected rows once you build it) for a for_date of today/tomorrow whose slot is still 90+ minutes away and has no other live row → build a replacement exactly like BUILD step 2 (status 'review', same for_date/slot) and say so in the summary ("replacement for <slot> ready to approve").
b. Schedule approved: rows with status 'approved' and no buffer_id, scheduled_for ≥ 10 minutes from now:
   Buffer `upload_asset` with the media_url (URL only — file PUT uploads are blocked), wait until ready (`list_assets`), then `create_post` on that row's platform channel: schedulingType automatic, mode customScheduled, dueAt = scheduled_for.
   - Facebook: metadata.facebook.type `post` for images, `reel` for vertical video.
   - Instagram: images type `post`; video type `reel` with shouldShareToFeed true.
   Save buffer_id, status 'scheduled'. Increment `content_ideas.uses`.
   Approved rows whose time is already within 10 minutes or passed: schedule for now + 15 minutes.
c. Expire: rows still 'review' whose scheduled_for has passed → status 'skipped'.

## 4. Learn (Sunday 8:47pm BUILD run, after building)
Rank concepts and formats by Eric's approval rate (30 days) and performance score (engagements / max(reach,1) × 100). Pause the bottom 20% of ideas with ≥3 scored uses. Write 3 new headline+caption ideas for the top 2 concepts as `status='active'`, shaped by what Eric approved and his rejection notes. Summarize in one paragraph.

## 5. Finish
Update the run: status `ok` (or `error` with reason), finished_at, summary, node_results jsonb keyed by flow node id:
`{"trigger":{"ok":true},"pick":{...},"render":{...},"buffer":{"scheduled":n},"log":{"rows":n},"score":{"scored":n},"learn":{"avoided":[...]}}`.
