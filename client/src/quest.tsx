import { useEffect, useState } from "react";
import {
  fetchQuestProgress, loadHandle, loadHumanPass, loadWallet, saveHandle, saveWallet,
  submitQuestProof, validateHandle, validateProofUrl, validateWallet,
  type HumanProof, type QuestSubmission,
} from "./backend";
import { HumanCheck } from "./human-check";

export type QuestState = Record<string, boolean>;
const X_URL = "https://x.com/MiniaturesRh";
const PINNED_URL = "https://x.com/MiniaturesRh/status/2138593510710231543";
const DEV_X_URL = "https://x.com/Llord_boomer";

type Task = { id: string; title: string; body: string; xp: number; actionLabel: string; href?: string; anchor?: string; color: string; proofLabel: string; proofHint: string; placeholder: string };

export const TASKS: Task[] = [
  { id: "follow-project", title: "Follow @MiniaturesRh", xp: 100, actionLabel: "FOLLOW THE PROJECT", href: X_URL, color: "var(--accent)",
    body: "Follow the project account, then submit your own profile link. A reviewer opens it and checks your following list before XP counts.",
    proofLabel: "Your X profile link", proofHint: "Reviewer checks @MiniaturesRh is in your following.", placeholder: "https://x.com/yourhandle" },
  { id: "follow-founder", title: "Follow the founder @Llord_boomer", xp: 100, actionLabel: "FOLLOW THE FOUNDER", href: DEV_X_URL, color: "var(--pink)",
    body: "Follow the founder, then submit your own profile link for review.",
    proofLabel: "Your X profile link", proofHint: "Reviewer checks @Llord_boomer is in your following.", placeholder: "https://x.com/yourhandle/following" },
  { id: "like-pinned", title: "Like the pinned post", xp: 50, actionLabel: "OPEN PINNED POST", href: PINNED_URL, color: "var(--cyan)",
    body: "Like the pinned or latest campaign post on the project profile, then submit your likes page link.",
    proofLabel: "Your likes link", proofHint: "Reviewer checks the liked post on your account.", placeholder: "https://x.com/yourhandle/likes" },
  { id: "repost-pinned", title: "Repost the pinned post", xp: 75, actionLabel: "OPEN PINNED POST", href: PINNED_URL, color: "#facc15",
    body: "Repost the pinned or latest campaign post, then submit your profile link where the repost shows.",
    proofLabel: "Your X profile link", proofHint: "Reviewer checks the repost on your profile.", placeholder: "https://x.com/yourhandle" },
  { id: "reply", title: "Reply with your take", xp: 75, actionLabel: "JOIN THE REPLIES", href: PINNED_URL, color: "var(--blue)",
    body: "Reply to a project post with which shadow you are watching and why. Submit the link to your reply post.",
    proofLabel: "Link to your reply post", proofHint: "Must be a post link from your own handle.", placeholder: "https://x.com/yourhandle/status/..." },
  { id: "quote-tweet", title: "Quote tweet the campaign post", xp: 125, actionLabel: "OPEN PINNED POST", href: PINNED_URL, color: "#facc15",
    body: "Quote the pinned or campaign post with your own take on the hidden 3D characters. Submit your quote post link.",
    proofLabel: "Link to your quote post", proofHint: "Must be a post link from your own handle.", placeholder: "https://x.com/yourhandle/status/..." },
  { id: "create", title: "Create something in the studio", xp: 150, actionLabel: "OPEN THE STUDIO", anchor: "#studio", color: "var(--pink)",
    body: "Make a meme, GIF or caption in the Studio, post it on X tagging @MiniaturesRh, then submit that post link.",
    proofLabel: "Link to your creation post", proofHint: "Reviewer checks the post tags @MiniaturesRh.", placeholder: "https://x.com/yourhandle/status/..." },
  { id: "explore-art", title: "Meet the shadows", xp: 100, actionLabel: "EXPLORE THE MYSTERY", anchor: "#art", color: "var(--accent)",
    body: "Open the Art view, flip the shadows to their glimpses, then post on X naming your favourite shadow. Submit that post link.",
    proofLabel: "Link to your favourite-shadow post", proofHint: "Different post link from your reply mission.", placeholder: "https://x.com/yourhandle/status/..." },
];

export function Quest({ onToggle }: { done: QuestState; onToggle: (id: string, value: boolean) => void }) {
  const [handle, setHandle] = useState(() => (typeof window === "undefined" ? "" : loadHandle()));
  const [wallet, setWallet] = useState(() => (typeof window === "undefined" ? "" : loadWallet()));
  const [submissions, setSubmissions] = useState<Record<string, QuestSubmission>>({});
  const [approvedXp, setApprovedXp] = useState(0);
  const [pendingXp, setPendingXp] = useState(0);
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [proof, setProof] = useState<HumanProof | null>(null);
  const [humanRefresh, setHumanRefresh] = useState(0);
  const totalXp = TASKS.reduce((s, t) => s + t.xp, 0);
  const identityReady = !validateHandle(handle) && !validateWallet(wallet);

  async function refresh(h: string) {
    if (validateHandle(h)) return;
    try {
      const remote = await fetchQuestProgress(h);
      setSubmissions(remote.submissions); setApprovedXp(remote.xp); setPendingXp(remote.pendingXp ?? 0);
      for (const t of TASKS) onToggle(t.id, remote.submissions[t.id]?.status === "approved");
    } catch { /* backend warming up */ }
  }
  useEffect(() => { void refresh(loadHandle()); /* eslint-disable-next-line */ }, []);

  async function submit(task: Task) {
    const hp = validateHandle(handle); const wp = validateWallet(wallet);
    if (hp || wp) { setMessages(m => ({ ...m, [task.id]: `Register first above: ${hp ?? wp}` })); return; }
    const url = (proofs[task.id] ?? "").trim();
    const up = validateProofUrl(url, task.id, handle);
    if (up) { setMessages(m => ({ ...m, [task.id]: up })); return; }
    const pass = loadHumanPass();
    const human = pass ? { passToken: pass } : proof;
    if (!human) { setMessages(m => ({ ...m, [task.id]: "Complete the human check above first." })); return; }
    setBusy(task.id); setMessages(m => ({ ...m, [task.id]: "" }));
    try {
      saveHandle(handle); saveWallet(wallet);
      const result = await submitQuestProof(handle, wallet, task.id, url, human);
      setSubmissions(result.quest.submissions); setApprovedXp(result.quest.xp); setPendingXp(result.quest.pendingXp ?? 0);
      onToggle(task.id, result.submission.status === "approved");
      setMessages(m => ({ ...m, [task.id]: result.submission.status === "approved"
        ? "Approved. XP counted." : "Proof submitted. PENDING REVIEW. XP counts only after a human checks it." }));
    } catch (err) {
      setHumanRefresh(r => r + 1);
      setMessages(m => ({ ...m, [task.id]: err instanceof Error ? err.message : "Submission failed. Try again." }));
    } finally { setBusy(""); }
  }

  return (
    <section id="quest" className="relative mt-14 scroll-mt-28 sm:mt-20" aria-label="Follow and engage quest">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl leading-tight sm:text-4xl">FOLLOW AND ENGAGE QUEST</h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-[var(--dim)]">
            Eight missions, {totalXp} XP. No mark-done button and no instant XP:
            register your X handle and wallet, do each task, submit proof from
            your own account, and XP counts only after manual review.
          </p>
        </div>
        <div className="bg-[var(--surface)] px-5 py-4 text-center" style={{ boxShadow: "inset 0 6px 0 0 var(--accent)" }}>
          <p className="font-pixel text-sm text-[var(--accent)]">{approvedXp} / {totalXp} XP APPROVED</p>
          <p className="mt-1 text-sm font-semibold">{pendingXp} XP pending review</p>
          <p className="text-xs text-[var(--dim)]">300 approved XP is the suggested whitelist bar</p>
        </div>
      </div>

      <form className="mt-6 grid gap-3 border-2 border-[var(--accent)] bg-[var(--surface)] p-5" onSubmit={e => { e.preventDefault(); saveHandle(handle); saveWallet(wallet); void refresh(handle); }}>
        <h3 className="font-pixel text-[11px] text-[var(--accent)]">STEP 1 · REGISTER HANDLE + WALLET</h3>
        <p className="text-sm text-[var(--dim)]">One X handle is bound to one EVM wallet. The same pair must be used for every mission and your whitelist application. A handle or wallet already bound to a different partner is rejected.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">X handle<input id="quest-handle" inputMode="text" autoCapitalize="none" spellCheck={false} value={handle} onChange={e => setHandle(e.target.value)} placeholder="your X handle" autoComplete="username" maxLength={25} className="border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold" /></label>
          <label className="grid gap-1 text-sm font-bold">EVM wallet<input id="quest-wallet" inputMode="text" autoCapitalize="none" value={wallet} onChange={e => setWallet(e.target.value)} placeholder="0x wallet address" autoComplete="off" spellCheck={false} maxLength={42} className="border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold" /></label>
        </div>
        <HumanCheck idPrefix="quest" refreshKey={humanRefresh} onProof={setProof} />
        <div><button type="submit" className="pixel-btn bg-[var(--accent)] px-4 py-2.5 font-pixel text-[10px] text-[var(--accent-ink)]">SAVE + CHECK MY STATUS</button></div>
        {!identityReady && <p className="text-sm font-semibold text-[#facc15]">Add a valid X handle and full 0x wallet before submitting any proof.</p>}
      </form>

      <article className="mt-6 border-2 border-[var(--border)] bg-[var(--surface)] p-5" aria-label="How quest verification works">
        <h3 className="font-pixel text-[11px] text-[var(--cyan)]">HOW VERIFICATION WORKS</h3>
        <div className="mt-3 grid gap-3 text-sm leading-relaxed text-[var(--dim)] sm:grid-cols-2">
          <p><strong className="text-[var(--text)]">Proof required:</strong> every mission needs a link from your own X account. Links belonging to another handle are rejected automatically.</p>
          <p><strong className="text-[var(--text)]">Manual review:</strong> follow, like and repost cannot be auto-checked without X API access, so a human opens your proof and checks the action before approving. Nothing is instant.</p>
          <p><strong className="text-[var(--text)]">Pending is not XP:</strong> submitted missions show pending review. Only approved XP counts toward the 300 XP whitelist bar.</p>
          <p><strong className="text-[var(--text)]">Anti-farm:</strong> handle and wallet are bound 1:1, proof links cannot be recycled across post missions, submissions are human-checked and rate limited, and fake proof is rejected at review.</p>
        </div>
      </article>

      <ol className="mt-6 grid gap-3 lg:grid-cols-2" aria-label="Quest mission cards">
        {TASKS.map((task, i) => {
          const sub = submissions[task.id];
          const approved = sub?.status === "approved";
          return (
            <li id={`quest-task-${task.id}`} key={task.id} className={`flex gap-4 border-2 p-5 ${approved ? "border-[var(--accent)] bg-[var(--surface-2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <span aria-hidden="true" className="font-pixel flex h-11 w-11 shrink-0 items-center justify-center text-xs" style={{ background: approved ? "var(--accent)" : "black", color: approved ? "var(--accent-ink)" : task.color, border: `2px solid ${task.color}` }}>{approved ? "✓" : i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-bold">{task.title}</h3>
                  <span className="font-pixel text-[10px]" style={{ color: task.color }}>+{task.xp} XP AFTER APPROVAL</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{task.body}</p>
                {sub && <p role="status" className={`mt-2 border-2 px-3 py-2 text-sm font-semibold ${approved ? "border-[var(--accent)] text-[var(--accent)]" : sub.status === "rejected" ? "border-[#fda4af] text-[#fda4af]" : "border-[#facc15] text-[#facc15]"}`}>
                  {approved ? "APPROVED. XP counted." : sub.status === "rejected" ? "REJECTED. Do the task and submit fresh proof." : "PENDING REVIEW. XP not counted yet."}{" "}
                  <a href={sub.url} target="_blank" rel="noreferrer" className="underline">View proof</a></p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={task.href ?? task.anchor} {...(task.href ? { target: "_blank", rel: "noreferrer" } : {})} className="pixel-btn px-3 py-2 font-pixel text-[9px] text-black" style={{ background: task.color }}>{task.actionLabel}</a>
                </div>
                <form className="mt-4 grid gap-2" onSubmit={e => { e.preventDefault(); void submit(task); }}>
                  <label htmlFor={`proof-${task.id}`} className="text-sm font-bold">{task.proofLabel}</label>
                  <input id={`proof-${task.id}`} type="url" inputMode="url" value={proofs[task.id] ?? ""} onChange={e => setProofs(p => ({ ...p, [task.id]: e.target.value }))} placeholder={task.placeholder} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={300} className="w-full border-2 border-[var(--border)] bg-black px-3 py-2.5 font-semibold placeholder:text-[var(--dim)]" />
                  <p className="text-xs text-[var(--dim)]">{task.proofHint}</p>
                  <div><button type="submit" disabled={busy === task.id || !identityReady} className="pixel-btn bg-[var(--accent)] px-4 py-2.5 font-pixel text-[10px] text-[var(--accent-ink)] disabled:opacity-50">{busy === task.id ? "SUBMITTING" : "SUBMIT PROOF FOR REVIEW"}</button></div>
                  {messages[task.id] && <p role="status" className="text-sm font-semibold text-[var(--accent)]">{messages[task.id]}</p>}
                </form>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
