import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Calculator } from "lucide-react";

// NGN is the default. All rates are approx. relative to 1 unit of the base currency.
const CURRENCIES: Record<string, { label: string; symbol: string; perNGN: number }> = {
  NGN: { label: "Nigerian Naira (₦)", symbol: "₦", perNGN: 1 },
  USD: { label: "US Dollar ($)", symbol: "$", perNGN: 1 / 1550 },
  GBP: { label: "British Pound (£)", symbol: "£", perNGN: 1 / 1950 },
  EUR: { label: "Euro (€)", symbol: "€", perNGN: 1 / 1700 },
  GHS: { label: "Ghana Cedi (₵)", symbol: "₵", perNGN: 1 / 105 },
  KES: { label: "Kenyan Shilling (KSh)", symbol: "KSh", perNGN: 1 / 12 },
  ZAR: { label: "South African Rand (R)", symbol: "R", perNGN: 1 / 85 },
  CAD: { label: "Canadian Dollar (C$)", symbol: "C$", perNGN: 1 / 1150 },
};

export default function PricingCalculatorPage() {
  const [hourlyRate, setHourlyRate] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState("");
  const [experience, setExperience] = useState("mid");
  const [currency, setCurrency] = useState("NGN");

  const multiplier = experience === "junior" ? 0.8 : experience === "senior" ? 1.4 : experience === "expert" ? 2 : 1;
  const baseRate = parseFloat(hourlyRate) || 0;
  const hours = parseFloat(hoursPerWeek) || 0;
  const adjustedRate = Math.round(baseRate * multiplier);
  const weeklyIncome = adjustedRate * hours;
  const monthlyIncome = weeklyIncome * 4;
  const yearlyIncome = monthlyIncome * 12;

  const cur = CURRENCIES[currency];
  const fmt = (n: number) => `${cur.symbol}${Math.round(n).toLocaleString()}`;

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <Calculator className="h-8 w-8 text-accent" />
          <div>
            <h1 className="text-2xl font-display font-bold">Pricing Calculator</h1>
            <p className="text-sm text-muted-foreground">Know your worth — FREE tool</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div>
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CURRENCIES).map(([code, c]) => (
                    <SelectItem key={code} value={code}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Base Hourly Rate ({cur.symbol})</Label><Input type="number" value={hourlyRate} onChange={e => setHourlyRate(e.target.value)} placeholder={currency === "NGN" ? "e.g. 5000" : "e.g. 50"} /></div>
            <div><Label>Hours Per Week</Label><Input type="number" value={hoursPerWeek} onChange={e => setHoursPerWeek(e.target.value)} placeholder="e.g. 30" /></div>
            <div><Label>Experience Level</Label>
              <Select value={experience} onValueChange={setExperience}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="junior">Junior (0.8x)</SelectItem>
                  <SelectItem value="mid">Mid-Level (1x)</SelectItem>
                  <SelectItem value="senior">Senior (1.4x)</SelectItem>
                  <SelectItem value="expert">Expert (2x)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
        {baseRate > 0 && hours > 0 && (
          <div className="grid grid-cols-2 gap-4">
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Adjusted Rate</p><p className="text-2xl font-display font-bold text-primary">{fmt(adjustedRate)}/hr</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Weekly</p><p className="text-2xl font-display font-bold">{fmt(weeklyIncome)}</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Monthly</p><p className="text-2xl font-display font-bold text-accent">{fmt(monthlyIncome)}</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Yearly</p><p className="text-2xl font-display font-bold">{fmt(yearlyIncome)}</p></CardContent></Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
