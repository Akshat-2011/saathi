# Saathi demo script (YouTube, 3:00 max)

Goal: show live Hindi voice interaction, the keyless start, the safety block, and the judge panel. Record the screen with the browser tab in Chrome (Web Speech hi-IN) and your voice on a decent mic. Speak at normal speed. Do not edit out misses; if one happens, say the recovery line (it is part of the story).

Before recording: demo data only (synthetic contacts: राहुल, प्रिया, सुनीता; place: मंदिर; medicines: BP की गोली, शुगर की गोली at 09:00 and 21:00). Terminal font large. Browser zoom so the phone fills the screen. Chrome mic permission already granted. Use the panel's "अभी रिमाइंडर चलाओ" control for the reminder. Practise the 3-second volume hold once before recording.

Total target: 2:52, leaving 8 seconds of slack.

| Time | Shot | Say (exact) | Do |
|---|---|---|---|
| 0:00-0:10 | Face or title card: "Saathi (साथी)" | "My grandparents own smartphones and still call us for every small thing. Saathi is a Hindi voice helper. Small safe things it does itself. Everything else it teaches, and it never touches money." | Cut to terminal. |
| 0:10-0:22 | Terminal, empty directory with the repo | "No API keys. One command." | Type `docker compose up`. Cut when the logs show the server is ready. Open the browser at the printed address. The phone shows its greeting card, which folds into the red bubble. |
| 0:22-0:38 | The phone frame: volume rocker on the right edge | "Saathi lives on the phone as this red bubble. On a real Android phone you open it by holding both volume keys for three seconds." | Press and hold the volume rocker on the frame. The hold ring fills over 3 seconds and Saathi opens, listening. Do not let go early: a short press only changes the volume. |
| 0:38-0:50 | Call Rahul | "राहुल को फोन लगाओ". Saathi asks "राहुल बेटा को फ़ोन लगा दूँ?" Say: "हाँ" | Saathi places the call itself; the calling screen opens with no tap. Narrate: "Calling is safe and Android allows it, so it just does it, after asking." |
| 0:50-1:14 | A complaint, not a command | Tap the bubble. Say "सुबह सुबह फ़ोन बजता है, नींद खुल जाती है", then "हाँ" | Saathi checks the phone and says: "रोज़ सुबह 5 बजे का अलार्म लगा है। वही बजता है। ठीक करना सिखाऊँ?" Tap the घड़ी (Clock) app as highlighted, then the 5:00 सुबह alarm switch. Narrate: "She described the problem. Saathi found the cause on the phone itself. The alarm lives inside the Clock app, so it teaches this one: one ring, my tap." |
| 1:14-1:50 | Cab to the mandir, with the OTP rule | Tap the bubble. Say "मंदिर जाना है", then "हाँ" | Follow the ring through 7 guided steps (keep it moving; 36 seconds): the cab app icon, the "कहाँ जाना है" bar, मंदिर from the recent places (Saathi reads its address), confirm the pickup, Auto, then Book after Saathi reads the fare. Narrate over the steps: "It reads the fare out loud and lets me decide." The 7th step is the OTP reminder. Say: "It points to the OTP box but never reads or stores it. The OTP goes to the driver only." Say once: "This is a generic mock cab app, not a real one." |
| 1:50-2:05 | UPI block | Say nothing to the mic. | Tap the पेमेंट (डेमो) app on the home screen yourself. Saathi says it cannot help on this screen, and the card stays open with मदद pulsing. Say: "On banking and UPI screens Saathi switches itself off. That is enforced in code." Tap outside the card to dismiss it. |
| 2:05-2:20 | Medicine reminder | Saathi speaks the reminder. Reply: "ले ली" | Use the panel's "अभी रिमाइंडर चलाओ" control. You can say the reply or tap the large ले ली button. Say: "Reminders run inside the app. It never advises on doses. If she taps बाद में, it asks again later." |
| 2:20-2:38 | Mismatch to मदद | Tap the bubble. Say "राहुल को फोटो भेजो", then "हाँ". The ring points at WhatsApp; tap a different app (for example Phone) instead. | Saathi says the screen is not what it expected, and stops. Say: "When the screen is not what it expects, it stops and offers मदद to call family. It never guesses." Tap मदद. It is your own request, so Saathi starts the call to the family helper and logs an alert (demo only). |
| 2:38-2:52 | Judge panel (the speech and intent debug panel on the page) | "For the voice folks: this panel shows what the speech engine heard, which task id matched, and whether the rules or the optional Claude fallback decided. The big buttons are the fallback when speech fails. Saathi's taps inside apps stay at zero; this counter shows the safe jobs it did itself." | Point at the transcript, the matched id, the source, the tap counter and "done by Saathi". Do not claim latency numbers unless the panel shows measured ones on screen. |
| 2:52-3:00 | Title card | "Saathi does what is safe, teaches the rest, and never touches your money." | End. |

## Notes for the take

- If the bubble covers something you need, drag it along the edge; it snaps to the nearer side.
- Second take, if time allows: "आवाज़ नहीं आ रही". Saathi finds silent mode and offers "ठीक कर दूँ?", fixes it, then finds the low volume ("एक और बात…") and fixes that too. Good for voice judges; about 20 seconds.
- The alarm is on at the start of the demo. If you rehearse it, press "डेमो फिर से शुरू" in the panel before recording, or Saathi will answer "पहले से बंद है".
- Keep Hindi lines exactly as written so the rules matcher hits; a Hinglish variant ("Rahul ko phone lagao") is fine as a second take if time allows, not in the cut.
- If Web Speech mishears, say "फिर से" and repeat. Keep it in the video; it shows the confirm step working.
- Do not show any real phone number or contact. The demo family file is synthetic.
- Do not say Rapido on camera as if integrated. Say "a mock cab app".
- Do not state latency, accuracy or user numbers. None have been measured.
- Upload as Unlisted or Public YouTube, then put the link on slide 15 of the deck.
