"use client";

import * as React from "react";
import { Button, Card, CardBody, CardHeader, Checkbox, Field, Input, PageHeader, SimulatedNote, Table, Td, Th, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { notificationEvents, saveUserExtras, userExtras, type UserExtras } from "@/lib/services/settings";

const channels = [["email", "Email", "ईमेल"], ["sms", "SMS", "SMS"], ["push", "Studio push", "स्टूडियो पुश"]] as const;

export default function NotificationsPage() {
  const L = useL();
  const { db, user } = useCurrent();
  const [prefs, setPrefs] = React.useState<UserExtras["notifications"] | null>(null);
  const [quiet, setQuiet] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (user) { const x = userExtras(db, user.id); setPrefs(x.notifications); setQuiet(x.quietHours); } }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes
  if (!user || !prefs) return null;
  const quietOk = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/.test(quiet) || quiet === "";

  const save = async () => {
    if (!quietOk) return;
    setSaving(true);
    await saveUserExtras(user.id, { notifications: prefs, quietHours: quiet });
    setSaving(false);
    toast(L("Notification settings saved", "सूचना सेटिंग्स सेव हुईं"));
  };

  return (
    <>
      <PageHeader title={L("Notification settings", "सूचना सेटिंग्स")} description={L("Choose how you hear about newsroom events. SMS uses DLT-registered templates.", "न्यूज़रूम की घटनाओं की सूचना कैसे मिले। SMS में DLT टेम्पलेट इस्तेमाल होते हैं।")} />
      <Card>
        <CardHeader title={L("Alerts", "अलर्ट")} description={L("Security and billing alerts by email can’t be switched off.", "सुरक्षा व बिलिंग ईमेल अलर्ट बंद नहीं किए जा सकते।")} />
        <Table caption={L("Notification channels per event", "हर घटना के लिए सूचना माध्यम")}>
          <thead><tr><Th>{L("Event", "घटना")}</Th>{channels.map(([k, en, hi]) => <Th key={k} className="text-center">{L(en, hi)}</Th>)}</tr></thead>
          <tbody>
            {notificationEvents.map((ev) => (
              <tr key={ev.key}>
                <Td className="font-medium">{L(ev.en, ev.hi)}</Td>
                {channels.map(([ch, en, hi]) => {
                  const locked = ch === "email" && (ev.key === "security" || ev.key === "billing");
                  const v = locked || !!prefs[ev.key]?.[ch];
                  return (
                    <Td key={ch} className="text-center">
                      <label className="inline-flex size-11 cursor-pointer items-center justify-center">
                        <span className="sr-only">{L(`${ev.en} by ${en}`, `${ev.hi} — ${hi}`)}</span>
                        <input type="checkbox" checked={v} disabled={locked} className="size-4 accent-[var(--color-brand)]"
                          onChange={(e) => setPrefs({ ...prefs, [ev.key]: { ...{ email: false, sms: false, push: false }, ...prefs[ev.key], [ch]: e.target.checked } })} />
                      </label>
                    </Td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </Table>
        <CardBody className="flex flex-wrap items-end gap-4 border-t border-line">
          <Field label={L("Quiet hours (no SMS / push)", "शांत समय (SMS / पुश नहीं)")} htmlFor="quiet" error={quietOk ? undefined : L("Use HH:MM-HH:MM", "HH:MM-HH:MM लिखें")} hint={L("Breaking-news approvals still come through.", "ब्रेकिंग न्यूज़ अनुमोदन फिर भी आएँगे।")}>
            <Input id="quiet" value={quiet} onChange={(e) => setQuiet(e.target.value)} placeholder="23:00-06:00" aria-invalid={!quietOk} className="w-44 font-mono" />
          </Field>
          <Checkbox id="mute-all" checked={quiet === "00:00-23:59"} onChange={(v) => setQuiet(v ? "00:00-23:59" : "23:00-06:00")} label={L("Mute SMS/push all day (on leave)", "पूरे दिन SMS/पुश बंद (छुट्टी पर)")} />
          <div className="ml-auto flex flex-wrap items-center gap-3"><SimulatedNote /><Button onClick={save} loading={saving} disabled={!quietOk}>{L("Save", "सेव करें")}</Button></div>
        </CardBody>
      </Card>
    </>
  );
}
