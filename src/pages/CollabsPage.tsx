import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Navigate, Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Handshake, Plus, MapPin, MessageCircle, Sparkles, Trash2, Loader2 } from "lucide-react";
import { useFeatureToggles } from "@/hooks/useFeatureToggles";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AgreementDialog from "@/components/collabs/AgreementDialog";
import AgreementsPanel from "@/components/collabs/AgreementsPanel";

interface Collab {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  looking_for: string | null;
  category: string;
  budget: string | null;
  location: string | null;
  status: string;
  created_at: string;
}

const CATEGORIES = ["Technology", "Media", "Fashion", "Food & Beverage", "Health", "Education", "Finance", "Real Estate", "Services", "General"];

const COMPLEMENTARY: Record<string, string[]> = {
  "Technology": ["Media", "Services", "Finance", "Education"],
  "Food & Beverage": ["Media", "Services", "Real Estate"],
  "Fashion": ["Media", "Health", "Services"],
  "Health": ["Fashion", "Food & Beverage", "Education"],
  "Education": ["Technology", "Media", "Health"],
  "Finance": ["Real Estate", "Technology", "Services"],
  "Real Estate": ["Finance", "Services", "Media"],
  "Media": ["Technology", "Fashion", "Food & Beverage", "Real Estate"],
  "Services": ["Technology", "Finance", "Real Estate"],
  "General": ["Media", "Services", "Technology"],
};

export default function CollabsPage() {
  const { user } = useAuth();
  const { isEnabled, toggles } = useFeatureToggles();
  const [ready, setReady] = useState(false);
  const [collabs, setCollabs] = useState<Collab[]>([]);
  const [myListing, setMyListing] = useState<{ id: string; category: string; location: string | null } | null>(null);
  const [profiles, setProfiles] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", looking_for: "", category: "General", budget: "", location: "" });

  useEffect(() => {
    if (Object.keys(toggles).length > 0 || (toggles as any)) setReady(true);
  }, [toggles]);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("business_collaborations").select("*").order("created_at", { ascending: false }).limit(50);
      const rows = (data as Collab[]) || [];
      setCollabs(rows);
      const ids = Array.from(new Set(rows.map((r) => r.creator_id)));
      if (ids.length) {
        const { data: p } = await supabase.from("profiles").select("user_id, display_name").in("user_id", ids);
        const map: Record<string, string> = {};
        (p || []).forEach((x: any) => { map[x.user_id] = x.display_name || "User"; });
        setProfiles(map);
      }
    };
    load();

    if (user) {
      supabase.from("business_listings").select("id, category, location").eq("user_id", user.id).eq("is_approved", true).maybeSingle()
        .then(({ data }) => setMyListing(data as any));
    }

    const ch = supabase.channel("collabs-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "business_collaborations" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  if (ready && !isEnabled("business_collab")) return <Navigate to="/" replace />;

  const createCollab = async () => {
    if (!user) return toast.error("Please sign in");
    if (!form.title.trim() || !form.description.trim()) return toast.error("Title and description required");
    setCreating(true);
    const { error } = await supabase.from("business_collaborations").insert({
      creator_id: user.id,
      business_listing_id: myListing?.id || null,
      title: form.title.trim(),
      description: form.description.trim(),
      looking_for: form.looking_for.trim() || null,
      category: form.category,
      budget: form.budget.trim() || null,
      location: form.location.trim() || myListing?.location || null,
    } as any);
    setCreating(false);
    if (error) return toast.error("Could not post collab");
    toast.success("Collab posted");
    setForm({ title: "", description: "", looking_for: "", category: "General", budget: "", location: "" });
    setShowForm(false);
  };

  const removeCollab = async (id: string) => {
    await supabase.from("business_collaborations").delete().eq("id", id);
    setCollabs((prev) => prev.filter((c) => c.id !== id));
  };

  const matchCategories = myListing ? [myListing.category, ...(COMPLEMENTARY[myListing.category] || [])] : [];
  const matches = myListing ? collabs.filter((c) => matchCategories.includes(c.category) && c.creator_id !== user?.id) : [];
  const others = collabs.filter((c) => !matches.find((m) => m.id === c.id));

  return (
    <AppLayout>
      <div className="container py-6 max-w-3xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><Handshake className="h-5 w-5 text-primary" /></div>
            <div>
              <h1 className="text-2xl font-display font-bold">B2B Collaborations</h1>
              <p className="text-sm text-muted-foreground">Post partnerships. Discover matched businesses.</p>
            </div>
          </div>
          {user && <Button size="sm" onClick={() => setShowForm((v) => !v)}><Plus className="h-4 w-4 mr-1" /> {showForm ? "Close" : "New"}</Button>}
        </div>

        {showForm && user && (
          <Card>
            <CardHeader><CardTitle className="text-base">Post a collaboration</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div><Label className="text-xs">Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Fashion brand seeking food vendor for pop-up" /></div>
              <div><Label className="text-xs">Description</Label><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What is the collab about?" /></div>
              <div><Label className="text-xs">Who you're looking for</Label><Input value={form.looking_for} onChange={(e) => setForm({ ...form, looking_for: e.target.value })} placeholder="e.g. Media influencer with 10k+ followers" /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-xs">Category</Label>
                  <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div><Label className="text-xs">Budget (optional)</Label><Input value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="e.g. ₦50k" /></div>
              </div>
              <div><Label className="text-xs">Location (optional)</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Lagos" /></div>
              <Button onClick={createCollab} disabled={creating}>{creating ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <Plus className="h-4 w-4 mr-1" />} Post collab</Button>
            </CardContent>
          </Card>
        )}

        {!user && (
          <Card><CardContent className="py-6 text-center"><p className="text-sm text-muted-foreground">Sign in to post a collab.</p><Link to="/auth"><Button size="sm" variant="hero" className="mt-3">Sign in</Button></Link></CardContent></Card>
        )}

        <Tabs defaultValue="discover">
          <TabsList className="w-full">
            <TabsTrigger value="discover" className="flex-1">Discover</TabsTrigger>
            <TabsTrigger value="agreements" className="flex-1">Agreements</TabsTrigger>
          </TabsList>

          <TabsContent value="discover" className="space-y-5 mt-4">
            {matches.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-2"><Sparkles className="h-4 w-4 text-accent" /><h2 className="font-display font-semibold text-sm">Matched for your business</h2></div>
                <div className="space-y-2">{matches.map((c) => <CollabCard key={c.id} c={c} name={profiles[c.creator_id]} isMine={c.creator_id === user?.id} onDelete={removeCollab} userId={user?.id} />)}</div>
              </section>
            )}

            <section>
              <h2 className="font-display font-semibold text-sm mb-2">All collaborations</h2>
              <div className="space-y-2">
                {others.length === 0 && matches.length === 0 ? (
                  <Card><CardContent className="py-10 text-center text-muted-foreground"><Handshake className="h-10 w-10 mx-auto mb-3 opacity-30" /><p className="text-sm">No collab posts yet. Be the first!</p></CardContent></Card>
                ) : (
                  others.map((c) => <CollabCard key={c.id} c={c} name={profiles[c.creator_id]} isMine={c.creator_id === user?.id} onDelete={removeCollab} userId={user?.id} />)
                )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="agreements" className="mt-4">
            {user ? <AgreementsPanel userId={user.id} /> : (
              <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">Sign in to see your agreements.</CardContent></Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

function CollabCard({ c, name, isMine, onDelete, userId }: { c: Collab; name?: string; isMine: boolean; onDelete: (id: string) => void; userId?: string }) {
  return (
    <Card className="card-hover">
      <CardContent className="py-4">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="secondary" className="text-[10px]">{c.category}</Badge>
              {c.budget && <Badge variant="outline" className="text-[10px]">{c.budget}</Badge>}
              {c.status !== "open" && <Badge className="text-[10px]">{c.status}</Badge>}
            </div>
            <h3 className="font-semibold text-sm mt-1">{c.title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">by {name || "User"}{c.location ? <> · <MapPin className="h-3 w-3 inline" /> {c.location}</> : null}</p>
          </div>
          {isMine && <Button size="sm" variant="ghost" onClick={() => onDelete(c.id)} className="h-7 w-7 p-0 text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>}
        </div>
        <p className="text-sm mt-2 whitespace-pre-wrap">{c.description}</p>
        {c.looking_for && <p className="text-xs mt-2"><span className="text-muted-foreground">Looking for:</span> {c.looking_for}</p>}
        {!isMine && (
          <div className="mt-3 pt-3 border-t border-border flex flex-wrap gap-2">
            <Link to={`/chat?to=${c.creator_id}`}>
              <Button size="sm" variant="hero" className="h-8 text-xs"><MessageCircle className="h-4 w-4 mr-1" /> Start B2B chat</Button>
            </Link>
            {userId && (
              <AgreementDialog
                collabId={c.id}
                proposerId={userId}
                partnerId={c.creator_id}
                defaultTitle={c.title}
                defaultBudget={c.budget}
              />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}