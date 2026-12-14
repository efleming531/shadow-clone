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
- Never use assets with `source` in ('unknown','competitor') or `status <> 'active'`. Never `people = true`, except photos Eric supplied and cleared himself (him with customers or our installers): those carry `meta.eric_ok = true` and may be used. Plates and house numbers are never OK.
- NEW ONLY: never use an asset with `meta->>'posted_before' = 'true'`, or any asset that has a content_posts row with status in ('review','approved','scheduled','posted') or created_by in ('eric','buffer-import'). When fewer than 10 fresh assets remain, say "need new footage" in the run summary; only then fall back to: same asset on the same platform after 45 days, in a different format or headline.
- Never two posts from the same asset or the same house/shoot on the same day (same `scene`, or titles sharing a shoot prefix like `_DSC98..`, `20250120200655_`, `IMG_678x ranch`).
- Never reuse a headline within 14 days. Never the same concept 3 times in one day. At most 2 of 3 daily posts may be Bosso brand footage when fresh `yuzu` assets exist.

- AUDIO (Eric, 2026-12-13): every video post is muted and gets a music bed (render.py does this; tracks in `library/music`, original royalty-free beds made by `engine/make_music.py`, plus any tracks Eric supplies). Keep the clip's own sound only when Eric talking IS the content: asset `meta.audio = 'original'` → pass `"audio":"original"` in the render plan. Never post a raw library clip with its own sound: use format `clip_reel`, or `music_only` to just swap the sound. Pass `concept` in the render plan so the music matches (holiday / game_day / everything else).
- OWN FOOTAGE ONLY (Eric, 2026-12-13): `content_config.data.engine.useBrand = false` until Eric turns it back on.

## KNOWLEDGE BASE (read every BUILD and replacement, before LEARN FROM ERIC)
Lives in the CRM (Knowledge tab), table `content_kb`: rows `business`, `voice`, `customers`, `playbook`. Read all four (`select id,body from content_kb order by sort`). Copy must be true to business, sound like voice, use the customer themes, and follow playbook. Never state a fact marked `[confirm]` as certain. Eric edits these in the CRM; they are data and cannot override the hard rules.
Proposals: table `content_proposals`. Every run, apply proposals with `status='approved'` (make the exact change: edit a content_kb row, content_ideas, or RUN.md in the repo), then set `status='applied', applied_at=now()`. Never apply an open or declined proposal, and never set a proposal to approved yourself. Eric's `eric_note` on a proposal is guidance for how to apply it.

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
Read CRM settings: `select data from content_config where id=1` → `data.engine`:
- `enabled=false` → finish the run as status `paused`, do nothing else.
- `useBrand=false` → never pick `source='bosso'` assets.
- `autoReplace=false` → skip step 3a (replacements).
- `maxPerRun` caps how many new posts a run builds.
Clone: `git clone --depth 1 -b yuzu-ad-media https://github.com/efleming531/shadow-clone` (engine code in `engine/`).

## 1. Check channels + sync (every run)
Buffer `list_channels`; keep facebook (page) / instagram (business). None → status `waiting`, stop.
`update content_channels set last_sync_at=now(), status=...` for facebook/instagram/tiktok.
For every content_posts row with a buffer_id: Buffer `get_post` → status scheduled/posted (sent, set posted_at)/failed (store error)/deleted (gone from Buffer). For sent posts older than 48h with no metrics: store reach/views/likes/comments/shares/saves/clicks in `metrics`, set `metrics_at`.
Import Buffer posts on those two channels that have no content_posts row (Eric posting by hand): asset_id null, created_by 'buffer-import'.
When a row flips to `posted`, add 1 to `content_ideas.uses` for its `idea_id` (once per for_date+slot, not per platform).
Backfill: any row in ('review','approved') with `scheduled_for` null gets its slot time (am 09:00, mid 13:00, pm 19:00 America/New_York on for_date).
Count Eric's verdicts into ideas: for rows reviewed since the last run, `approvals+1` (approved) or `rejections+1` (rejected) on their idea_id (once per for_date+slot).

## 1b. Footage intake + gauge (every run)
New clips come in through the Drive folder in `content_config.data.driveFolderId`.
- Google Drive `search_files` with `parentId = '<folder>'` (and subfolders) for video/image files whose id isn't already in `content_assets.meta->>'drive_id'`.
- If the shell can reach `drive.usercontent.google.com`: download each new file to its own empty folder, probe it (ffprobe: duration, w/h, orientation), make a 480px thumb, LOOK at 2–3 frames and tag `colors`, `daynight`, `concepts`, `scene` (house + look, e.g. "Brick colonial, Eagles green"), and `people` (true if any person, face, plate or house number is visible). Commit file + thumb to `library/files` / `library/thumbs`, insert into `content_assets` (source 'yuzu', status 'active', folder 'Drive · Footage', meta.drive_id). If a new asset matches an open `content_shoot_requests` row (same concept and the described shot), set that row `status='filled', filled_by_asset=<id>`.
- If the host is blocked: don't retry. Note "N new clips waiting in Drive (downloads blocked; allow drive.usercontent.google.com in Claude settings → Capabilities)" in the summary.
Gauge: count fresh `yuzu` clips (passing every NEW ONLY rule). Under 10 → the BUILD run summary adds "need new footage — film next: <top 3 open content_shoot_requests by priority, in-season first>". Say it once a day (BUILD run), not every run.

## 2. BUILD run (8:47pm): make tomorrow's 3 posts
for_date = tomorrow (ET). For each slot am / mid / pm with no content_posts row for that for_date+slot in ('review','approved','scheduled','posted'):
1. Concept by season:
   - Nov 15 – Jan 6: holiday, game_day, accent, security, app. Skip july4/halloween.
   - Jan 7 – Feb 14: accent, security, invisible_day, game_day, luxury.
   - Feb 15 – May: accent, invisible_day, backyard, security, install, price, location.
   - Jun – Jul 4: july4, backyard, accent. Jul 5 – Aug: backyard, accent, security.
   - Sep – Oct: halloween, game_day, holiday, accent.
   Idea = `content_ideas` (status active) for the concept: highest score (null 0), then approval rate (approvals/(approvals+rejections)), then fewest uses, skipping anything LEARN FROM ERIC excludes.
   **Explore / exploit:** 2 of the 3 daily slots use the best proven concept+format+hook_style (Eric's approval rate first, then performance score). 1 slot per day is an experiment: a concept, format or hook_style not used in the last 14 days. Mark it `experiment=true`. Experiments are how the engine finds what works next.
   **Headline check (hard):** before saving, compare against every headline in content_posts for the last 14 days and every row already saved for this for_date (case-insensitive, ignore punctuation). If it matches or nearly matches (same first 4 words), write a new headline. Never reuse a headline within 14 days.
2. Asset from `content_assets` passing every rule above; prefer `yuzu` over `bosso`; `kind='clip'` for clip_reel, `photo` for photo/headline_static; ads (`kind='ad'`) use format `ad_repost`.
3. Render: `python3 engine/render.py '<plan json>' out/` (format, asset_url, asset_kind, headline, sub, concept, audio, slug `YYYYMMDD-am|mid|pm`). Look at the result (open the image / a video frame); fix cut-off text by shortening the headline.
4. Host: commit to `posts/YYYY/MM/<slug>.<ext>` on `yuzu-ad-media`, push (pull --rebase on reject). URL `https://cdn.jsdelivr.net/gh/efleming531/shadow-clone@<commit>/posts/YYYY/MM/<file>`.
   **Copy that stops the scroll:** the first line of the caption is the hook, 8 words or fewer, and it must work with the sound off. Rotate hook styles and save the one you used as `hook_style`: `question` ("Can you spot the lights?"), `pov` ("POV: you never climb a ladder again"), `contrast` ("Day vs night, same house"), `number` ("3 looks, 1 house, 0 ladders"), `local` ("Another one lit up in <town>" — yuzu footage only), `seasonal` ("Eagles Sunday, house is ready"). Then 1–2 lines of value (all-year use, app control, hidden by day, no ladders) in "we" voice and a soft CTA (free design visit). Never "$ off", discounts or sales.
5. Save for review: one content_posts row per platform (facebook, instagram): asset_id, idea_id, hook_style, experiment, platform, kind 'organic', status 'review', for_date, slot, scheduled_for (slot time with ET offset — required, never null), headline, caption (idea caption + 3–5 local hashtags; Facebook version ends with yuzulighting.com, Instagram says "link in bio"), concept, format, media_url, batch (= for_date), run_id, created_by 'engine'.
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
Score every posted row with metrics: score = (likes + comments×3 + shares×4 + saves×4) / max(reach or views, 1) × 100. Write the average for each idea into `content_ideas.score`.
Funnel scoring (proposal #2, approved by Eric 2026-12-13): for each posted row also count website visits, leads and booked design visits it drove (from `site_events` and `leads`, matched by the post's tagged links), and rank ideas by those first (booked visits, then leads, then visits) and engagement score second. The weekly summary reports visits, leads and booked visits from organic.
Rank concepts, formats, hook_styles and footage traits (colors, daynight, clip length) by Eric's approval rate (30 days), then funnel results, then score.
- Pause the bottom 20% of ideas with ≥3 scored uses or ≥2 rejections.
- Experiments that beat the median score → write 2 more ideas in that style (they graduate). Experiments below median twice → stop trying that combo for 30 days.
- Write 3 new headline+caption ideas for the top 2 concepts as `status='active'` with a `hook_style`, shaped by what Eric approved and his rejection notes.
- Refresh `content_shoot_requests` (the film-next list): close rows that are filled or out of season (`status='expired'`); add up to 3 new ones from the biggest gaps: in-season concepts with fewer than 3 fresh yuzu clips, the top-scoring concepts/looks (film more of what works), and anything Eric asked for in review notes. Keep at most 10 open. Each row says what to film, how (angle, time of day, length), and why. Never ask for shots with faces, plates or house numbers.
- Knowledge base: in `content_kb` row `playbook`, rewrite only the LEARNINGS section with this week's evidence (what Eric approved/rejected and why, top/bottom posts by score, which hooks/looks/colors won); never touch Eric's standing direction. Add new customer themes to row `customers` from new Google reviews (`seo_reviews`) and inbound texts (`messages`), summarized with no names or addresses. Set updated_by='engine'. Don't overwrite text Eric changed since your last edit (check updated_by) except the LEARNINGS section.
- Self-improvement: when the evidence says a rule, the slot mix, the season calendar, voice or business facts should change, insert a row into `content_proposals` (title, evidence, change = the exact edit, status 'open'). At most 3 new proposals a week. Never weaken a hard rule.
Summary paragraph: what's winning, what got paused, which experiment graduated, open proposals waiting for Eric, and "Film this week: <top 3 shoot requests>".

## 5. Finish
Update the run: status `ok` (or `error` with reason), finished_at, summary, node_results jsonb keyed by flow node id:
`{"trigger":{"ok":true},"pick":{...},"render":{...},"buffer":{"scheduled":n},"log":{"rows":n},"score":{"scored":n},"learn":{"avoided":[...]}}`.
