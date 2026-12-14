"use client";

import { useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@/components/ui";
import { saveMatchingPreferences, saveMatchingInterests, requestAutomaticMatch } from "@/lib/actions/matching";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";

export default function MatchingPreferencesPage() {
  const { toast } = useToast();
  const [age, setAge] = useState("21");
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [preferredGender, setPreferredGender] = useState<"MEN" | "WOMEN" | "EVERYONE">("EVERYONE");
  const [minAge, setMinAge] = useState("18");
  const [maxAge, setMaxAge] = useState("30");
  const [interestsText, setInterestsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [queueMessage, setQueueMessage] = useState("");

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setQueueMessage("");

    const result = await saveMatchingPreferences({
      age: Number(age),
      gender,
      preferred_gender: preferredGender,
      min_age: Number(minAge),
      max_age: Number(maxAge),
    });

    if (result.error) {
      setSaving(false);
      toast({ variant: "destructive", title: "Could not save preferences", description: typeof result.error === "string" ? result.error : "Check the values and try again." });
      return;
    }

    const interestsResult = await saveMatchingInterests(interestsText.split(","));
    if (interestsResult.error) {
      setSaving(false);
      toast({ variant: "destructive", title: "Preferences saved, interests not saved", description: typeof interestsResult.error === "string" ? interestsResult.error : "Please review your interests." });
      return;
    }

    setSaving(false);
    setSaved(true);
    toast({ title: "Preferences saved", description: "Your private preferences and interests have been updated." });
  }

  async function handleRequestMatch() {
    setRequesting(true);
    const result = await requestAutomaticMatch();
    setRequesting(false);

    if (result.error) {
      toast({ variant: "destructive", title: "Match request failed", description: result.error });
      return;
    }

    const data = result.data as { match_id?: string | null; match_status?: string; matched_participant_id?: string | null } | null;
    setQueueMessage(data?.match_id
      ? "A compatible participant has been found. Your match is pending both participants' acceptance."
      : "Your request is in the queue. We'll look for a compatible participant when someone else requests a match.");
    toast({ title: data?.match_id ? "A match is waiting" : "You're in the matching queue", description: "You can return to your matching page to check for updates." });
  }

  return (
    <MainLayout>
      <main className="container mx-auto max-w-2xl px-4 py-10">
        <div className="mb-8">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-burgundy-600">Your preferences</p>
          <h1 className="font-display text-3xl font-semibold text-fg-primary">Find a compatible match</h1>
          <p className="mt-2 text-fg-secondary">These details are private and are used only to find reciprocal matches. Other participants see your anonymous profile, not these preferences.</p>
        </div>

        <Card>
          <CardHeader><CardTitle>Matching preferences</CardTitle></CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSave}>
              <div>
                <Label htmlFor="age">Your age</Label>
                <Input id="age" type="number" min="18" max="100" value={age} onChange={(event) => { setAge(event.target.value); setSaved(false); }} required />
              </div>
              <div>
                <Label htmlFor="gender">Your gender</Label>
                <select id="gender" className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-fg-primary" value={gender} onChange={(event) => { setGender(event.target.value as typeof gender); setSaved(false); }}>
                  <option value="MALE">Man</option>
                  <option value="FEMALE">Woman</option>
                </select>
              </div>
              <div>
                <Label htmlFor="preferredGender">Who would you like to meet?</Label>
                <select id="preferredGender" className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-fg-primary" value={preferredGender} onChange={(event) => { setPreferredGender(event.target.value as typeof preferredGender); setSaved(false); }}>
                  <option value="EVERYONE">Everyone</option>
                  <option value="MEN">Men</option>
                  <option value="WOMEN">Women</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="minAge">Minimum age</Label>
                  <Input id="minAge" type="number" min="18" max="100" value={minAge} onChange={(event) => { setMinAge(event.target.value); setSaved(false); }} required />
                </div>
                <div>
                  <Label htmlFor="maxAge">Maximum age</Label>
                  <Input id="maxAge" type="number" min="18" max="100" value={maxAge} onChange={(event) => { setMaxAge(event.target.value); setSaved(false); }} required />
                </div>
              </div>
              <div>
                <Label htmlFor="interests">Your interests (comma separated)</Label>
                <Textarea id="interests" value={interestsText} onChange={(event) => { setInterestsText(event.target.value); setSaved(false); }} placeholder="Music, books, hiking, films" rows={3} />
                <p className="mt-1 text-xs text-fg-muted">Optional. Shared interests can improve your compatibility score. Use up to 20 interests.</p>
              </div>
              <Button type="submit" disabled={saving} className="w-full">{saving ? "Saving..." : "Save preferences"}</Button>
            </form>

            <div className="mt-6 border-t border-border pt-6">
              <Button type="button" onClick={handleRequestMatch} disabled={!saved || requesting} className="w-full">
                {requesting ? "Finding a match..." : "Request a match"}
              </Button>
              <p className="mt-2 text-xs text-fg-muted">Save your preferences first. Matching must also be enabled by the event administrators.</p>
              {queueMessage && <p role="status" className="mt-4 rounded-lg bg-bg-secondary p-3 text-sm text-fg-primary">{queueMessage}</p>}
            </div>
          </CardContent>
        </Card>
      </main>
    </MainLayout>
  );
}
