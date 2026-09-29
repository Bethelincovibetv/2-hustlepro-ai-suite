import { notifyOutOfCredits } from "@/lib/credits";
import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Video,
  Copy,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  Trash2,
  Clock,
  Sparkles,
  Clapperboard,
  Film,
  Check,
  PlaySquare,
  FileText,
  RotateCcw,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { consumePrefill } from "@/lib/prefill";
import { supabase } from "@/integrations/supabase/client";
import { motion, AnimatePresence } from "framer-motion";

interface Scene {
  scene_number: number;
  title: string;
  visual: string;
  narration: string;
  duration: string;
  notes: string;
}

interface SavedScript {
  id: string;
  title: string;
  topic: string;
  style: string;
  duration: string;
  scenes: Scene[];
  created_at: string;
}

const STORAGE_KEY = "hustlepro_saved_video_scripts";

export default function VideoScriptPage() {
  const [topic, setTopic] = useState("");
  const [style, setStyle] = useState("");
  const [duration, setDuration] = useState("60");
  const [loading, setLoading] = useState(false);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"generator" | "library">("generator");
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const { deductCredit, user } = useAuth();

  useEffect(() => {
    const p = consumePrefill("video-script");
    if (!p) return;
    if (p.topic) setTopic(p.topic);
    if (p.style) setStyle(p.style);
    if (p.duration) setDuration(p.duration);
  }, []);

  // Sync saved scripts from database if user is logged in
  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await supabase
          .from("generations")
          .select("*")
          .eq("user_id", user.id)
          .eq("tool_type", "video-script")
          .order("created_at", { ascending: false })
          .limit(25);

        if (data && data.length > 0) {
          const dbScripts: SavedScript[] = data
            .map((item: any) => {
              try {
                const parsed = JSON.parse(item.output_text);
                const input = item.input_data || {};
                return {
                  id: item.id,
                  title: input.topic || "AI Video Script",
                  topic: input.topic || "",
                  style: input.style || "Engaging",
                  duration: input.duration || "60",
                  scenes: parsed.scenes || [],
                  created_at: item.created_at,
                };
              } catch {
                return null;
              }
            })
            .filter((s): s is SavedScript => Boolean(s && s.scenes && s.scenes.length > 0));

          if (dbScripts.length > 0) {
            setSavedScripts((prev) => {
              const map = new Map<string, SavedScript>();
              prev.forEach((s) => map.set(s.id, s));
              dbScripts.forEach((s) => map.set(s.id, s));
              const combined = Array.from(map.values());
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));
              } catch {}
              return combined;
            });
          }
        }
      } catch (err) {
        console.warn("Could not load saved scripts from database:", err);
      }
    })();
  }, [user]);

  const saveCurrentScript = async () => {
    if (scenes.length === 0) {
      toast.error("Generate a script first to save it");
      return;
    }

    const newSaved: SavedScript = {
      id: `script_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: topic || "AI Video Script",
      topic,
      style: style || "Engaging and professional",
      duration: duration || "60",
      scenes,
      created_at: new Date().toISOString(),
    };

    const updated = [newSaved, ...savedScripts.filter((s) => s.topic !== topic)];
    setSavedScripts(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    toast.success("Video script saved to your Library! ✓");
  };

  const deleteSavedScript = (id: string) => {
    const updated = savedScripts.filter((s) => s.id !== id);
    setSavedScripts(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    toast.success("Script removed from library");
  };

  const loadSavedScript = (script: SavedScript) => {
    setTopic(script.topic);
    setStyle(script.style);
    setDuration(script.duration);
    setScenes(script.scenes);
    setActiveTab("generator");
    toast.info(`Loaded "${script.title}" into view ✓`);
  };

  const handleGenerate = async () => {
    if (!topic) {
      toast.error("Please enter a video topic or concept");
      return;
    }
    const ok = await deductCredit("video-script");
    if (!ok) {
      notifyOutOfCredits();
      return;
    }
    setLoading(true);
    setScenes([]);

    try {
      const prompt = `Create a high-converting, professional scene-by-scene video script for: "${topic}"
Style/Tone: ${style || "engaging, authoritative, and viral-ready"}
Target Duration: ${duration} seconds

Return ONLY a JSON object with this exact structure:
{
  "scenes": [
    {
      "scene_number": 1,
      "title": "Hook & Pattern Interrupt",
      "visual": "Detailed prompt-ready description of what appears on screen, framing, text overlays, and camera motion",
      "narration": "Exact word-for-word voiceover narration to read",
      "duration": "5-8s",
      "notes": "Pacing tip, sound effect cue, or AI video generator prompt recommendation"
    }
  ]
}

Create 6-10 complete scenes formatted cleanly with zero markdown asterisks in the narration strings.`;

      const content = await generateWithAI("video-script", prompt);

      let parsed;
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch ? jsonMatch[0] : content);
      } catch {
        parsed = {
          scenes: [
            {
              scene_number: 1,
              title: "Video Script",
              visual: "High-contrast cinematic scene",
              narration: content.replace(/\*/g, ""),
              duration: `${duration}s`,
              notes: "Render using Sora, Runway Gen-3, or Luma Dream Machine",
            },
          ],
        };
      }

      const cleanScenes: Scene[] = (parsed.scenes || []).map((s: Scene, idx: number) => ({
        scene_number: s.scene_number || idx + 1,
        title: (s.title || `Scene ${idx + 1}`).replace(/\*/g, ""),
        visual: (s.visual || "").replace(/\*/g, ""),
        narration: (s.narration || "").replace(/\*/g, ""),
        duration: s.duration || "6s",
        notes: (s.notes || "").replace(/\*/g, ""),
      }));

      setScenes(cleanScenes);

      // Auto save to database
      if (user) {
        await supabase.from("generations").insert({
          user_id: user.id,
          tool_type: "video-script",
          output_text: JSON.stringify({ scenes: cleanScenes }),
          input_data: { topic, style, duration } as any,
        });
      }

      // Auto save to local storage library
      const autoSave: SavedScript = {
        id: `script_${Date.now()}`,
        title: topic,
        topic,
        style: style || "Engaging",
        duration,
        scenes: cleanScenes,
        created_at: new Date().toISOString(),
      };
      setSavedScripts((prev) => [autoSave, ...prev]);

      toast.success("Professional video script created and saved! ✓");
    } catch (e: any) {
      toast.error(e.message || "Script generation failed");
    } finally {
      setLoading(false);
    }
  };

  const copyScene = (scene: Scene, index: number) => {
    const text = `Scene ${scene.scene_number}: ${scene.title} (${scene.duration})\n\n[VISUAL CUE]\n${scene.visual}\n\n[VOICEOVER / NARRATION]\n"${scene.narration}"\n\n[PRODUCTION NOTES]\n${scene.notes}`;
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success(`Scene ${scene.scene_number} copied to clipboard! ✓`);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyAll = () => {
    const text = scenes
      .map(
        (s) =>
          `SCENE ${s.scene_number}: ${s.title.toUpperCase()} [${s.duration}]\nVISUAL: ${s.visual}\nNARRATION: "${s.narration}"\nNOTES: ${s.notes}`
      )
      .join("\n\n" + "=".repeat(40) + "\n\n");
    navigator.clipboard.writeText(text);
    toast.success("Full production script copied! ✓");
  };

  return (
    <AppLayout>
      <div className="container py-6 sm:py-8 max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center border border-red-500/20 shadow-xs">
              <Video className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-foreground tracking-tight">
                AI Video Script Studio
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Generate scene-by-scene prompts for Runway, Sora, Pika, TikTok & YouTube Ads
              </p>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-muted/60 border border-border shrink-0 self-start sm:self-auto">
            <button
              onClick={() => setActiveTab("generator")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "generator"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Clapperboard className="h-3.5 w-3.5 inline mr-1.5" />
              Script Generator
            </button>
            <button
              onClick={() => setActiveTab("library")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === "library"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5 inline mr-1.5" />
              My Saved Scripts ({savedScripts.length})
            </button>
          </div>
        </div>

        {/* Feature Ticks Guarantee Card */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-card/60 p-3 flex items-start gap-2.5 text-xs shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-foreground">AI Video Prompt Ready</p>
              <p className="text-[11px] text-muted-foreground">Visuals formatted specifically for Runway Gen-3, Luma & Sora.</p>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-3 flex items-start gap-2.5 text-xs shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-foreground">Pacing & Hook Optimized</p>
              <p className="text-[11px] text-muted-foreground">Scene 1 engineered for maximum retention in the first 3 seconds.</p>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card/60 p-3 flex items-start gap-2.5 text-xs shadow-xs">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
            <div>
              <p className="font-bold text-foreground">Saved for Later Access</p>
              <p className="text-[11px] text-muted-foreground">Revisit, remix, and export your video scripts anytime from your library.</p>
            </div>
          </div>
        </div>

        {activeTab === "generator" ? (
          <div className="space-y-6">
            {/* Input Card */}
            <Card className="rounded-2xl border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Film className="h-4 w-4 text-primary" /> Script Parameters
                </CardTitle>
                <CardDescription className="text-xs">
                  Describe what your video is about and select your preferred pacing and duration.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Video Topic & Goal *</Label>
                  <Textarea
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. How to get your first 5 freelance clients using AI outreach tools, or 3 mistakes beginners make when trading..."
                    rows={3}
                    className="rounded-xl text-xs sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Style / Persona / Tone</Label>
                    <Input
                      value={style}
                      onChange={(e) => setStyle(e.target.value)}
                      placeholder="e.g. Cinematic, High-energy TikTok, Professional SaaS, Dark Documentary"
                      className="rounded-xl h-10 text-xs sm:text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Target Duration (Seconds)</Label>
                    <Input
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="60"
                      className="rounded-xl h-10 text-xs sm:text-sm"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleGenerate}
                  disabled={loading}
                  variant="hero"
                  className="w-full h-11 rounded-xl font-bold text-sm shadow-sm"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Architecting Scene-by-Scene Script...
                    </span>
                  ) : (
                    "🎬 Generate Full Production Script (1 Credit)"
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Generated Script Results */}
            {scenes.length > 0 && (
              <div className="space-y-4 animate-in fade-in-50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-xs">
                  <div>
                    <h2 className="text-lg font-display font-bold text-foreground flex items-center gap-2">
                      <span>{topic || "Generated Script"}</span>
                      <Badge variant="outline" className="text-xs px-2 py-0.5 bg-primary/10 text-primary border-primary/30">
                        {scenes.length} Scenes · ~{duration}s
                      </Badge>
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Ready to copy directly into voiceover software or AI visual video generators.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={saveCurrentScript}
                      className="h-8 text-xs font-semibold rounded-lg"
                    >
                      <BookmarkCheck className="h-3.5 w-3.5 mr-1 text-primary" /> Save to Library
                    </Button>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={copyAll}
                      className="h-8 text-xs font-bold rounded-lg shadow-sm"
                    >
                      <Copy className="h-3.5 w-3.5 mr-1" /> Copy All Scenes
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  {scenes.map((scene, i) => (
                    <Card
                      key={i}
                      className="rounded-2xl border border-border/80 hover:border-red-500/40 bg-card transition-all shadow-xs overflow-hidden"
                    >
                      <div className="p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between border-b border-border/60 pb-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-black border border-red-500/20">
                              {scene.scene_number}
                            </span>
                            <h3 className="font-bold text-sm sm:text-base text-foreground">
                              {scene.title}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-semibold text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                              ⏱ {scene.duration}
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyScene(scene, i)}
                              className="h-7 px-2 text-xs font-semibold"
                            >
                              {copiedIndex === i ? (
                                <span className="text-emerald-500 flex items-center gap-1">
                                  <Check className="h-3.5 w-3.5" /> Copied
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                                  <Copy className="h-3.5 w-3.5" /> Copy
                                </span>
                              )}
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                          {/* Visual Cue */}
                          <div className="rounded-xl border border-border/60 bg-muted/30 p-3 space-y-1">
                            <p className="text-[11px] font-bold text-primary flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3 text-primary" /> Visual Prompt / Camera Framing
                            </p>
                            <p className="text-xs text-foreground/90 leading-relaxed">
                              {scene.visual}
                            </p>
                          </div>

                          {/* Narration */}
                          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 space-y-1">
                            <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3 text-emerald-500" /> Voiceover / Narration
                            </p>
                            <p className="text-xs text-foreground italic font-medium leading-relaxed">
                              "{scene.narration}"
                            </p>
                          </div>
                        </div>

                        {scene.notes && (
                          <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                            <span className="font-bold mr-1">💡 Production Tip:</span>
                            <span>{scene.notes}</span>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Saved Scripts Library Tab */
          <div className="space-y-4">
            {savedScripts.length === 0 ? (
              <Card className="rounded-2xl border border-dashed text-center py-16">
                <CardContent className="space-y-3 max-w-sm mx-auto">
                  <Bookmark className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                  <h3 className="font-bold text-base text-foreground">No saved scripts yet</h3>
                  <p className="text-xs text-muted-foreground">
                    Generate your first video script and save it to access, edit, and copy anytime.
                  </p>
                  <Button
                    onClick={() => setActiveTab("generator")}
                    variant="outline"
                    size="sm"
                    className="text-xs font-semibold rounded-xl"
                  >
                    Go to Script Generator
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {savedScripts.map((script) => (
                  <Card
                    key={script.id}
                    className="rounded-2xl border border-border hover:border-primary/40 bg-card p-4 transition-all shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-sm text-foreground truncate">{script.title}</h3>
                          <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                            {script.scenes.length} Scenes
                          </Badge>
                          <span className="text-[11px] text-muted-foreground font-mono">
                            ~{script.duration}s
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          Style: {script.style || "Standard"} · Created on {new Date(script.created_at).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <Button
                          size="sm"
                          variant="hero"
                          onClick={() => loadSavedScript(script)}
                          className="h-8 text-xs font-bold rounded-lg px-3"
                        >
                          <PlaySquare className="h-3.5 w-3.5 mr-1" /> Load Script
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const text = script.scenes
                              .map(
                                (s) =>
                                  `SCENE ${s.scene_number}: ${s.title}\nVISUAL: ${s.visual}\nNARRATION: "${s.narration}"`
                              )
                              .join("\n\n---\n\n");
                            navigator.clipboard.writeText(text);
                            toast.success("Script copied! ✓");
                          }}
                          className="h-8 text-xs rounded-lg"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteSavedScript(script.id)}
                          className="h-8 text-xs rounded-lg text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
