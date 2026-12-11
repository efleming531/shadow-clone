# Yuzu content engine — run playbook

One run = one post (FB + IG). Twice a day: 9:30am and 6:30pm ET.
Supabase project `yebqfyuqxzejkpxtktdh`. Buffer org `6b1c420df7898ed910a5f3b0` (account timezone America/New_York).

## Hard rules (never break)
- Post only to Buffer channels that are Eric's Yuzu Lighting Facebook Page and Instagram. No Facebook groups. No TikTok until a TikTok channel exists in Buffer.
- No boosting, no ad spend, no Meta ads changes.
- Value-based copy only. Never "$ off", discounts or sales.
- Copy says "we", never "I".
- Assets with `source = 'bosso'` are brand footage: never caption them as a South Jersey job, never use the `location` concept with them.
- Assets with `source = 'unknown'` or `people = true` or `status <> 'active'` are never posted.
- Never post the same asset to the same platform twice. Never post the same headline twice within 14 days.

## 0. Start the run
Insert into `automation_runs` (automation_id `content-engine`, status `running`, started_at now()) and keep its id.
Clone the media repo: `git clone --depth 1 -b yuzu-ad-media https://github.com/efleming531/shadow-clone` (engine code is in `engine/`).

## 1. Check channels
Buffer `list_channels`. Keep only channels whose service is facebook (type page) or instagram (business).
If none: finish the run with status `waiting`, summary "Waiting on Facebook Page / Instagram to be connected in Buffer", and stop.

## 2. Pick the concept
Season rules for the date (ET):
- Nov 15 – Jan 6: favor holiday, game_day, accent, security, app. Skip july4/halloween.
- Jan 7 – Feb 14: accent, security, invisible_day, game_day (Eagles playoffs), luxury.
- Feb 15 – May: accent, invisible_day, backyard, security, install, price, location.
- Jun – Jul 4: july4, backyard, accent. Jul 5 – Aug: backyard, accent, security.
- Sep – Oct: halloween, game_day, holiday (early bird thinking), accent.
Morning run alternates video/photo; evening run prefers video (clip_reel).
Use `content_ideas` (status active) for the chosen concept: pick the highest `score` (null = 0), tie-break by fewest `uses`, skipping headlines used in the last 14 days in `content_posts`.

## 3. Pick the asset
From `content_assets` where status='active', people=false, source in ('yuzu','bosso'), concepts contains the concept (fall back to any concept tag that fits the idea), and the asset has NOT been posted on the target platform (`content_posts` with that asset_id/platform and status in ('draft','scheduled','posted')).
Prefer `yuzu` over `bosso`. Prefer `kind='clip'` for clip_reel, `kind='photo'` for photo/headline_static. Ad files (`kind='ad'`) use format `ad_repost`.
If nothing qualifies, try another concept from the season list. If the library is exhausted, finish with status `waiting`, summary "Library exhausted — need new footage".

## 4. Render
`python3 engine/render.py '<plan json>' out/` with plan: format, asset_url (the asset's `url`), asset_kind, headline, sub (optional), slug `YYYYMMDD-am|pm`.
Needs: python3-pil, ffmpeg (`pip install pillow --break-system-packages` if missing). Look at the result (open the image / a frame) before posting; if text is cut off, shorten the headline.

## 5. Host + upload
Commit the rendered file to the repo at `posts/YYYY/MM/<slug>.<ext>` on branch `yuzu-ad-media` and push (pull --rebase on reject).
Public URL: `https://cdn.jsdelivr.net/gh/efleming531/shadow-clone@<commit>/posts/YYYY/MM/<file>`
(If the container can't reach jsDelivr, that's fine — Buffer can.) Do NOT use Buffer `upload_asset` with `file` + PUT: uploads.buffer.com is blocked from the cloud container. Always pass the jsDelivr `url`.
Buffer `upload_asset` (url), wait until ready with `list_assets`.

## 6. Post
APPROVAL MODE (current, set by Eric 2026-12-11): every post is created as a Buffer DRAFT (`saveToDraft: true`) — never queued or published. Eric approves drafts in Buffer himself. Log `content_posts.status = 'draft'`. Only switch to auto-queue if Eric explicitly says so (then this paragraph gets removed).
For each connected FB/IG channel, Buffer `create_post`, schedulingType `automatic`, saveToDraft true:
- Facebook: metadata.facebook.type `post` for images, `reel` for vertical video.
- Instagram: images type `post`; video type `reel` with shouldShareToFeed true.
Caption = idea caption + 3–5 local hashtags (#southjersey #njhomes #permanentlighting #permanentlights #holidaylights). Never claim a bosso asset is a local job.
Insert one `content_posts` row per platform: asset_id, platform ('facebook'|'instagram'), kind 'organic', status 'draft', caption, headline, concept, format, buffer_id, media_url (the hosted jsDelivr file), run_id, created_by 'engine'. `url` is reserved for the live post link once Buffer reports it sent. Increment `content_ideas.uses`.

## 7. Score (every run)
For `content_posts` in status draft/scheduled/posted: first sync status from Buffer `get_post` (draft → still draft; sent → posted with posted_at). For posts sent more than 48h ago and metrics null: Buffer `get_post` / `get_aggregated_post_metrics` → store reach/likes/comments/shares/saves/clicks in `metrics`, set `metrics_at`, status 'posted', and `posted_at`.
Idea score = average of (engagements / max(reach,1)) × 100 across its scored posts.

## 8. Learn (Sunday evening run only)
Rank concepts and formats by score over the last 28 days. Mark the bottom 20% of ideas with ≥3 scored uses `status='paused'`. Write 3 new headline+caption ideas for the top 2 concepts (same rules) as `status='active'`. Put a one-paragraph summary in the run summary.

## 8b. Channels
After syncing, `update content_channels set last_sync_at=now(), status=<connected|disconnected>` for facebook/instagram/tiktok from Buffer `list_channels` (tiktok row gets the channel id + 'connected' if a TikTok channel appears).

## 9. Finish
Update the run: status `ok` (or `error` with the reason), finished_at, summary (what was posted where), node_results jsonb keyed by flow node id:
`{"trigger":{"ok":true},"pick":{"concept":..,"asset":..},"render":{"file":..},"buffer":{"channels":n},"log":{"rows":n},"score":{"scored":n}}`
Update `automations` set last_run=now() where id='content-engine' if that column exists.
