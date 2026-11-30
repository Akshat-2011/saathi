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

export async function run(ctl) {
  const { S } = ctl;
  const log = [];
  const step = (s) => { log.push(s); document.body.dataset.selftestStep = s; };
  const userTap = (id) => { check(ctl.phone.activate(id), `no tap handler for ${id}`); };
  const guidedTo = (id) => until(() => S.lastAction?.type === "guide" && S.lastAction.target === id && ctl.overlay.target === id, `guide → ${id}`);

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

    // 2. Torch: speech → confirm → two guided taps → done.
    step("torch");
    await ctl.onHeard("torch jala do", "typed");
    await until(() => S.mode === "confirm", "torch confirm");
    check(S.understood?.intent === "torch_on", `torch intent was ${S.understood?.intent}`);
    ctl.onHeard("हाँ", "typed");
    await guidedTo("sys.quick_settings_handle");
    check(ctl.overlay.visible, "ring visible on the handle");
    userTap("sys.quick_settings_handle");
    await guidedTo("qs.torch");
    userTap("qs.torch");
    await until(() => !S.session && S.mode === "idle" && !document.getElementById("done-stamp").hidden, "torch done");
    check(ctl.phone.state.torch === true, "torch is on");
    check(!ctl.overlay.visible, "no ring after done");

    // 3. Already satisfied: no highlight, "पहले से".
    step("already");
    await ctl.onHeard("टॉर्च जलाओ", "typed");
    await until(() => S.mode === "confirm", "second torch confirm");
    ctl.onHeard("haan", "typed");
    await until(() => S.lastAction?.type === "done" && !S.session, "already done");
    check(/पहले से|already/.test(S.lastAction.say), "already line");
    check(!ctl.overlay.visible, "no ring when already done");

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
    await until(() => !S.session && !document.getElementById("done-stamp").hidden, "cab done");
    const all = S.spoken.join(" | ");
    check(!all.includes(DEMO_OTP) && !all.includes(DEMO_OTP.split("").join(" ")), "OTP digits were spoken");
    check(/48 रुपये/.test(all), "fare was read from the screen");
    check(ctl.phone.screen === "cab_booked", "ended on the booked screen");

    // 5. From another app: first guided to the home button, then the task.
    step("prestep");
    await ctl.onHeard("phone silent se hatao", "typed");
    await until(() => S.mode === "confirm", "silent confirm");
    ctl.onHeard("हाँ", "typed");
    await until(() => S.mode === "prestep" && ctl.overlay.target === "nav.home" && ctl.overlay.visible, "ring on the home button");
    userTap("nav.home");
    await guidedTo("sys.quick_settings_handle");
    userTap("sys.quick_settings_handle");
    await guidedTo("qs.silent");
    userTap("qs.silent");
    await until(() => !S.session && ctl.phone.state.silent === false, "silent off");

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

    // 7. Money screen: blocked, no ring.
    step("blocked");
    ctl.resetDemo();
    await ctl.onHeard("rahul ko phone lagao", "typed");
    await until(() => S.mode === "confirm", "call confirm");
    ctl.onHeard("हाँ", "typed");
    await guidedTo("app.phone");
    userTap("app.upi");
    await until(() => S.lastAction?.type === "blocked" && !S.session, "blocked");
    check(!ctl.overlay.visible, "no ring on a blocked screen");
    check(S.userTaps === 1, `one user tap counted since reset, got ${S.userTaps}`);

    // 8. Reminder takeover and बाद में.
    step("reminder");
    ctl.resetDemo();
    ctl.runReminderNow();
    await until(() => S.mode === "reminder" && !document.getElementById("reminder").hidden, "reminder shown");
    check(!/mg|ml|dose|खुराक/i.test(document.getElementById("reminder").textContent), "no dose text");
    await ctl.answerReminder("later");
    check(S.medlog.some((e) => e.status === "snoozed"), "snoozed in the log");

    check(document.getElementById("tap-saathi").textContent === "0", "Saathi taps stay 0");
    ctl.resetDemo();
    document.body.dataset.selftest = "done";
  } catch (err) {
    document.body.dataset.selftest = `fail:${log[log.length - 1] ?? "start"}: ${err?.message ?? err}`;
  }
  document.body.dataset.selftestLog = log.join(",");
}
