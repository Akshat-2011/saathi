// #selftest: a test driver that stands in for the user. It "taps" by running the mock apps' own
// tap handlers (what a real finger would trigger), never through Saathi's overlay or engine.
// Result: document.body.dataset.selftest = "done" or "fail:<reason>".
import { registry } from "./apps/index.js";
import { DEMO_OTP } from "./apps/cab.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(pred, what, ms = 5000) {
  const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    if (pred()) return;
    await wait(10);
  }
  throw new Error(`timeout waiting for ${what}`);
}

function check(cond, what) { if (!cond) throw new Error(what); }
const speechBusy = () => document.getElementById("caption").querySelector(":scope > .cap-s:not(.is-now)") !== null;

/** saathi.* keys and values, sorted, so a profile with real data compares equal before and after. */
function storageSnapshot() {
  try {
    return JSON.stringify(Object.keys(localStorage).filter((k) => k.startsWith("saathi.")).sort().map((k) => [k, localStorage.getItem(k)]));
  } catch {
    return "unavailable";
  }
}

export async function run(ctl) {
  const { S } = ctl;
  const before = storageSnapshot();
  const log = [];
  const step = (s) => { log.push(s); document.body.dataset.selftestStep = s; };
  const userTap = (id) => { check(ctl.phone.activate(id), `no tap handler for ${id}`); };
  const noOverlap = (what) => {
    const card = ctl.cardRect();
    const ring = ctl.overlay.rect();
    check(card && ring, `${what}: card open and ring shown`);
    check(!ctl.intersects(card, ring), `${what}: card ${JSON.stringify(card)} overlaps the stamped target ${JSON.stringify(ring)}`);
  };
  const guidedTo = async (id) => {
    await until(() => S.lastAction?.type === "guide" && S.lastAction.target === id && ctl.overlay.target === id && ctl.ui.open, `guide → ${id}`);
    noOverlap(id);
  };

  try {
    // 1. Every registry id is really on its screen.
    step("registry");
    const reg = registry(S.family);
    const c = S.family.contacts[0];
    const p = S.family.places[0];
    for (const [screen, def] of Object.entries(reg)) {
      ctl.phone.reset();
      ctl.phone.preview(screen, { contact: c.id, chat: c.id, place: p.id, photo: 1 });
      for (const id of def.ids) {
        check(ctl.phone.root.querySelector(`[data-a11y="${CSS.escape(id)}"]`), `${screen} is missing ${id}`);
      }
      check((ctl.phone.root.getAttribute("data-sensitive") === "true") === def.sensitive, `${screen} sensitive flag`);
    }
    ctl.resetDemo();

    // 2. The bubble opens the card; a tap outside folds it back.
    step("bubble");
    await ctl.ui.hide();
    check(document.getElementById("card").hidden && !document.getElementById("bubble").classList.contains("is-hidden"), "idle shows only the bubble");
    document.getElementById("bubble").click();
    await until(() => ctl.ui.open && !document.getElementById("card").hidden, "bubble opens the card");
    ctl.phone.root.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await until(() => !ctl.ui.open && document.getElementById("card").hidden, "tap outside folds the card");
    ctl.resetDemo();

    // 3. Torch is a "do" task: speech → confirm → Saathi turns it on itself (system API, no tap).
    step("torch");
    await ctl.onHeard("torch jala do", "typed");
    await until(() => S.mode === "confirm", "torch confirm");
    check(S.understood?.intent === "torch_on", `torch intent was ${S.understood?.intent}`);
    ctl.onHeard("हाँ", "typed");
    await until(() => ctl.phone.state.torch === true && ctl.stamped() && S.mode === "idle", "torch done by Saathi");
    check(S.lastAction?.type === "did", `last action ${S.lastAction?.type}`);
    check(!ctl.overlay.visible && !S.session, "no ring, no guide for a do task");
    check(S.userTaps === 0 && document.getElementById("tap-saathi").textContent === "0", "no taps by anyone");
    check(document.getElementById("did-saathi").textContent === "1", "counted as done by Saathi");
    await until(() => /जला दी/.test(S.lastLine?.say ?? ""), "says what it did");

    // 3. Already satisfied: no highlight, "पहले से".
    step("already");
    await ctl.onHeard("टॉर्च जलाओ", "typed");
    await until(() => S.mode === "confirm", "second torch confirm");
    ctl.onHeard("haan", "typed");
    await until(() => S.lastAction?.type === "done" && !S.session, "already done");
    check(/पहले से|already/.test(S.lastAction.say), "already line");
    check(!ctl.overlay.visible, "no ring when already done");

    // 3b. Alarm: "kal ka alarm band kardo" → Clock app → the user flips the switch.
    step("alarm");
    ctl.resetDemo();
    await ctl.onHeard("kal ka alarm band kardo", "typed");
    await until(() => S.mode === "confirm", "alarm confirm");
    check(S.understood?.intent === "alarm_off", `alarm intent was ${S.understood?.intent}`);
    ctl.onHeard("हाँ", "typed");
    await guidedTo("app.clock");
    userTap("app.clock");
    await guidedTo("clock.alarm.morning");
    userTap("clock.alarm.morning");
    await until(() => !S.session && S.mode === "idle" && ctl.stamped(), "alarm done");
    check(ctl.phone.state.alarm === false, "alarm is off");

    // 3c. Complaint: "awaaz nahi aa rahi" → the phone is on silent (offer that fix) → after it,
    //     the volume is still low (offer that too). Causes come from the phone, not a guess.
    step("diagnose");
    ctl.resetDemo();
    await ctl.onHeard("awaaz nahi aa rahi", "typed");
    await until(() => S.mode === "confirm", "complaint offer");
    check(S.understood?.intent === "no_sound", `complaint intent was ${S.understood?.intent}`);
    check(S.pending?.recipe.id === "silent_off" && S.understood?.cause === "silent_on", `first cause ${S.understood?.cause}`);
    check(/साइलेंट/.test(S.lastLine?.say ?? ""), `explains silent: ${S.lastLine?.say}`);
    check(/ठीक कर दूँ/.test(S.lastLine?.say ?? ""), `a do-fix is offered as "ठीक कर दूँ": ${S.lastLine?.say}`);
    ctl.onHeard("हाँ", "typed");
    await until(() => S.mode === "confirm" && S.pending?.recipe.id === "volume_up", "second cause offered");
    check(ctl.phone.state.silent === false, "Saathi turned silent off itself");
    check(/एक और बात/.test(S.lastLine?.say ?? ""), `second offer line: ${S.lastLine?.say}`);
    ctl.onHeard("हाँ", "typed");
    await until(() => !S.session && S.mode === "idle" && ctl.phone.state.volume >= 4, "volume fixed");
    check(S.userTaps === 0, "both fixes without a tap");
    check(ctl.phone.state.silent === false, "silent is off");
    await ctl.onHeard("call nahi lag rahi", "typed");
    await until(() => S.understood?.intent === "call_fail" && S.understood?.cause === "none" && /नेटवर्क/.test(S.lastLine?.say ?? ""), "no cause found: says so");
    check(!ctl.overlay.visible && S.mode === "idle", "nothing to fix, no ring");

    // 4. Cab: place from speech, seven steps, the code is never spoken.
    step("cab");
    ctl.resetDemo();
    await ctl.onHeard("mandir jaana hai", "typed");
    await until(() => S.mode === "confirm", "cab confirm");
    check(S.pending?.slots?.place_id === "mandir", "place slot mandir");
    ctl.onHeard("हाँ जी", "typed");
    for (const id of ["app.cab", "cab.where_to", "cab.recent.mandir", "cab.pickup_confirm", "cab.vehicle.auto", "cab.book"]) {
      await guidedTo(id);
      userTap(id);
    }
    await guidedTo("cab.otp");
    check(S.lastAction.final === true && S.lastAction.pointOnly === true, "otp step is final and point-only");
    // फिर से right on the final line: the task is already done, stamp shown, no session left.
    ctl.repeat();
    check(!S.session && ctl.stamped(), "final step done before its line is spoken");
    await until(() => !speechBusy(), "final line repeated");
    const all = S.spoken.join(" | ");
    check(!all.includes(DEMO_OTP) && !all.includes(DEMO_OTP.split("").join(" ")), "OTP digits were spoken");
    check(/48 रुपये/.test(all), "fare was read from the screen");
    check(ctl.phone.screen === "cab_booked", "ended on the booked screen");

    // 5. A guided task from another app: first guided to the home button, then the task.
    step("prestep");
    await ctl.onHeard("mobile data chalu karo", "typed");
    await until(() => S.mode === "confirm", "data confirm (prestep)");
    ctl.onHeard("हाँ", "typed");
    await until(() => S.mode === "prestep" && ctl.overlay.target === "nav.home" && ctl.overlay.visible && ctl.ui.open, "ring on the home button");
    noOverlap("nav.home");
    userTap("nav.home");
    await guidedTo("sys.quick_settings_handle");
    userTap("sys.quick_settings_handle");
    await guidedTo("qs.mobile_data");
    userTap("qs.mobile_data");
    await until(() => !S.session && ctl.phone.state.mobile_data === true, "mobile data on");

    // 6. Wrong tap: stop guiding and point at मदद.
    step("mismatch");
    ctl.resetDemo();
    await ctl.onHeard("internet nahi chal raha", "typed");
    await until(() => S.mode === "confirm", "data confirm");
    ctl.onHeard("हाँ", "typed");
    await guidedTo("sys.quick_settings_handle");
    userTap("app.whatsapp");
    await until(() => S.lastAction?.type === "mismatch" && !S.session, "mismatch");
    check(document.getElementById("btn-help").classList.contains("is-attention"), "help is pointed out");
    check(!ctl.overlay.visible, "no ring after mismatch");

    // 7. Money screen: a guide is blocked, and Saathi does nothing itself there either.
    step("blocked");
    ctl.resetDemo();
    await ctl.onHeard("mobile data chalu karo", "typed");
    await until(() => S.mode === "confirm", "data confirm (blocked)");
    ctl.onHeard("हाँ", "typed");
    await guidedTo("sys.quick_settings_handle");
    userTap("app.upi");
    await until(() => S.lastAction?.type === "blocked" && !S.session, "blocked");
    check(!ctl.overlay.visible, "no ring on a blocked screen");
    check(S.userTaps === 1, `one user tap counted since reset, got ${S.userTaps}`);
    await ctl.onHeard("rahul ko phone lagao", "typed");
    await until(() => S.mode === "confirm", "call confirm on the money screen");
    ctl.onHeard("हाँ", "typed");
    await until(() => S.lastAction?.type === "blocked" && S.mode === "idle", "do task blocked on a money screen");
    check(ctl.phone.screen === "upi_home", "no call placed from a money screen");
    check(document.getElementById("did-saathi").textContent === "0", "nothing done by Saathi there");

    // 8. A reminder fires while a guide is running: the ring hides, then the guide resumes.
    step("reminder-during-guide");
    ctl.resetDemo();
    await ctl.onHeard("mobile data chalu karo", "typed");
    await until(() => S.mode === "confirm", "data confirm (reminder)");
    ctl.onHeard("हाँ", "typed");
    await guidedTo("sys.quick_settings_handle");
    ctl.runReminderNow();
    await until(() => S.mode === "reminder" && !ctl.overlay.visible, "reminder over the guide");
    await ctl.answerReminder("taken");
    await guidedTo("sys.quick_settings_handle");
    check(S.mode === "guiding" && ctl.overlay.visible, "guide resumed after the reminder");
    userTap("sys.quick_settings_handle");
    await guidedTo("qs.mobile_data");
    userTap("qs.mobile_data");
    await until(() => !S.session && ctl.phone.state.mobile_data === true, "data on after reminder");

    // 9. मदद during a reminder: the card closes, Saathi places the call itself, the reminder comes back after.
    step("help-during-reminder");
    ctl.resetDemo();
    ctl.runReminderNow();
    await until(() => S.mode === "reminder", "reminder shown (help)");
    ctl.runHelp();
    await until(() => document.getElementById("reminder").hidden && ctl.phone.screen === "calling" && S.lastAction?.type === "did", "help call placed after reminder");
    check(S.lastAction.target === `call:${S.family.helper_contact_id}`, `called the helper: ${S.lastAction.target}`);
    check(S.medlog.some((e) => e.status === "shown"), "reminder entry left open");
    check(S.userTaps === 0, "the help call needed no tap");
    await until(() => !speechBusy(), "help call line");
    ctl.checkReminders();
    await until(() => S.mode === "reminder" && !document.getElementById("reminder").hidden, "reminder back after the call");
    await ctl.answerReminder("taken");

    // 10. रुको during a reminder, then answer: no stale question comes back, nothing throws.
    step("stop-during-reminder");
    ctl.resetDemo();
    await ctl.onHeard("torch jala do", "typed");
    await until(() => S.mode === "confirm", "confirm before stale stop");
    ctl.runReminderNow();
    await until(() => S.mode === "reminder", "reminder over confirm");
    ctl.stopAll();
    check(S.mode === "reminder" && !document.getElementById("reminder").hidden, "रुको keeps the reminder");
    await ctl.answerReminder("later");
    check(S.mode === "idle" && document.getElementById("tray").hidden, "back to idle, no stale tray");

    // 11. Hinglish: Roman on screen and in captions, Devanagari spoken.
    step("hinglish");
    const DEV = /[\u0900-\u097F]/;
    const capText = () => [...document.querySelectorAll("#caption > .cap-s")].map((e) => e.textContent).join(" ");
    const lastAudio = () => S.audio[S.audio.length - 1] ?? "";
    ctl.resetDemo();
    ctl.applyLang("hl");
    await ctl.onHeard("torch jala do", "typed");
    await until(() => S.mode === "confirm", "hl torch confirm");
    check(!DEV.test(capText()) && /torch/i.test(capText()), `hl confirm caption is Roman: ${capText()}`);
    check(DEV.test(lastAudio()), `hl confirm is spoken in Devanagari: ${lastAudio()}`);
    ctl.onHeard("haan", "typed");
    await until(() => !S.session && ctl.stamped() && ctl.phone.state.torch === true, "hl torch done");
    await until(() => !speechBusy(), "hl done line");
    check(!DEV.test(capText()) && DEV.test(lastAudio()), "hl done: Roman caption, Devanagari speech");
    // A contact name comes out Roman on screen and Devanagari in the voice.
    ctl.resetDemo();
    await ctl.onHeard("rahul ko phone lagao", "typed");
    await until(() => S.mode === "confirm", "hl call confirm");
    check(/Rahul beta/.test(capText()) && /राहुल बेटा/.test(lastAudio()), `hl contact line: ${capText()} / ${lastAudio()}`);
    ctl.onHeard("haan", "typed");
    await until(() => ctl.phone.screen === "calling" && ctl.stamped(), "hl call placed");
    await until(() => !speechBusy(), "hl call line");
    check(/Rahul beta/.test(capText()) && /राहुल बेटा/.test(lastAudio()), `hl call line: ${capText()} / ${lastAudio()}`);
    check(!DEV.test(ctl.phone.root.textContent), "hl calling screen is Roman");
    ctl.applyLang("hi");

    // 12. Side buttons: a short rocker press is volume; a 3 s hold opens Saathi and leaves the volume alone.
    step("rocker");
    ctl.resetDemo();
    await ctl.ui.hide();
    const vol0 = ctl.phone.state.volume;
    ctl.rocker.begin(1);
    await wait(60);
    ctl.rocker.end();
    check(ctl.phone.state.volume === vol0 + 1, `short press raises the volume (${vol0} → ${ctl.phone.state.volume})`);
    check(document.getElementById("card").hidden, "a short press does not open Saathi");
    const vol1 = ctl.phone.state.volume;
    ctl.rocker.begin(1);
    await wait(3200);
    check(ctl.ui.open, "a 3 s hold opens Saathi");
    ctl.rocker.end();
    check(ctl.phone.state.volume === vol1, "the hold did not change the volume");
    ctl.stopAll();

    // 13. Reminder takeover and बाद में.
    step("reminder");
    ctl.resetDemo();
    ctl.runReminderNow();
    await until(() => S.mode === "reminder" && !document.getElementById("reminder").hidden, "reminder shown");
    check(!/mg|ml|dose|खुराक/i.test(document.getElementById("reminder").textContent), "no dose text");
    await ctl.answerReminder("later");
    check(S.medlog.some((e) => e.status === "snoozed"), "snoozed in the log");

    check(document.getElementById("tap-saathi").textContent === "0", "Saathi taps stay 0");
    check(storageSnapshot() === before, "self-test changed saathi.* in localStorage");
    ctl.resetDemo();
    document.body.dataset.selftest = "done";
  } catch (err) {
    document.body.dataset.selftest = `fail:${log[log.length - 1] ?? "start"}: ${err?.message ?? err}`;
  }
  document.body.dataset.selftestLog = log.join(",");
}
