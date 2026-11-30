# Saathi demo script (YouTube, 3:00 max)

Goal: show live Hindi voice interaction, the keyless start, the safety block, and the judge panel. Record the screen with the browser tab in Chrome (Web Speech hi-IN) and your voice on a decent mic. Speak at normal speed. Do not edit out misses; if one happens, say the recovery line (it is part of the story).

Before recording: demo data only (synthetic contacts: राहुल, प्रिया, सुनीता; place: मंदिर; medicines: BP की गोली, शुगर की गोली at 09:00 and 21:00). Terminal font large. Browser zoom so the phone fills the screen. Chrome mic permission already granted. Have one medicine reminder set about 20 seconds ahead (use the panel's "fire reminder now" control if the build has one).

Total target: 2:50, leaving 10 seconds slack.

| Time | Shot | Say (exact) | Do |
|---|---|---|---|
| 0:00-0:12 | Face or title card: "Saathi (साथी): guide, don't tap" | "My grandparents own smartphones and still call us for every small thing. Saathi is a Hindi voice helper. It never taps for them. It shows where to tap, and they do it." | Cut to terminal. |
| 0:12-0:30 | Terminal, empty directory with the repo | "No API keys. One command." | Type `docker compose up`. Cut when logs show the server is ready. Open the browser at the printed address; the phone simulator appears. |
| 0:30-0:40 | Phone simulator; point at the three always-on buttons | "Three big buttons are always there: रुको, फिर से, मदद." | Hover each. |
| 0:40-1:00 | Call Rahul | (tap mic) "राहुल को फोन लगाओ" Saathi repeats and asks. Say: "हाँ" | Two steps: the ring goes to the Phone app, then to Rahul's name. Tap each as highlighted; tapping the name starts the call. Narrate: "One ring, one short line, my finger does the tap." |
| 1:00-1:10 | Torch | (tap mic) "टॉर्च जलाओ" then "हाँ" | Tap the yellow bar at the top as highlighted, then the torch button in quick settings (two taps). |
| 1:10-1:55 | Cab to the mandir, with the OTP rule | (tap mic) "मंदिर जाना है" then "हाँ" | Follow the ring through 7 guided steps: cab app icon, the "कहाँ जाना है" bar, pick मंदिर from the recent places (Saathi reads its address), confirm the pickup, Auto, then Book after Saathi reads the fare. Narrate over the steps: "It reads the fare out loud and lets me decide." The 7th step is the OTP reminder. Say: "It points to the OTP box but never reads or stores it. The OTP goes to the driver only." Say once: "This is a generic mock cab app, not a real one." |
| 1:55-2:10 | UPI block | Say nothing to the mic. | Tap the पेमेंट (डेमो) app on the home screen yourself. Saathi speaks that it cannot help on this screen and stays off. Say: "On banking and UPI screens Saathi switches itself off. Safety is enforced in code." |
| 2:10-2:30 | Medicine reminder | Saathi speaks the reminder. Reply: "ले ली" | You can say it or tap the large ले ली button. Say: "Reminders run inside the app. It never advises on doses. If she taps बाद में, it asks again later." |
| 2:30-2:42 | Mismatch to मदद | (tap mic) "राहुल को फोटो भेजो" then "हाँ". The ring points at WhatsApp; tap a different app (for example Phone) instead. | Saathi says it cannot match the screen and stops. Say: "When the screen is not what it expects, it stops, and offers मदद to call family. It never guesses." Tap मदद; it is your own request, so Saathi starts the call to the family helper and logs an alert (demo only). |
| 2:42-2:55 | Judge panel (the speech and intent debug panel in the page) | "For the voice folks: this panel shows what the speech engine heard, which task id matched, and whether the rules or the optional Claude fallback decided. Large buttons are the fallback when speech fails." | Point at transcript, matched id, source, and confirm state. Do not claim latency numbers unless the panel shows measured ones on screen. |
| 2:55-3:00 | Title card | "Saathi. Guide, don't tap." | End. |

## Notes for the take

- Keep Hindi lines exactly as written so the rules matcher hits; a Hinglish variant ("Rahul ko phone lagao") is fine as a second take if time allows, not in the cut.
- If Web Speech mishears, say "फिर से" and repeat. Keep it in the video; it shows the confirm step working.
- Do not show any real phone number or contact. The demo family file is synthetic.
- Do not say Rapido on camera as if integrated. Say "a mock cab app".
- Do not state latency, accuracy or user numbers. None have been measured.
- Upload as Unlisted or Public YouTube, then put the link on slide 15 of the deck.
