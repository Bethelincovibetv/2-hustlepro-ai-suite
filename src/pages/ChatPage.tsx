import AppLayout from "@/components/layout/AppLayout";
import { MessageCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function ChatPage() {
  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <MessageCircle className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold">Chat</h1>
            <p className="text-sm text-muted-foreground">Message admin or credit vendors</p>
          </div>
        </div>
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p>Sign in to start chatting with vendors and admin</p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
