"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loader2, Users2, Share2, PlusCircle, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { CommunityStatusBadge } from "@/components/services/status-badge";

type CommunityRequest = {
  id: string; code: string; title: string; description: string;
  status: string; targetParticipants: number; currentParticipants: number;
  deadline: string; category?: { name: string }; locality?: { name: string }; city?: { name: string };
  joined?: boolean; bookingId?: string | null;
};
type MineRow = { id: string; isCreator: boolean; shareApproved: boolean | null; shareAmount: number | null; request: CommunityRequest };
type Category = { id: string; name: string; slug: string };
type City = { id: string; name: string; localities: { id: string; name: string }[] };

function pct(r: CommunityRequest) {
  return Math.min(100, Math.round((r.currentParticipants / Math.max(1, r.targetParticipants)) * 100));
}

function CommunityPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const joinCode = params.get("join");

  const [open, setOpen] = useState<CommunityRequest[]>([]);
  const [mine, setMine] = useState<MineRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // create form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [cityId, setCityId] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [target, setTarget] = useState(4);

  const load = useCallback(async () => {
    const res = await fetch("/api/community");
    if (!res.ok) return;
    const data = await res.json();
    setOpen(data.open ?? []);
    setMine(data.mine ?? []);
  }, []);

  useEffect(() => {
    // Catalog-driven form defaults + list refresh — standard fetch-into-state
    // on mount. The react-hooks rule cannot see the await inside load().
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories ?? []);
        setCities(d.cities ?? []);
        setCityId(d.cities?.[0]?.id ?? "");
        setCategoryId(d.categories?.[0]?.id ?? "");
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load, joinCode]);

  const joinNotice = joinCode
    ? `Joining group ${joinCode} — find it under “Open groups” below.`
    : null;

  const city = cities.find((c) => c.id === cityId);

  async function join(r: CommunityRequest) {
    setBusy(r.id);
    setError(null);
    const res = await fetch(`/api/community/${r.id}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addressText: "" }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Could not join.");
      return;
    }
    setNotice(`You joined “${r.title}”.`);
    load();
    router.refresh();
  }

  async function decideShare(r: CommunityRequest, decision: "APPROVE_SHARE" | "REJECT_SHARE") {
    setBusy(`${r.id}-${decision}`);
    const res = await fetch(`/api/community/${r.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: decision }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Action failed.");
      return;
    }
    load();
  }

  async function cancelGroup(r: CommunityRequest) {
    setBusy(r.id);
    const res = await fetch(`/api/community/${r.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CANCEL" }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) setError(data.error ?? "Could not cancel.");
    else load();
  }

  async function createGroup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("create");
    const res = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categoryId, cityId, localityId, title, description, targetParticipants: target }),
    });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) {
      setError(data.error ?? "Could not create the group.");
      return;
    }
    setCreateOpen(false);
    setTitle("");
    setDescription("");
    setNotice(`Group created. Share this link with neighbours: ${window.location.origin}/customer/community?join=${data.request.code}`);
    load();
    router.refresh();
  }

  function shareGroup(r: CommunityRequest) {
    const url = `${window.location.origin}/customer/community?join=${r.code}`;
    navigator.clipboard?.writeText(url).then(
      () => setNotice(`Invite link copied: ${url}`),
      () => setNotice(`Invite link: ${url}`)
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Users2 className="h-5 w-5 text-olive-forest" /> Community Fix
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Group similar needs with neighbours — one professional visit, one group quotation, and each
            household approves its own share. Savings appear only when the professional actually quotes.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}><PlusCircle className="mr-2 h-4 w-4" /> Create a group</Button>
      </div>

      {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      {(notice || joinNotice) && <Alert><AlertDescription className="break-all">{notice ?? joinNotice}</AlertDescription></Alert>}

      {/* My groups */}
      <section aria-labelledby="my-groups">
        <h3 id="my-groups" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Your groups</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {mine.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{r.request.title}</p>
                  <CommunityStatusBadge status={r.request.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {r.request.category?.name} · {r.request.locality?.name} · {r.request.currentParticipants}/{r.request.targetParticipants} households
                </p>
                {r.shareAmount != null && r.shareApproved == null && (
                  <div className="mt-3 rounded-lg bg-lime-tint p-3 text-sm">
                    <p className="font-semibold">Your share: ₹{r.shareAmount}</p>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={() => decideShare(r.request as CommunityRequest, "APPROVE_SHARE")} disabled={busy !== null}>
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Approve share
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => decideShare(r.request as CommunityRequest, "REJECT_SHARE")} disabled={busy !== null}>
                        <XCircle className="mr-1.5 h-3.5 w-3.5" /> Reject
                      </Button>
                    </div>
                  </div>
                )}
                {r.shareApproved && (
                  <p className="mt-3 rounded-lg bg-lime-tint p-3 text-sm font-semibold text-olive-forest">
                    Share approved (₹{r.shareAmount}) — waiting for the remaining households.
                  </p>
                )}
                {r.request.status === "COMPLETED" && (
                  <p className="mt-3 rounded-lg border p-3 text-sm text-muted-foreground">
                    Group job completed. {r.request.bookingId ? "Payment and review are handled on the group booking page." : ""}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Deadline: {new Date(r.request.deadline).toLocaleDateString("en-IN")}</span>
                  {r.isCreator && r.request.status === "OPEN" && (
                    <button onClick={() => cancelGroup(r.request as CommunityRequest)} className="font-semibold text-destructive hover:underline">
                      Cancel group
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
          {mine.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
              You are not in any group yet — create one or join a neighbour&apos;s below.
            </p>
          )}
        </div>
      </section>

      {/* Open groups */}
      <section aria-labelledby="open-groups">
        <h3 id="open-groups" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Open groups near you</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {open.map((r) => (
            <Card key={r.id} className="flex flex-col">
              <CardContent className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <CommunityStatusBadge status={r.status} />
                  <span className="text-[11px] font-medium text-muted-foreground">{r.code}</span>
                </div>
                <p className="mt-2.5 font-semibold leading-snug">{r.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {r.category?.name} · {r.locality?.name}, {r.city?.name}
                </p>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span>{r.currentParticipants}/{r.targetParticipants} households</span>
                    <span>by {new Date(r.deadline).toLocaleDateString("en-IN")}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-lime-brand transition-all" style={{ width: `${pct(r)}%` }} />
                  </div>
                </div>
                <div className="mt-auto flex items-center gap-2 pt-4">
                  {r.joined ? (
                    <Button size="sm" variant="outline" disabled className="flex-1">Joined</Button>
                  ) : (
                    <Button size="sm" className="flex-1" onClick={() => join(r)} disabled={busy !== null}>
                      {busy === r.id && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />} Join Group
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" aria-label="Copy invite link" onClick={() => shareGroup(r)}>
                    <Share2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {open.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2 xl:col-span-3">
              No open groups right now — be the neighbour who starts one.
            </p>
          )}
        </div>
      </section>

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create a community request</DialogTitle>
            <DialogDescription>Neighbours in the same locality can join before the deadline.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createGroup} className="space-y-3" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="ct">Title</Label>
              <Input id="ct" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Overhead tank cleaning — Tarajan" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cd">What needs doing</Label>
              <Textarea id="cd" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Service</Label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} aria-label="Service" className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Target households</Label>
                <Input type="number" min={2} max={50} value={target} onChange={(e) => setTarget(Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>City</Label>
                <select value={cityId} onChange={(e) => { setCityId(e.target.value); setLocalityId(""); }} aria-label="City" className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
                  {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Locality</Label>
                <select value={localityId} onChange={(e) => setLocalityId(e.target.value)} aria-label="Locality" className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
                  <option value="">Choose…</option>
                  {city?.localities.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
            </div>
            <Button type="submit" disabled={busy !== null} className="w-full">
              {busy === "create" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create group
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function CustomerCommunityPage() {
  return (
    <Suspense>
      <CommunityPageInner />
    </Suspense>
  );
}
