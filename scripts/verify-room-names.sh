#!/bin/bash
# One-shot verification: room names in booking picker + gallery floor chips.
# The sandbox reaps background servers between tool calls, so this script
# brings the dev server up, runs the whole browser pass, and saves screenshots
# — all within a single Bash invocation.

set -u
cd /home/z/my-project

# 1. Ensure dev server is responding; restart if not.
code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 10 2>/dev/null || echo 000)
if [ "$code" != "200" ]; then
  pkill -f "next dev" 2>/dev/null; sleep 1
  setsid nohup npm run dev > /dev/null 2>&1 < /dev/null &
  disown
  for i in $(seq 1 40); do
    code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/ --max-time 15 2>/dev/null || echo 000)
    [ "$code" = "200" ] && break
    sleep 3
  done
fi
echo "server: HTTP $code"
[ "$code" = "200" ] || { echo "server failed to start"; exit 1; }

AB="agent-browser"

# 2. Booking flow — floor picker with named bedrooms.
# NOTE: the app reads the hash only on initial load, so include a cache-busting
# query param to force a real navigation instead of a same-document hash change.
$AB open "http://localhost:3000/?v=$(date +%s)#booking" > /dev/null
$AB wait --load networkidle > /dev/null
$AB wait 1200 > /dev/null
$AB eval "(()=>{const el=Array.from(document.querySelectorAll('button')).find(b=>b.getAttribute('aria-pressed')!==null&&b.textContent.includes('private bedroom'));if(!el) return 'ROOM CARD MISSING';el.click();return 'room mode on'})()"
$AB wait --text "Pick your floor" > /dev/null

# Ground floor first
$AB eval "(()=>{const gf=Array.from(document.querySelectorAll('button')).find(b=>b.getAttribute('aria-pressed')!==null&&b.textContent.includes('Ground Floor'));gf.click();return 'gf picked'})()" > /dev/null
$AB wait --text "Bedrooms on the Ground Floor" > /dev/null
sleep 0.4
echo "GF ROOMS: $($AB eval "(()=>{return Array.from(document.querySelectorAll('button[aria-pressed]')).filter(b=>b.closest('[role=region]')).map(b=>b.getAttribute('aria-label')).join(' || ')})()" | tr -d '\"')"

# First floor
$AB eval "(()=>{const ff=Array.from(document.querySelectorAll('button')).find(b=>b.getAttribute('aria-pressed')!==null&&b.textContent.includes('First Floor'));ff.click();return 'ff picked'})()" > /dev/null
$AB wait --text "Bedrooms on the First Floor" > /dev/null
sleep 0.4
echo "FF ROOMS: $($AB eval "(()=>{return Array.from(document.querySelectorAll('button[aria-pressed]')).filter(b=>b.closest('[role=region]')).map(b=>b.getAttribute('aria-label')).join(' || ')})()" | tr -d '\"')"

# Mobile screenshot of the picker (scroll to the floor section)
$AB set viewport 375 780 > /dev/null
$AB eval "(()=>{const h=Array.from(document.querySelectorAll('h3')).find(e=>e.textContent.includes('Pick your floor'));h.scrollIntoView();return 'scrolled'})()" > /dev/null
$AB wait 500 > /dev/null
$AB screenshot /tmp/render/verify-picker-names-mobile.png > /dev/null
echo "saved picker screenshot"

# 3. Gallery — Rooms album floor chips.
$AB set viewport 1280 900 > /dev/null
$AB eval "(()=>{const g=Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim().startsWith('Gallery'));g.click();return 'gallery'})()" > /dev/null
$AB wait --text "Photo Gallery" > /dev/null
$AB eval "(()=>{const r=Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim().startsWith('Rooms'));if(r){r.click();return 'rooms album'}return 'already on rooms'})()" > /dev/null
$AB wait 800 > /dev/null
echo "GALLERY CHIPS: $($AB eval "(()=>{const chips=Array.from(document.querySelectorAll('span.rounded-full.bg-sand')).map(e=>e.textContent.trim().replace(/\s+/g,' '));return chips.join(' || ')||'NO CHIPS FOUND'})()" | tr -d '\"')"
$AB screenshot /tmp/render/verify-gallery-floors.png > /dev/null
echo "saved gallery screenshot"
echo "DONE"
