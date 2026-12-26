"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useCallback, useState } from "react";
import { HoldButton } from "@/components/ui/HoldButton";
import { toast } from "@/components/ui/Toasts";
import { qrModules, qrPath } from "@/lib/utils/qr";
import { accountStore, changeTwoStep, closeDevices, readAccount, sessionEnded, type AccountInfo } from "../lib/account";
import { CodeForm } from "./CodeForm";

const EVENT: Record<string, string> = {
  signup: "Account created",
  login: "Logged in",
  "wrong-password": "Wrong password",
  "wrong-code": "Wrong code",
  signout: "Signed out",
  "signout-others": "Signed out other devices",
  "two-step-on": "Two-step sign-in turned on",
  "two-step-off": "Two-step sign-in turned off",
  "token-reused": "Closed a copied sign-in",
};
const when = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const small = "min-h-11 shrink-0 rounded-lg border border-sandstone-300 px-4 text-sm font-semibold text-navy-900";

/** Devices, two-step sign-in and recent activity, folded away until asked for. */
export function AccountSecurity() {
  const [info, setInfo] = useState<AccountInfo | "loading" | "down">("loading");
  const load = useCallback(async () => {
    const result = await readAccount();
    if (result === "signed-out") {
      sessionEnded();
      toast("Please log in again.", { bad: true });
    } else setInfo(result);
  }, []);

  async function close(which: { id: string } | { others: true }, done: string) {
    if (await closeDevices(which)) toast(done);
    else toast("That didn't work. Try again.", { bad: true });
    void load();
  }

  return (
    <details className="mt-4 rounded-xl bg-white text-ink" onToggle={(e) => e.currentTarget.open && void load()}>
      <summary className="flex min-h-12 cursor-pointer items-center px-4 font-semibold text-navy-900">Security and devices</summary>
      <div className="flex flex-col gap-5 px-4 pb-4">
        {info === "loading" && <p role="status" className="text-sm text-ink-soft">Loading…</p>}
        {info === "down" && (
          <p role="alert" className="text-sm">
            Couldn&rsquo;t load this. <button type="button" onClick={() => void load()} className="min-h-11 font-semibold text-saffron-600 underline">Try again</button>
          </p>
        )}
        {typeof info === "object" && (
          <>
            <section>
              <h4 className="text-lg text-navy-900">Signed-in devices</h4>
              <ul className="mt-1 divide-y divide-sandstone-200">
                {info.devices.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="min-w-0">
                      <span className="block font-semibold">{d.label}</span>
                      <span className="block text-sm text-ink-soft">{d.here ? "This device" : `Last used ${when.format(new Date(d.seen))}`}</span>
                    </span>
                    {!d.here && (
                      <button type="button" onClick={() => void close({ id: d.id }, `${d.label} is signed out`)} className={small} aria-label={`Sign out ${d.label}`}>
                        Sign out
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {info.devices.length > 1 && (
                <HoldButton onHeld={() => void close({ others: true }, "Every other device is signed out")} label="Sign out every other device" className={`${small} mt-2 w-full`}>
                  Hold to sign out every other device
                </HoldButton>
              )}
            </section>
            <TwoStep info={info} reload={load} />
            <section>
              <h4 className="text-lg text-navy-900">Recent activity</h4>
              <ul className="mt-1 text-sm">
                {info.events.map((e) => (
                  <li key={e.at + e.kind} className="flex justify-between gap-3 py-1">
                    <span>{EVENT[e.kind] ?? e.kind}{e.label && <span className="text-ink-soft">, {e.label}</span>}</span>
                    <time dateTime={e.at} className="shrink-0 text-ink-soft">{when.format(new Date(e.at))}</time>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </details>
  );
}

function TwoStep({ info, reload }: { info: AccountInfo; reload: () => Promise<void> }) {
  const [secret, setSecret] = useState<string | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [turningOff, setTurningOff] = useState(false);

  async function start() {
    const result = await changeTwoStep("start");
    if (result.secret) setSecret(result.secret);
    else toast(result.error ?? "That didn't work. Try again.", { bad: true });
  }

  if (codes) {
    return (
      <section>
        <h4 className="text-lg text-navy-900">Save your backup codes</h4>
        <p className="mt-1 text-sm text-ink-soft">Each one works once, if you lose your phone. We can&rsquo;t show them again.</p>
        <ul className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-sandstone-100 p-3 font-mono">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
        <div className="mt-2 flex gap-2">
          <button type="button" className={small} onClick={() => navigator.clipboard.writeText(codes.join("\n")).then(() => toast("Codes copied"), () => toast("Couldn't copy. Write them down.", { bad: true }))}>Copy</button>
          <button type="button" className={small} onClick={() => { setCodes(null); void reload(); }}>I&rsquo;ve saved them</button>
        </div>
      </section>
    );
  }

  if (secret) {
    const uri = `otpauth://totp/${encodeURIComponent(`Yatra AI:${accountStore.get()?.username ?? "traveller"}`)}?secret=${secret}&issuer=Yatra%20AI`;
    const modules = qrModules(uri);
    const size = modules.length + 8;
    return (
      <section>
        <h4 className="text-lg text-navy-900">Add Yatra to your authenticator app</h4>
        <p className="mt-1 text-sm text-ink-soft">Scan this with Google Authenticator or a similar app. On this phone, <a href={uri} className="font-semibold text-saffron-600 underline">open the app</a> instead.</p>
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code for your authenticator app" className="mt-3 w-44 rounded-lg bg-[#fff]" shapeRendering="crispEdges">
          <path d={qrPath(modules)} fill="#0f1730" />
        </svg>
        <p className="mt-2 break-all text-sm">Or type this key: <span className="font-mono">{secret.match(/.{1,4}/g)?.join(" ")}</span></p>
        <CodeForm
          action="Turn on"
          onCode={async (code) => {
            const result = await changeTwoStep("on", code);
            if (!result.codes) return result.error ?? "That didn't work. Try again.";
            setSecret(null);
            setCodes(result.codes);
            return null;
          }}
        />
      </section>
    );
  }

  return (
    <section>
      <h4 className="text-lg text-navy-900">Two-step sign-in</h4>
      <p className="mt-1 text-sm text-ink-soft">
        {info.twoStep ? `On. ${info.backupCodes} backup codes left.` : "Asks for a code from your phone as well as your password."}
      </p>
      {!info.twoStep && <button type="button" onClick={() => void start()} className={`${small} mt-2`}>Turn on</button>}
      {info.twoStep && !turningOff && <button type="button" onClick={() => setTurningOff(true)} className={`${small} mt-2`}>Turn off</button>}
      {turningOff && (
        <CodeForm
          action="Turn off"
          onCode={async (code) => {
            const result = await changeTwoStep("off", code);
            if (result.error) return result.error;
            setTurningOff(false);
            toast("Two-step sign-in is off");
            await reload();
            return null;
          }}
        />
      )}
    </section>
  );
}
