import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, MessageSquare, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function SocialCaptionsPage() {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("");
  const [tone, setTone] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  const handleGenerate = async () => {
    if (!topic || !platform) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit();
    if (!ok) { toast.error("Not enough credits"); return; }
    setLoading(true);
    setTimeout(() => {
      const captions: Record<string, string> = {
        instagram: `📸 ${topic}\n\nThis is your sign to start. 💡\n\nDrop a 🔥 if you agree!\n\n#${topic.replace(/\s+/g, "")} #motivation #hustle #entrepreneur`,
        twitter: `🧵 Thread about ${topic}:\n\n1/ Here's what most people get wrong about ${topic}...\n\n2/ The key insight is this: consistency beats perfection every time.\n\n3/ Start today. Not tomorrow. Today. 🚀`,
        linkedin: `I've been thinking about ${topic} a lot lately.\n\nHere's what I've learned:\n\n→ Start before you're ready\n→ Consistency compounds\n→ Your network is your net worth\n\nWhat's your take? Let me know in the comments 👇`,
        tiktok: `POV: You finally figured out ${topic} 🤯\n\n#${topic.replace(/\s+/g, "")} #fyp #viral #learnontiktok`,
      };
      setOutput(captions[platform] || captions.instagram);
      setLoading(false);
      toast.success("Caption generated!");
    }, 1200);
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <MessageSquare className="h-8 w-8 text-purple-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Social Captions</h1>
            <p className="text-sm text-muted-foreground">Engaging captions for every platform</p>
          </div>
        </div>
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div><Label>Topic *</Label><Input value={topic} onChange={e => setTopic(e.target.value)} placeholder="What's your post about?" /></div>
            <div><Label>Platform *</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger><SelectValue placeholder="Choose platform" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="twitter">Twitter / X</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating...</> : "Generate Caption"}
            </Button>
          </CardContent>
        </Card>
        {output && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold">Your Caption</h3>
                <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(output); toast.success("Copied!"); }}><Copy className="h-4 w-4 mr-1" /> Copy</Button>
              </div>
              <pre className="whitespace-pre-wrap text-sm bg-muted p-4 rounded-lg">{output}</pre>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
