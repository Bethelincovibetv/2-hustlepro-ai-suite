import AppLayout from "@/components/layout/AppLayout";
import { Users, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const mockVendors = [
  { name: "Sarah Marketing", rating: 4.8, sales: 120, active: true, response: "< 5 min" },
  { name: "Digital Dave", rating: 4.6, sales: 85, active: true, response: "< 15 min" },
  { name: "CreativePro", rating: 4.9, sales: 200, active: false, response: "< 30 min" },
];

export default function VendorsPage() {
  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Credit Vendors</h1>
            <p className="text-sm text-muted-foreground">Buy credits from trusted vendors</p>
          </div>
        </div>
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search vendors..." className="pl-9" />
        </div>
        <div className="space-y-3">
          {mockVendors.map((v) => (
            <Card key={v.name} className="card-hover cursor-pointer">
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{v.name}</span>
                    {v.active && <Badge variant="default" className="text-xs bg-green-500 hover:bg-green-600">Active</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">⭐ {v.rating} · {v.sales} sales · Response: {v.response}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
