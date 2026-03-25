import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Calculator } from "lucide-react";

export default function PricingCalculatorPage() {
  const [hourlyRate, setHourlyRate] = useState("");
  const [hoursPerWeek, setHoursPerWeek] = useState("");
  const [experience, setExperience] = useState("mid");

  const multiplier = experience === "junior" ? 0.8 : experience === "senior" ? 1.4 : experience === "expert" ? 2 : 1;
  const baseRate = parseFloat(hourlyRate) || 0;
  const hours = parseFloat(hoursPerWeek) || 0;
  const adjustedRate = Math.round(baseRate * multiplier);
  const weeklyIncome = adjustedRate * hours;
  const monthlyIncome = weeklyIncome * 4;
  const yearlyIncome = monthlyIncome * 12;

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
            <div><Label>Base Hourly Rate ($)</Label><Input type="number" value={hourlyRate} onChange={e => setHourlyRate(e.target.value)} placeholder="e.g. 50" /></div>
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
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Adjusted Rate</p><p className="text-2xl font-display font-bold text-primary">${adjustedRate}/hr</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Weekly</p><p className="text-2xl font-display font-bold">${weeklyIncome.toLocaleString()}</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Monthly</p><p className="text-2xl font-display font-bold text-accent">${monthlyIncome.toLocaleString()}</p></CardContent></Card>
            <Card><CardContent className="pt-6 text-center"><p className="text-sm text-muted-foreground">Yearly</p><p className="text-2xl font-display font-bold">${yearlyIncome.toLocaleString()}</p></CardContent></Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
