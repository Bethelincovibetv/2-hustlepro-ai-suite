import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Save, Trash2, Zap, Receipt, Search } from "lucide-react";

interface ToolCost { id: string; tool_key: string; label: string; cost: number; }
interface AdPricing { id: string; label: string; duration_days: number; credit_cost: number; is_active: boolean; }
interface LogRow { id: string; user_id: string; tool_type: string; credits_used: number; created_at: string; }

export default function CreditManagement({ names }: { names: Record<string, string> }) {
  const [toolCosts, setToolCosts] = useState<ToolCost[]>([]);
  const [newTool, setNewTool] = useState({ tool_key: "", label: "", cost: "1" });
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [adPricing, setAdPricing] = useState<AdPricing[]>([]);
  const [newPricing, setNewPricing] = useState({ label: "", duration_days: "1", credit_cost: "5" });
  const [vendorCost, setVendorCost] = useState("50");
  const [log, setLog] = useState<LogRow[]>([]);
  const [logSearch, setLogSearch] = useState("");

  useEffect(() => {
    (async () => {
      const [tc, ps, ap, vs, gen] = await Promise.all([
        supabase.from("tool_credit_costs").select("*").order("label"),
        supabase.from("platform_settings").select("*"),
        supabase.from("ad_pricing").select("*").order("duration_days"),
        supabase.from("vendor_upgrade_settings").select("*").limit(1).maybeSingle(),
        supabase.from("generations").select("id, user_id, tool_type, credits_used, created_at")
          .order("created_at", { ascending: false }).limit(150),
      ]);
      if (tc.data) setToolCosts(tc.data as ToolCost[]);
      if (ps.data) {
        const map: Record<string, any> = {};
        (ps.data as any[]).forEach(s => { map[s.key] = s.value; });
        setSettings(map);
      }
      if (ap.data) setAdPricing(ap.data as AdPricing[]);
      if (vs.data) setVendorCost(String((vs.data as any).credit_cost));
      if (gen.data) setLog(gen.data as LogRow[]);
    })();
  }, []);

  const saveSetting = async (key: string, value: any) => {
    const { error } = await supabase.from("platform_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() } as any, { onConflict: "key" });
    if (error) return toast.error(error.message);
    setSettings(p => ({ ...p, [key]: value }));
    toast.success("Saved");
  };

  const updateToolCost = async (id: string, cost: number) => {
    if (isNaN(cost) || cost < 0) return toast.error("Cost must be zero or a positive number");
    const { error } = await supabase.from("tool_credit_costs").update({ cost } as any).eq("id", id);
    if (error) return toast.error(error.message);
    setToolCosts(prev => prev.map(t => t.id === id ? { ...t, cost } : t));
    toast.success("Cost updated — applies on the next run");
  };

  const addToolCost = async () => {
    const key = newTool.tool_key.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-");
    const cost = parseInt(newTool.cost);
    if (!key || !newTool.label.trim()) return toast.error("Tool key and label are required");
    if (isNaN(cost) || cost < 0) return toast.error("Cost must be zero or a positive number");
    if (toolCosts.some(t => t.tool_key === key)) return toast.error("A tool with that key already exists");
    const { data, error } = await supabase.from("tool_credit_costs")
      .insert({ tool_key: key, label: newTool.label.trim(), cost } as any).select().single();
    if (error) return toast.error(error.message);
    setToolCosts(prev => [...prev, data as ToolCost]);
    setNewTool({ tool_key: "", label: "", cost: "1" });
    toast.success("Tool added");
  };

  const deleteToolCost = async (id: string) => {
    const { error } = await supabase.from("tool_credit_costs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setToolCosts(prev => prev.filter(t => t.id !== id));
  };

  const addPricing = async () => {
    if (!newPricing.label.trim()) return toast.error("Label required");
    const { data, error } = await supabase.from("ad_pricing").insert({
      label: newPricing.label.trim(),
      duration_days: parseInt(newPricing.duration_days) || 1,
      credit_cost: parseInt(newPricing.credit_cost) || 0,
    } as any).select().single();
    if (error) return toast.error(error.message);
    setAdPricing(prev => [...prev, data as AdPricing].sort((a, b) => a.duration_days - b.duration_days));
    setNewPricing({ label: "", duration_days: "1", credit_cost: "5" });
    toast.success("Ad tier added");
  };

  const savePricingRow = async (row: AdPricing) => {
    const { error } = await supabase.from("ad_pricing")
      .update({ credit_cost: row.credit_cost, duration_days: row.duration_days } as any).eq("id", row.id);
    if (error) return toast.error(error.message);
    toast.success("Ad tier updated");
  };

  const deletePricing = async (id: string) => {
    await supabase.from("ad_pricing").delete().eq("id", id);
    setAdPricing(prev => prev.filter(p => p.id !== id));
  };

  const saveVendorCost = async () => {
    const { data: existing } = await supabase.from("vendor_upgrade_settings").select("id").limit(1).maybeSingle();
    if (!existing) return toast.error("Vendor settings row missing");
    const { error } = await supabase.from("vendor_upgrade_settings")
      .update({ credit_cost: parseInt(vendorCost) || 0 } as any).eq("id", (existing as any).id);
    if (error) return toast.error(error.message);
    toast.success("Vendor upgrade cost saved");
  };

  const filteredLog = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return log;
    return log.filter(r =>
      r.tool_type.toLowerCase().includes(q) ||
      (names[r.user_id] || "").toLowerCase().includes(q));
  }, [log, logSearch, names]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Zap className="h-4 w-4 text-primary" /> Daily free credits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">Credits every user starts each day with.</p>
          <div className="flex gap-2">
            <Input type="number" min="0" className="w-32" value={settings.daily_credit_amount?.credits ?? 5}
              onChange={e => setSettings(p => ({ ...p, daily_credit_amount: { credits: Math.max(0, parseInt(e.target.value) || 0) } }))} />
            <Button size="sm" onClick={() => saveSetting("daily_credit_amount", settings.daily_credit_amount || { credits: 5 })}>
              <Save className="h-3 w-3 mr-1" /> Save
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Per-tool credit cost</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">Every AI tool charges the amount set here. Set 0 to make a tool free.</p>
          {toolCosts.map(t => (
            <div key={t.id} className="flex items-center gap-2 rounded-xl border border-border p-2.5">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{t.label}</p>
                <p className="text-[10px] text-muted-foreground truncate">{t.tool_key}</p>
              </div>
              <Input type="number" min="0" className="w-20 h-9" value={t.cost}
                onChange={e => setToolCosts(prev => prev.map(x => x.id === t.id ? { ...x, cost: Math.max(0, parseInt(e.target.value) || 0) } : x))} />
              <Button size="sm" className="h-9" onClick={() => updateToolCost(t.id, t.cost)}>Save</Button>
              <Button size="sm" variant="ghost" className="h-9 text-destructive" onClick={() => deleteToolCost(t.id)}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
          {toolCosts.length === 0 && <p className="text-xs text-muted-foreground">No tools configured yet.</p>}
          <div className="rounded-xl border border-dashed border-border p-3 space-y-2">
            <p className="text-xs font-medium">Add a tool or feature</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input placeholder="Label (e.g. Ad Copy)" value={newTool.label} onChange={e => setNewTool(p => ({ ...p, label: e.target.value }))} />
              <Input placeholder="Key (e.g. ad-copy)" value={newTool.tool_key} onChange={e => setNewTool(p => ({ ...p, tool_key: e.target.value }))} />
            </div>
            <div className="flex gap-2">
              <Input type="number" min="0" placeholder="Cost" className="w-32" value={newTool.cost} onChange={e => setNewTool(p => ({ ...p, cost: e.target.value }))} />
              <Button size="sm" onClick={addToolCost}><Plus className="h-3 w-3 mr-1" /> Add</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Ad campaign pricing</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {adPricing.map(ap => (
            <div key={ap.id} className="flex items-center gap-2 rounded-xl border border-border p-2.5">
              <p className="flex-1 min-w-0 text-sm font-medium truncate">{ap.label}</p>
              <Input type="number" min="1" className="w-16 h-9" value={ap.duration_days}
                onChange={e => setAdPricing(prev => prev.map(x => x.id === ap.id ? { ...x, duration_days: Math.max(1, parseInt(e.target.value) || 1) } : x))} />
              <Input type="number" min="0" className="w-20 h-9" value={ap.credit_cost}
                onChange={e => setAdPricing(prev => prev.map(x => x.id === ap.id ? { ...x, credit_cost: Math.max(0, parseInt(e.target.value) || 0) } : x))} />
              <Button size="sm" className="h-9" onClick={() => savePricingRow(ap)}>Save</Button>
              <Button size="sm" variant="ghost" className="h-9 text-destructive" onClick={() => deletePricing(ap.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
            </div>
          ))}
          <div className="rounded-xl border border-dashed border-border p-3 space-y-2">
            <p className="text-xs font-medium">Add a tier <span className="text-muted-foreground">(label · days · credits)</span></p>
            <div className="flex gap-2 flex-wrap">
              <Input placeholder="7 Days" className="flex-1 min-w-[120px]" value={newPricing.label} onChange={e => setNewPricing(p => ({ ...p, label: e.target.value }))} />
              <Input type="number" min="1" className="w-20" value={newPricing.duration_days} onChange={e => setNewPricing(p => ({ ...p, duration_days: e.target.value }))} />
              <Input type="number" min="0" className="w-24" value={newPricing.credit_cost} onChange={e => setNewPricing(p => ({ ...p, credit_cost: e.target.value }))} />
              <Button size="sm" onClick={addPricing}><Plus className="h-3 w-3" /></Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Featured listing & vendor pricing</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <Label className="text-xs">Credits</Label>
              <Input type="number" min="0" value={settings.feature_listing?.credits ?? 20}
                onChange={e => setSettings(p => ({ ...p, feature_listing: { ...(p.feature_listing || {}), credits: parseInt(e.target.value) || 0 } }))} />
            </div>
            <div>
              <Label className="text-xs">Naira (₦)</Label>
              <Input type="number" min="0" value={settings.feature_listing?.naira ?? 2000}
                onChange={e => setSettings(p => ({ ...p, feature_listing: { ...(p.feature_listing || {}), naira: parseInt(e.target.value) || 0 } }))} />
            </div>
            <div>
              <Label className="text-xs">Days</Label>
              <Input type="number" min="1" value={settings.feature_listing?.days ?? 7}
                onChange={e => setSettings(p => ({ ...p, feature_listing: { ...(p.feature_listing || {}), days: parseInt(e.target.value) || 0 } }))} />
            </div>
          </div>
          <Button size="sm" onClick={() => saveSetting("feature_listing", settings.feature_listing || { credits: 20, naira: 2000, days: 7 })}>
            <Save className="h-3 w-3 mr-1" /> Save featured pricing
          </Button>
          <div className="pt-2 border-t border-border">
            <Label className="text-xs">Vendor upgrade cost (credits)</Label>
            <div className="flex gap-2 mt-1">
              <Input type="number" min="0" className="w-32" value={vendorCost} onChange={e => setVendorCost(e.target.value)} />
              <Button size="sm" onClick={saveVendorCost}><Save className="h-3 w-3 mr-1" /> Save</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2"><Receipt className="h-4 w-4 text-primary" /> Credit transaction log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Filter by user or tool…" value={logSearch} onChange={e => setLogSearch(e.target.value)} />
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-border rounded-xl border border-border">
            {filteredLog.map(r => (
              <div key={r.id} className="flex items-center gap-2 px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{names[r.user_id] || r.user_id.slice(0, 8)}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {r.tool_type} · {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
                <Badge variant={r.credits_used > 0 ? "default" : "secondary"} className="text-[10px] shrink-0">
                  −{r.credits_used}
                </Badge>
              </div>
            ))}
            {filteredLog.length === 0 && <p className="text-xs text-muted-foreground p-3">No credit activity yet.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}