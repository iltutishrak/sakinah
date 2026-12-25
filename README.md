# Sakinah

Sakinah is a browser-based Muslim daily companion. The core app runs without an account, API keys, a database or a build system. Optional background push uses a separate delivery service. The original code is available under the MIT license. Read [credits](dist/credits.txt) for the separate licenses of the scripture datasets, city data, libraries, icons and fonts.

[Open Sakinah](https://iltutishrak.github.io/sakinah/) · [GitHub](https://github.com/iltutishrak/sakinah)

## Start here

1. Extract the complete source archive. Open [dist/index.html](dist/index.html) or serve the static files with `python3 -m http.server 8000 --directory dist --bind 127.0.0.1` and open http://127.0.0.1:8000/.
2. Select the location in the header. **Makkah is the example until you choose a place.** Use device location, search the included GeoNames directory or supply latitude, longitude and an IANA time zone. Re-select when traveling. The app does not continuously track you.
3. Confirm your city, time zone, Asr rule and local mosque schedule. Settings include twelve calculation presets, per-time offsets, high-latitude and polar options, clock format and Hijri date adjustments.
4. Select the bell to enable alerts. For calendar export, choose **All five at start** or customize each prayer. Choose 30, 90 or 365 days and import the downloaded .ics file into a calendar that handles VALARM. Check that notifications work. Replace events when changing location.

Deploy the contents of dist on any HTTPS static host to enable features such as device location and service workers. On supported browsers, install from the browser menu. The app caches prayer tools first, then saves the city directory, Arabic scripture and translations for offline use. Verify offline readiness in More before disconnecting. Open other translations online first. Browser storage can be evicted. The extracted project includes every translation. Map searches, recitation links, official guidance and source downloads require a connection on the hosted app.

## iPhone with Chrome

1. Open the live app in Chrome. Tap **Share → Add to Home Screen**, enable **Open as Web App** if offered and tap **Add**.
2. Launch the new icon, confirm your city and compare the times with your mosque.
3. On iOS 16.4 or later, tap the bell, choose **Enable all five notifications** and tap **Allow**. Check for the immediate test, then tap **Test in 30 seconds**, close Sakinah and lock your phone. If you miss it, check Settings → Notifications → Sakinah, Lock Screen and Focus. The alerts use notification sounds, without a full adhan.
4. The [optional push service](push/README.md) needs an internet connection. Your phone calculates a year of times and refreshes them when opened after a week or when settings change. Open the app online after traveling and select your new location.
5. If push is unavailable, **Enable in-app alerts** shows banners only while Sakinah is visible. If you choose the separate calendar export, use a dedicated calendar and remove overlaps to prevent duplicate reminders.

## Update an older iPhone installation

If Qibla still says “This diagram stays fixed as you turn”, open the Home Screen app online. Leave it open for about 20 seconds, close it fully using the app switcher, then reopen it. Keep the icon and saved data. You can also open [Live Qibla](https://iltutishrak.github.io/sakinah/qibla.html) directly in a browser. Browser and Home Screen copies may have separate settings. Allow motion access if prompted. **Live** appears only when the phone provides a usable heading.

## Personalize the web app

- Under **More → Add to home screen**, check offline readiness and see instructions for Safari and Chrome. The web app requires no store or account.
- Select the location and use **Save place** to remember up to eight places. Saved places keep calculation settings when you switch. A new place starts with regional defaults. The app does not follow a trip in the background.
- **My mosque** accepts a personal schedule with start and end dates. Confirm each entry with your mosque. Congregation times are separate from the calculated prayer starts used by alerts. Jumuʿah has its own Friday entry. **Month** shows all calculated starts using a 24-hour clock.
- Each prayer has its own alert lead time. Optionally skip the Friday Dhuhr event. The Ramadan panel exports a separate calendar for end-of-suhoor warnings and estimated sunsets. Confirm actual iftar and lunar dates locally. Calendar files are snapshots and cannot be changed by the app once imported.
- Choose a date in the prayer log and pause tracking without providing a reason. The pause hides counts for that date, keeps previous entries and has no effect on calendar reminders.
- In a surah, **Reading options** changes Arabic text size, paper color, automatic reading position and verse reveal practice. The position is estimated from the first visible verse. Use the book marker for manual control.

## Daily and seasonal tools

- Today shows the next obligatory prayer, sunrise, a daily verse, an editable seven-day prayer log, and seasonal shortcuts. The date controls change the timetable. The live countdown always follows the current instant.
- Qur’an includes all 114 surahs, ten translations and transliteration. Search by name, verse number like 2:255, or text. Use the book marker to resume and the bookmark for favorites. More includes a 30-juz plan.
- **Qibla** starts on Today and resumes when you return. Tap the dial to expand it. Small fluctuations are filtered while you turn. Allow motion access and hold the phone flat. The target is relative to true north, while some sensors report magnetic north. Use **Check against true north** to correct the heading only if you have an independent reference. This adjustment resets when the app reloads. If the sensor stops sending headings, the app waits for a fresh reading. Use exact coordinates near the Kaaba.
- Tasbih includes independent counters. More includes duʿas, the five pillars, a prayer outline, night times, a mosque search and the calendar.
- Ramadan includes dawn and sunset estimates, fasting records and night worship resources. Hajj and Umrah include separate checklists and seven-count aids for tawaf and saʿi. Consult your official guide for sequencing and exceptions.
- Wealth zakat accepts eligible amounts and a local nisab. Fitr takes the number covered and local rate. These are simplified estimates. No money is transferred or recorded.
- The main navigation and timing interface support English, Arabic, Bangla, Indonesian, Urdu, French and Turkish. Some tools and guidance remain in English.

## Accuracy and privacy

The app is a planning aid without formal scholarly certification. [Adhan JS](https://github.com/batoulapps/adhan-js) estimates times at the selected coordinates. Country presets and Asr defaults are editable starting points. [Method notes](PRAYER-METHODS.md) describe angles, adjustments and limitations. Above 48° absolute latitude, automatic twilight uses one seventh of the night. The default polar rule uses the nearest viable latitude. Use a trusted local timetable in extreme conditions. The Umm al-Qura preset adds 30 minutes to Isha on estimated Ramadan nights. Hijri labels use the browser’s Umm al-Qura calendar by civil date. Confirm lunar events with local authorities and Hajj dates with Saudi authorities.

Location, saved mosque times, reading position and practice records are in local browser storage without encryption. Anyone using the same profile could see them. Clear them in Settings under Sources and privacy. Calculations stay local. Opting into direct push sends a push subscription and prayer start times to the configured service. Times may suggest your region. Turn off notifications at the bell to remove the schedule. Hosting providers may log requests. The mosque link sends selected coordinates to Google Maps only when opened. Other external links use their respective providers.

## Develop and verify

- Run `node tests/core.cjs` with Node 20+ and full ICU. It checks content structure, time zones, date-line behavior, solstices, Asr, Isha, offsets, next-prayer rollover and Qibla. Fixed comparison values for December 25, 2026 use AlAdhan [Makkah](https://api.aladhan.com/v1/timings/25-12-2026?latitude=21.42664&longitude=39.82563&method=4) and [Dhaka](https://api.aladhan.com/v1/timings/25-12-2026?latitude=23.7104&longitude=90.40744&method=1&school=1), with a one-minute tolerance.
- With Playwright and Chrome installed, serve dist on localhost and run `node tests/browser.cjs http://127.0.0.1:8000/` for a mobile regression test. Run tests/interaction.cjs the same way for simulated sensor, correction and reminder checks. Neither test replaces a real phone test.
- Edit dist/schedule.js for calculations, dist/app.js for the dashboard, dist/daily.js for personal settings and scheduling, dist/tools.js for other screens and dist/labels.js for localization. Keep upstream scripture strings unchanged. Report suspected errors with the edition, source and verse number.
- Increment the cache version in dist/sw.js, dist/tools.js and dist/daily.js when static assets change. Run `python3 release.py` to regenerate dist/sakinah.zip before publishing. It includes the project and omits the archive itself.
- Contributions should include reproducible tests, primary references for religious guidance and screenshots for layout changes. Use fictional data for examples. Do not include user locations, worship records or secrets in reports.

