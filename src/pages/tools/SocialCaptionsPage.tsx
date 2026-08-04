import { notifyOutOfCredits } from "@/lib/credits";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, MessageSquare, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { consumePrefill } from "@/lib/prefill";

export default function SocialCaptionsPage() {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("");
  const [tone, setTone] = useState("engaging");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const { deductCredit } = useAuth();

  useEffect(() => {
    const p = consumePrefill("captions");
    if (!p) return;
    if (p.topic) setTopic(p.topic);
    if (p.platform) setPlatform(p.platform);
  }, []);

  const handleGenerate = async () => {
    if (!topic || !platform) { toast.error("Fill in required fields"); return; }
    const ok = await deductCredit("captions");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    try {
      const prompt = `Create a ${tone} social media caption for ${platform} about: ${topic}

Include relevant hashtags, emojis, and a call-to-action. Optimize for ${platform}'s algorithm and character limits.`;
      const content = await generateWithAI("captions", prompt);
      setOutput(content);
      toast.success("Caption generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <MessageSquare className="h-8 w-8 text-purple-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Social Captions</h1>
            <p className="text-sm text-muted-foreground">AI-generated captions for every platform</p>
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
            <div><Label>Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="engaging">Engaging</SelectItem>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="funny">Funny</SelectItem>
                  <SelectItem value="inspirational">Inspirational</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating with AI...</> : "Generate Caption (1 Credit)"}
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
