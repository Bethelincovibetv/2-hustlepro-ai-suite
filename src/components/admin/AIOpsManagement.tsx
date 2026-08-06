import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Save, Bot, Plug } from "lucide-react";

type Tool = {
  id: string; tool_key: string; name: string; purpose: string;
  credit_cost: number; route: string | null; is_active: boolean; sort_order: number;
};
type Provider = {
  id: string; provider_key: string; name: string; kind: string;
  base_url: string | null; secret_name: string | null; is_active: boolean; notes: string | null;
};

export default function AIOpsManagement() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [costs, setCosts] = useState<Record<string, string>>({});

  const load = async () => {
    const [t, p] = await Promise.all([
      supabase.from("tool_registry").select("*").order("sort_order"),
      supabase.from("ai_providers").select("*").order("name"),
    ]);
    setTools((t.data || []) as Tool[]);
    setProviders((p.data || []) as Provider[]);
  };
  useEffect(() => { load(); }, []);

  const saveTool = async (tool: Tool) => {
    const raw = costs[tool.id];
    const cost = raw === undefined ? tool.credit_cost : Math.max(0, parseInt(raw, 10) || 0);
    const { error } = await supabase.from("tool_registry").update({ credit_cost: cost }).eq("id", tool.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`${tool.name} updated`);
    load();
  };

  const toggleTool = async (tool: Tool, value: boolean) => {
    const { error } = await supabase.from("tool_registry").update({ is_active: value }).eq("id", tool.id);
    if (error) { toast.error(error.message); return; }
    setTools((prev) => prev.map((t) => (t.id === tool.id ? { ...t, is_active: value } : t)));
  };

  const saveProvider = async (p: Provider, patch: Partial<Provider>) => {
    const { error } = await supabase.from("ai_providers").update(patch).eq("id", p.id);
    if (error) { toast.error(error.message); return; }
    setProviders((prev) => prev.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
    toast.success(`${p.name} saved`);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4 text-primary" /> Tool Registry
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Every tool the Executive AI can see and use. Costs here drive what the AI tells users.
          </p>
        </CardHeader>
        <CardContent className="space-y-2">
          {tools.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{t.name}</p>
                  <Badge variant="outline" className="text-[10px]">{t.tool_key}</Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">{t.purpose}</p>
                {t.route && <p className="text-[11px] text-muted-foreground">{t.route}</p>}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  className="w-20"
                  type="number"
                  value={costs[t.id] ?? String(t.credit_cost)}
                  onChange={(e) => setCosts((c) => ({ ...c, [t.id]: e.target.value }))}
                />
                <Button size="sm" variant="outline" onClick={() => saveTool(t)}>
                  <Save className="h-3.5 w-3.5" />
                </Button>
                <Switch checked={t.is_active} onCheckedChange={(v) => toggleTool(t, v)} />
              </div>
            </div>
          ))}
          {!tools.length && <p className="text-sm text-muted-foreground">No tools registered yet.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Plug className="h-4 w-4 text-accent" /> External AI Providers
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Connect video, voice or image APIs. Store the API key as a backend secret and put its name below.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {providers.map((p) => (
            <div key={p.id} className="space-y-3 rounded-xl border p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{p.kind} · {p.provider_key}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={p.is_active ? "default" : "secondary"}>{p.is_active ? "Connected" : "Off"}</Badge>
                  <Switch checked={p.is_active} onCheckedChange={(v) => saveProvider(p, { is_active: v })} />
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <Label className="text-xs">Base URL</Label>
                  <Input
                    defaultValue={p.base_url ?? ""}
                    onBlur={(e) => e.target.value !== (p.base_url ?? "") && saveProvider(p, { base_url: e.target.value })}
                    placeholder="https://api.provider.com"
                  />
                </div>
                <div>
                  <Label className="text-xs">Secret name</Label>
                  <Input
                    defaultValue={p.secret_name ?? ""}
                    onBlur={(e) => e.target.value !== (p.secret_name ?? "") && saveProvider(p, { secret_name: e.target.value })}
                    placeholder="MY_PROVIDER_API_KEY"
                  />
                </div>
              </div>
            </div>
          ))}
          {!providers.length && <p className="text-sm text-muted-foreground">No external providers registered yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
