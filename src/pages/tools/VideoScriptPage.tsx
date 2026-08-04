import { notifyOutOfCredits } from "@/lib/credits";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Video, Copy, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { consumePrefill } from "@/lib/prefill";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";

interface Scene {
  scene_number: number;
  title: string;
  visual: string;
  narration: string;
  duration: string;
  notes: string;
}

export default function VideoScriptPage() {
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState("");
  const [duration, setDuration] = useState("60");
  const [loading, setLoading] = useState(false);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { deductCredit, user } = useAuth();

  useEffect(() => {
    const p = consumePrefill("video-script");
    if (!p) return;
    if (p.topic) setTopic(p.topic);
    if (p.style) setStyle(p.style);
    if (p.duration) setDuration(p.duration);
  }, []);

  const handleGenerate = async () => {
    if (!topic) { toast.error("Enter a video topic"); return; }
    const ok = await deductCredit("video-script");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    setScenes([]);

    try {
      const prompt = `Create a detailed video script for: "${topic}"
Style/Tone: ${style || "engaging and professional"}
Target Duration: ${duration} seconds

Return a JSON object with this structure:
{
  "scenes": [
    {
      "scene_number": 1,
      "title": "Scene title",
      "visual": "Detailed visual description of what should appear on screen",
      "narration": "The exact voiceover/narration text for this scene",
      "duration": "Estimated duration like 5-8 seconds",
      "notes": "Camera angles, transitions, text overlays, or AI generation prompt tips"
    }
  ]
}

Create 6-10 scenes that tell a compelling story. Each scene should be detailed enough to use directly in any AI video generator like Grok, Runway, or Sora. Include specific visual descriptions, camera movements, and transitions. Return ONLY valid JSON.`;

      const content = await generateWithAI("video-script", prompt);

      let parsed;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch ? jsonMatch[0] : content);
      } catch {
        parsed = { scenes: [{ scene_number: 1, title: "Script", visual: content, narration: content, duration: `${duration}s`, notes: "" }] };
      }

      setScenes(parsed.scenes || []);

      if (user) {
        await supabase.from("generations").insert({
          user_id: user.id,
          tool_type: "video-script",
          output_text: content,
          input_data: { topic, style, duration } as any,
        });
      }

      toast.success("Video script generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  const copyScene = (scene: Scene, index: number) => {
    const text = `Scene ${scene.scene_number}: ${scene.title}\n\nVisual: ${scene.visual}\n\nNarration: ${scene.narration}\n\nDuration: ${scene.duration}\n\nNotes: ${scene.notes}`;
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success("Scene copied!");
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyAll = () => {
    const text = scenes.map(s => `Scene ${s.scene_number}: ${s.title}\n\nVisual: ${s.visual}\n\nNarration: ${s.narration}\n\nDuration: ${s.duration}\n\nNotes: ${s.notes}`).join("\n\n---\n\n");
    navigator.clipboard.writeText(text);
    toast.success("Full script copied!");
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 mb-6">
          <Video className="h-8 w-8 text-red-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">AI Video Script Generator</h1>
            <p className="text-sm text-muted-foreground">Generate scene-by-scene video scripts ready for any AI video tool</p>
          </div>
        </motion.div>

        <Card className="mb-6">
          <CardHeader><CardTitle className="text-lg">Script Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Video Topic / Idea *</Label>
              <Textarea value={topic} onChange={e => setTopic(e.target.value)} placeholder="e.g. How to start a dropshipping business in 2025, Product demo for my fitness app..." rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Style / Tone</Label>
                <Input value={style} onChange={e => setStyle(e.target.value)} placeholder="e.g. cinematic, educational, funny" />
              </div>
              <div>
                <Label>Target Duration (seconds)</Label>
                <Input type="number" value={duration} onChange={e => setDuration(e.target.value)} placeholder="60" />
              </div>
            </div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating Script...</> : "🎬 Generate Video Script (1 Credit)"}
            </Button>
          </CardContent>
        </Card>

        {scenes.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-bold">Your Video Script ({scenes.length} Scenes)</h2>
              <Button variant="outline" size="sm" onClick={copyAll}><Copy className="h-4 w-4 mr-1" /> Copy All</Button>
            </div>
            <div className="space-y-4">
              {scenes.map((scene, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card className="border-l-4 border-l-red-500/60">
                    <CardContent className="pt-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-500/10 text-red-500 text-sm font-bold">{scene.scene_number}</span>
                          <h3 className="font-semibold">{scene.title}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{scene.duration}</span>
                          <Button variant="ghost" size="sm" onClick={() => copyScene(scene, i)}>
                            {copiedIndex === i ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-3 text-sm">
                        <div>
                          <p className="font-medium text-primary mb-1">Visual Description</p>
                          <p className="text-muted-foreground bg-muted/50 rounded-lg p-3">{scene.visual}</p>
                        </div>
                        <div>
                          <p className="font-medium text-green-600 mb-1">Narration</p>
                          <p className="text-muted-foreground bg-green-500/5 rounded-lg p-3 italic">{scene.narration}</p>
                        </div>
                        {scene.notes && (
                          <div>
                            <p className="font-medium text-orange-500 mb-1">Production Notes</p>
                            <p className="text-muted-foreground text-xs">{scene.notes}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
