import { notifyOutOfCredits } from "@/lib/credits";
import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, DollarSign, Copy, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { generateWithAI } from "@/lib/ai";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";

export default function MoneyGuidePage() {
  const [skill, setSkill] = useState("");
  const [experience, setExperience] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);
  const { deductCredit, user } = useAuth();

  const handleGenerate = async () => {
    if (!skill) { toast.error("Tell us what you want to monetize"); return; }
    const ok = await deductCredit("money-guide");
    if (!ok) { notifyOutOfCredits(); return; }
    setLoading(true);
    setResult("");

    try {
      const prompt = `I want to make money from: "${skill}"
My experience level: ${experience || "beginner"}

Generate a COMPREHENSIVE money-making guide. Cover ALL of these:

1. OVERVIEW - What this opportunity is and why it is profitable right now
2. GETTING STARTED - Step-by-step beginner guide (5-7 actionable steps)
3. MONETIZATION METHODS - At least 5 specific ways to earn money from this (with estimated earnings for each)
4. TOOLS AND PLATFORMS - Specific websites, apps, and tools to use (with names and links where possible)
5. DAILY ACTION PLAN - A realistic daily schedule to follow
6. SCALING STRATEGY - How to grow from side income to full-time income
7. COMMON MISTAKES TO AVOID - At least 5 pitfalls
8. SUCCESS TIMELINE - Realistic timeline with milestones (week 1, month 1, month 3, month 6)
9. BONUS TIPS - Advanced strategies that most people don't know about

Be extremely specific and practical. Give real numbers, real platform names, and actionable advice. Write in plain text with clear sections and numbering. Do NOT use hashtags, asterisks, or markdown formatting.`;

      const content = await generateWithAI("money-guide", prompt);
      setResult(content);

      if (user) {
        await supabase.from("generations").insert({
          user_id: user.id,
          tool_type: "money-guide",
          output_text: content,
          input_data: { skill, experience } as any,
        });
      }

      toast.success("Money guide generated!");
    } catch (e: any) {
      toast.error(e.message || "Generation failed");
    } finally { setLoading(false); }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    toast.success("Guide copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 mb-6">
          <DollarSign className="h-8 w-8 text-green-500" />
          <div>
            <h1 className="text-2xl font-display font-bold">Online Money Guide AI</h1>
            <p className="text-sm text-muted-foreground">Discover how to monetize any skill, hobby, or idea with a detailed action plan</p>
          </div>
        </motion.div>

        <Card className="mb-6">
          <CardHeader><CardTitle className="text-lg">What do you want to monetize?</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Your Skill, Hobby, or Idea *</Label>
              <Textarea value={skill} onChange={e => setSkill(e.target.value)} placeholder="e.g. graphic design, cooking, writing, photography, coding, content creation, dropshipping, affiliate marketing..." rows={3} />
            </div>
            <div>
              <Label>Your Experience Level</Label>
              <Input value={experience} onChange={e => setExperience(e.target.value)} placeholder="e.g. complete beginner, 1 year experience, professional" />
            </div>
            <Button onClick={handleGenerate} disabled={loading} variant="hero" className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Generating Your Money Guide...</> : "💰 Generate Money Guide (1 Credit)"}
            </Button>
          </CardContent>
        </Card>

        {result && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-500" /> Your Money-Making Guide
                  </CardTitle>
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    {copied ? <CheckCircle className="h-4 w-4 text-green-500 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground bg-muted/30 rounded-xl p-6 max-h-[70vh] overflow-y-auto">
                  {result}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
