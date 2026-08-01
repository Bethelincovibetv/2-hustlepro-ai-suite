import { useEffect, useMemo, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Receipt, Plus, Trash2, Copy, BellRing, CheckCircle2, Printer, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { notifyOutOfCredits } from "@/lib/credits";

type Client = { id: string; name: string; email: string | null; phone: string | null };
type Item = { description: string; qty: string; rate: string };
type Invoice = {
  id: string; invoice_number: string; client_name: string; client_email: string | null; client_phone: string | null;
  business_name: string | null; business_logo_url: string | null; bank_details: string | null; payment_link: string | null;
  items: any; currency: string; total: number; deposit_percent: number; notes: string | null;
  due_date: string | null; status: string; created_at: string; last_reminder_at: string | null;
};

const CURRENCIES = [
  { code: "NGN", symbol: "₦" }, { code: "USD", symbol: "$" }, { code: "GBP", symbol: "£" },
  { code: "EUR", symbol: "€" }, { code: "GHS", symbol: "₵" }, { code: "KES", symbol: "KSh" }, { code: "ZAR", symbol: "R" },
];
const symbolFor = (c: string) => CURRENCIES.find(x => x.code === c)?.symbol || "";
const money = (n: number, c: string) => `${symbolFor(c)}${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const isOverdue = (inv: Invoice) =>
  inv.status === "sent" && !!inv.due_date && new Date(inv.due_date) < new Date(new Date().toDateString());

const effectiveStatus = (inv: Invoice) => (inv.status === "paid" ? "paid" : isOverdue(inv) ? "overdue" : inv.status);

export default function InvoicePage() {
  const { user, deductCredit } = useAuth();
  const [tab, setTab] = useState("invoices");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // form
  const [clientId, setClientId] = useState<string>("new");
  const [newClient, setNewClient] = useState({ name: "", email: "", phone: "" });
  const [items, setItems] = useState<Item[]>([{ description: "", qty: "1", rate: "" }]);
  const [currency, setCurrency] = useState("NGN");
  const [dueDate, setDueDate] = useState("");
  const [depositPercent, setDepositPercent] = useState("50");
  const [notes, setNotes] = useState("");
  const [biz, setBiz] = useState({ business_name: "", business_logo_url: "", bank_details: "", payment_link: "" });

  const [preview, setPreview] = useState<Invoice | null>(null);
  const [reminderFor, setReminderFor] = useState<Invoice | null>(null);
  const [reminderText, setReminderText] = useState("");

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const [{ data: inv }, { data: cl }] = await Promise.all([
      supabase.from("invoices").select("*").order("created_at", { ascending: false }),
      supabase.from("clients").select("id, name, email, phone").order("name"),
    ]);
    setInvoices((inv || []) as Invoice[]);
    setClients((cl || []) as Client[]);
    // prefill business details from the last invoice, else from the user's listing/profile
    const last = (inv || [])[0] as Invoice | undefined;
    if (last?.business_name) {
      setBiz({
        business_name: last.business_name || "",
        business_logo_url: last.business_logo_url || "",
        bank_details: last.bank_details || "",
        payment_link: last.payment_link || "",
      });
    } else {
      const [{ data: listing }, { data: profile }] = await Promise.all([
        supabase.from("business_listings").select("business_name, image_url").eq("user_id", user.id).maybeSingle(),
        supabase.from("profiles").select("display_name, avatar_url").eq("user_id", user.id).maybeSingle(),
      ]);
      setBiz(b => ({
        ...b,
        business_name: listing?.business_name || profile?.display_name || "",
        business_logo_url: listing?.image_url || profile?.avatar_url || "",
      }));
    }
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user]);

  const total = useMemo(
    () => items.reduce((s, it) => s + (parseFloat(it.qty || "0") || 0) * (parseFloat(it.rate || "0") || 0), 0),
    [items]
  );

  const outstanding = useMemo(
    () => invoices.filter(i => i.status !== "paid").reduce((s, i) => s + Number(i.total || 0), 0),
    [invoices]
  );

  const resetForm = () => {
    setClientId("new");
    setNewClient({ name: "", email: "", phone: "" });
    setItems([{ description: "", qty: "1", rate: "" }]);
    setDueDate("");
    setNotes("");
  };

  const createInvoice = async () => {
    if (!user) { toast.error("Sign in first"); return; }
    const selected = clients.find(c => c.id === clientId);
    const name = selected ? selected.name : newClient.name.trim();
    if (!name) { toast.error("Add a client name"); return; }
    if (!items.some(i => i.description.trim())) { toast.error("Describe the work done"); return; }
    if (total <= 0) { toast.error("Enter an amount"); return; }

    setSaving(true);
    try {
      const ok = await deductCredit("invoice");
      if (!ok) { notifyOutOfCredits(); return; }

      let client_id = selected?.id || null;
      let email = selected?.email || newClient.email.trim() || null;
      let phone = selected?.phone || newClient.phone.trim() || null;

      if (!selected) {
        const { data: created, error: cErr } = await supabase
          .from("clients")
          .insert({ user_id: user.id, name, email, phone })
          .select("id, name, email, phone")
          .single();
        if (cErr) throw cErr;
        client_id = created.id;
        setClients(prev => [...prev, created as Client]);
      }

      const invoice_number = `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      const cleanItems = items
        .filter(i => i.description.trim())
        .map(i => ({
          description: i.description.trim(),
          qty: parseFloat(i.qty || "1") || 1,
          rate: parseFloat(i.rate || "0") || 0,
          amount: (parseFloat(i.qty || "1") || 1) * (parseFloat(i.rate || "0") || 0),
        }));

      const { data, error } = await supabase.from("invoices").insert({
        user_id: user.id,
        client_id,
        client_name: name,
        client_email: email,
        client_phone: phone,
        invoice_number,
        business_name: biz.business_name || null,
        business_logo_url: biz.business_logo_url || null,
        bank_details: biz.bank_details || null,
        payment_link: biz.payment_link || null,
        items: cleanItems,
        currency,
        subtotal: total,
        total,
        deposit_percent: parseInt(depositPercent || "0") || 0,
        notes: notes || null,
        due_date: dueDate || null,
        status: "sent",
      }).select("*").single();
      if (error) throw error;

      setInvoices(prev => [data as Invoice, ...prev]);
      setPreview(data as Invoice);
      resetForm();
      setTab("invoices");
      toast.success("Invoice created");
    } catch (e: any) {
      toast.error(e.message || "Could not create invoice");
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (inv: Invoice, status: string) => {
    const patch: any = { status, paid_at: status === "paid" ? new Date().toISOString() : null };
    const { error } = await supabase.from("invoices").update(patch).eq("id", inv.id);
    if (error) return toast.error(error.message);
    setInvoices(prev => prev.map(i => (i.id === inv.id ? { ...i, ...patch } : i)));
    toast.success(status === "paid" ? "Marked as paid" : "Status updated");
  };

  const deleteInvoice = async (inv: Invoice) => {
    const { error } = await supabase.from("invoices").delete().eq("id", inv.id);
    if (error) return toast.error(error.message);
    setInvoices(prev => prev.filter(i => i.id !== inv.id));
  };

  const invoiceText = (inv: Invoice) => {
    const lines: string[] = [];
    if (inv.business_name) lines.push(inv.business_name);
    lines.push(`Invoice ${inv.invoice_number}`);
    lines.push(`Billed to: ${inv.client_name}`);
    if (inv.due_date) lines.push(`Due: ${new Date(inv.due_date).toDateString()}`);
    lines.push("");
    (inv.items || []).forEach((it: any) => lines.push(`${it.description} - ${it.qty} x ${money(it.rate, inv.currency)} = ${money(it.amount, inv.currency)}`));
    lines.push("");
    lines.push(`Total: ${money(inv.total, inv.currency)}`);
    if (inv.deposit_percent > 0)
      lines.push(`${inv.deposit_percent}% deposit (${money((Number(inv.total) * inv.deposit_percent) / 100, inv.currency)}) before work begins, balance on delivery.`);
    if (inv.bank_details) { lines.push(""); lines.push(`Payment details: ${inv.bank_details}`); }
    if (inv.payment_link) lines.push(`Pay online: ${inv.payment_link}`);
    if (inv.notes) { lines.push(""); lines.push(inv.notes); }
    return lines.join("\n");
  };

  const openReminder = (inv: Invoice) => {
    setReminderFor(inv);
    setReminderText(
      `Hello ${inv.client_name}, hope you are doing well. This is a gentle reminder about invoice ${inv.invoice_number} for ${money(inv.total, inv.currency)}` +
      (inv.due_date ? `, which was due on ${new Date(inv.due_date).toDateString()}` : "") +
      `. Kindly settle it when you can` +
      (inv.bank_details ? ` using these details: ${inv.bank_details}` : "") +
      (inv.payment_link ? ` or pay online here: ${inv.payment_link}` : "") +
      `. Thank you for your business.`
    );
  };

  const sendReminder = async (via: "whatsapp" | "email" | "copy") => {
    if (!reminderFor) return;
    const inv = reminderFor;
    if (via === "whatsapp") {
      const phone = (inv.client_phone || "").replace(/[^\d]/g, "");
      if (!phone) return toast.error("No phone number saved for this client");
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(reminderText)}`, "_blank");
    } else if (via === "email") {
      if (!inv.client_email) return toast.error("No email saved for this client");
      window.location.href = `mailto:${inv.client_email}?subject=${encodeURIComponent(`Payment reminder - ${inv.invoice_number}`)}&body=${encodeURIComponent(reminderText)}`;
    } else {
      await navigator.clipboard.writeText(reminderText);
      toast.success("Reminder copied");
    }
    const stamp = new Date().toISOString();
    await supabase.from("invoices").update({ last_reminder_at: stamp }).eq("id", inv.id);
    setInvoices(prev => prev.map(i => (i.id === inv.id ? { ...i, last_reminder_at: stamp } : i)));
    setReminderFor(null);
  };

  const overdueList = invoices.filter(isOverdue);

  return (
    <AppLayout>
      <div className="container py-8 max-w-4xl">
        <div className="flex items-center gap-3 mb-6">
          <Receipt className="h-8 w-8 text-emerald-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Invoice Generator</h1>
            <p className="text-sm text-muted-foreground">Bill clients, track who owes you, chase payments</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Outstanding</p>
            <p className="text-lg font-bold">{money(outstanding, invoices[0]?.currency || "NGN")}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Invoices</p>
            <p className="text-lg font-bold">{invoices.length}</p>
          </CardContent></Card>
          <Card className={overdueList.length ? "border-destructive/50" : ""}><CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Overdue</p>
            <p className="text-lg font-bold">{overdueList.length}</p>
          </CardContent></Card>
        </div>

        {overdueList.length > 0 && (
          <Card className="mb-6 border-destructive/40 bg-destructive/5">
            <CardContent className="p-4 flex items-center justify-between gap-3">
              <p className="text-sm">
                {overdueList.length} invoice{overdueList.length > 1 ? "s are" : " is"} past due. Send a polite reminder.
              </p>
              <Button size="sm" variant="secondary" onClick={() => openReminder(overdueList[0])}>
                <BellRing className="h-4 w-4 mr-1" /> Remind
              </Button>
            </CardContent>
          </Card>
        )}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="invoices">My Invoices</TabsTrigger>
            <TabsTrigger value="create">Create Invoice</TabsTrigger>
          </TabsList>

          <TabsContent value="invoices" className="space-y-3">
            {loading && <p className="text-sm text-muted-foreground">Loading...</p>}
            {!loading && invoices.length === 0 && (
              <Card><CardContent className="p-8 text-center space-y-3">
                <p className="text-sm text-muted-foreground">No invoices yet.</p>
                <Button variant="hero" onClick={() => setTab("create")}><Plus className="h-4 w-4 mr-1" /> Create your first invoice</Button>
              </CardContent></Card>
            )}
            {invoices.map(inv => {
              const st = effectiveStatus(inv);
              return (
                <Card key={inv.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{inv.client_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {inv.invoice_number}{inv.due_date ? ` · due ${new Date(inv.due_date).toLocaleDateString()}` : ""}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold">{money(inv.total, inv.currency)}</p>
                        <Badge variant={st === "paid" ? "default" : st === "overdue" ? "destructive" : "secondary"} className="mt-1 capitalize">
                          {st}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <Button size="sm" variant="outline" onClick={() => setPreview(inv)}>View</Button>
                      {inv.status !== "paid" && (
                        <Button size="sm" variant="secondary" onClick={() => setStatus(inv, "paid")}>
                          <CheckCircle2 className="h-4 w-4 mr-1" /> Mark paid
                        </Button>
                      )}
                      {st === "overdue" && (
                        <Button size="sm" onClick={() => openReminder(inv)}>
                          <BellRing className="h-4 w-4 mr-1" /> Send reminder
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => deleteInvoice(inv)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="create" className="space-y-4">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">Client</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Select value={clientId} onValueChange={setClientId}>
                  <SelectTrigger><SelectValue placeholder="Select a client" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">+ New client</SelectItem>
                    {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                {clientId === "new" && (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><Label>Name *</Label><Input value={newClient.name} onChange={e => setNewClient({ ...newClient, name: e.target.value })} placeholder="Client name" /></div>
                    <div><Label>Email</Label><Input value={newClient.email} onChange={e => setNewClient({ ...newClient, email: e.target.value })} placeholder="client@mail.com" /></div>
                    <div><Label>Phone</Label><Input value={newClient.phone} onChange={e => setNewClient({ ...newClient, phone: e.target.value })} placeholder="2348012345678" /></div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">Work done</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {items.map((it, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_80px_120px_auto] items-end">
                    <div><Label className="sm:sr-only">Description</Label>
                      <Input value={it.description} placeholder="Logo design, 3 concepts"
                        onChange={e => setItems(items.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} /></div>
                    <div><Label className="sm:sr-only">Qty</Label>
                      <Input value={it.qty} inputMode="decimal" placeholder="Qty"
                        onChange={e => setItems(items.map((x, i) => i === idx ? { ...x, qty: e.target.value } : x))} /></div>
                    <div><Label className="sm:sr-only">Rate</Label>
                      <Input value={it.rate} inputMode="decimal" placeholder="Rate / amount"
                        onChange={e => setItems(items.map((x, i) => i === idx ? { ...x, rate: e.target.value } : x))} /></div>
                    <Button variant="ghost" size="icon" onClick={() => setItems(items.length > 1 ? items.filter((_, i) => i !== idx) : items)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setItems([...items, { description: "", qty: "1", rate: "" }])}>
                  <Plus className="h-4 w-4 mr-1" /> Add line
                </Button>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div><Label>Currency</Label>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{CURRENCIES.map(c => <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Due date</Label><Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} /></div>
                  <div><Label>Deposit %</Label><Input value={depositPercent} inputMode="numeric" onChange={e => setDepositPercent(e.target.value)} /></div>
                </div>
                <p className="text-right font-bold">Total: {money(total, currency)}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">Your business & payment details</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><Label>Business name</Label><Input value={biz.business_name} onChange={e => setBiz({ ...biz, business_name: e.target.value })} /></div>
                  <div><Label>Logo URL</Label><Input value={biz.business_logo_url} onChange={e => setBiz({ ...biz, business_logo_url: e.target.value })} placeholder="https://..." /></div>
                </div>
                <div><Label>Bank account details</Label>
                  <Textarea rows={2} value={biz.bank_details} onChange={e => setBiz({ ...biz, bank_details: e.target.value })} placeholder="GTBank · 0123456789 · Jane Doe" /></div>
                <div><Label>Paystack / Flutterwave payment link</Label>
                  <Input value={biz.payment_link} onChange={e => setBiz({ ...biz, payment_link: e.target.value })} placeholder="https://paystack.com/pay/..." /></div>
                <div><Label>Notes (optional)</Label>
                  <Textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Thank you for your business." /></div>
                <Button variant="hero" className="w-full" onClick={createInvoice} disabled={saving}>
                  {saving ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating...</> : "Generate Invoice (1 Credit)"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Invoice preview */}
      <Dialog open={!!preview} onOpenChange={o => !o && setPreview(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Invoice {preview?.invoice_number}</DialogTitle></DialogHeader>
          {preview && (
            <div id="invoice-print" className="rounded-lg border border-border p-5 space-y-4 text-sm bg-card">
              <div className="flex items-center gap-3">
                {preview.business_logo_url && <img src={preview.business_logo_url} alt="" className="h-12 w-12 rounded object-cover" />}
                <div>
                  <p className="font-display font-bold text-base">{preview.business_name || "Invoice"}</p>
                  <p className="text-xs text-muted-foreground">{preview.invoice_number}</p>
                </div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Billed to: <span className="text-foreground font-medium">{preview.client_name}</span></span>
                {preview.due_date && <span>Due {new Date(preview.due_date).toLocaleDateString()}</span>}
              </div>
              <div className="space-y-1 border-t border-border pt-3">
                {(preview.items || []).map((it: any, i: number) => (
                  <div key={i} className="flex justify-between gap-3">
                    <span>{it.description} <span className="text-muted-foreground">× {it.qty}</span></span>
                    <span className="font-medium shrink-0">{money(it.amount, preview.currency)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-border pt-3 font-bold">
                <span>Total</span><span>{money(preview.total, preview.currency)}</span>
              </div>
              {preview.deposit_percent > 0 && (
                <p className="text-xs text-muted-foreground">
                  {preview.deposit_percent}% deposit ({money((Number(preview.total) * preview.deposit_percent) / 100, preview.currency)}) before work begins, balance on delivery.
                </p>
              )}
              {preview.bank_details && <p className="text-xs"><span className="font-semibold">Pay to:</span> {preview.bank_details}</p>}
              {preview.payment_link && <p className="text-xs break-all"><span className="font-semibold">Pay online:</span> {preview.payment_link}</p>}
              {preview.notes && <p className="text-xs text-muted-foreground">{preview.notes}</p>}
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" size="sm" onClick={() => { if (preview) { navigator.clipboard.writeText(invoiceText(preview)); toast.success("Copied"); } }}>
              <Copy className="h-4 w-4 mr-1" /> Copy
            </Button>
            {preview?.client_phone && (
              <Button size="sm" onClick={() => window.open(`https://wa.me/${(preview.client_phone || "").replace(/[^\d]/g, "")}?text=${encodeURIComponent(invoiceText(preview))}`, "_blank")}>
                Send on WhatsApp
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-1" /> Print</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reminder */}
      <Dialog open={!!reminderFor} onOpenChange={o => !o && setReminderFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Payment reminder</DialogTitle></DialogHeader>
          <Textarea rows={7} value={reminderText} onChange={e => setReminderText(e.target.value)} />
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" size="sm" onClick={() => sendReminder("copy")}><Copy className="h-4 w-4 mr-1" /> Copy</Button>
            <Button variant="secondary" size="sm" onClick={() => sendReminder("email")}>Email</Button>
            <Button size="sm" onClick={() => sendReminder("whatsapp")}>WhatsApp</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}