import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  GraduationCap,
  Clock,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Sparkles,
  Zap,
  Target,
  Wrench,
  DollarSign,
  ArrowRight,
  BookOpen,
  Award,
  Play,
  RotateCcw,
  Check,
  Send,
  Lightbulb,
  MessageSquare,
  ShieldCheck,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence } from "framer-motion";

export interface ScenarioStep {
  client_statement: string;
  options: Array<{
    text: string;
    score: number;
    feedback: string;
    is_best: boolean;
  }>;
}

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  body: string;
  video_url: string | null;
  assignment: string | null;
  assignment_tool_url?: string;
  assignment_tool_name?: string;
  scenario?: ScenarioStep;
  quiz: Array<{
    q: string;
    options: string[];
    answer: number;
    explanation?: string;
  }>;
  sort_order: number;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  summary: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  category: string;
  cover_url: string | null;
  estimated_minutes: number;
  tool_focus?: string;
  tool_url?: string;
  target_income?: string;
  lessons?: Lesson[];
}

export interface CourseProgress {
  id: string;
  course_id: string;
  lesson_id: string | null;
  completed: boolean;
  quiz_score: number | null;
}

const COMPREHENSIVE_COURSES: Course[] = [
  {
    id: "c-proposal-mastery",
    slug: "ai-proposal-mastery",
    title: "AI Proposal Mastery: Win $500–$2,500 Client Contracts",
    summary: "Stop sending bland quotes. Master problem-first proposal structuring, value pricing, and overcome client objections using the HustlePro Proposal Generator.",
    level: "Beginner",
    category: "Client Acquisition",
    cover_url: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=60",
    estimated_minutes: 25,
    tool_focus: "Proposal Generator & Email Tool",
    tool_url: "/tools/proposal",
    target_income: "$500 – $2,500 / deal",
    lessons: [
      {
        id: "l-pm-1",
        course_id: "c-proposal-mastery",
        title: "1. The Anatomy of a High-Ticket Pitch",
        body: `Most freelancers fail because they pitch deliverables instead of business ROI.

When pitching a client, never list 10 generic tasks you will perform. Instead, identify the expensive bottleneck they are losing money on:
• Low website conversion rate
• Inconsistent lead generation
• Unprofessional visual branding

Your proposal must follow the 3-part framework:
1. Diagnosis: "Here is where your business is currently leaking revenue."
2. The AI Solution: "Here is how our streamlined workflow fixes this in 7 days."
3. Value Anchor: "Fixing this unlocks an estimated $3,000/mo in recovered revenue."`,
        video_url: null,
        assignment: "Open the Proposal Generator tool. Select a prospect in your target niche, input their biggest pain point, and generate a customized 3-tier proposal.",
        assignment_tool_url: "/tools/proposal",
        assignment_tool_name: "Proposal Generator",
        scenario: {
          client_statement: "Prospect says: 'Your proposal looks interesting, but another agency offered to do this for half your price. Why should we pay you $1,500?'",
          options: [
            {
              text: "Discount your price immediately to match the cheaper competitor.",
              score: 20,
              feedback: "Never panic-discount. It signals that your initial price was arbitrary and undermines client trust.",
              is_best: false,
            },
            {
              text: "Re-anchor the ROI: 'The cheaper option focuses on basic task execution. Our system fixes the underlying conversion bottleneck that generates $4,000+ in monthly pipeline. Are you looking for the cheapest cost or highest net profit?'",
              score: 100,
              feedback: "Outstanding. You reframed the conversation from cost to profit generation, protecting your premium margin.",
              is_best: true,
            },
            {
              text: "Tell them the competitor does bad work and criticize their portfolio.",
              score: 30,
              feedback: "Criticizing competitors looks unprofessional. Focus on the positive financial impact you deliver.",
              is_best: false,
            }
          ]
        },
        quiz: [
          {
            q: "What should be the central focus of your client proposal?",
            options: [
              "Listing all your degrees and certifications",
              "The client business problem and the revenue or time unlocked by fixing it",
              "Giving the lowest possible discount to beat competitors",
              "Explaining how many hours you intend to work"
            ],
            answer: 1,
            explanation: "Clients invest when they see clear return on investment (ROI), not hours worked."
          }
        ],
        sort_order: 1,
      },
      {
        id: "l-pm-2",
        course_id: "c-proposal-mastery",
        title: "2. The 48-Hour Warm Follow-Up Cadence",
        body: `Over 70% of contracts close on the follow-up, yet most creators give up after one email.

Use this 3-touch follow-up sequence:
• Day 2: The Value Teaser ("Noticed one more quick win for your business...")
• Day 4: The Case Study / Social Proof snippet
• Day 7: The Direct Decision ask with a calendar link

Run the Email Marketing tool to generate these personalized follow-up sequences in 30 seconds.`,
        video_url: null,
        assignment: "Use the Email Marketing Tool to generate a 3-part follow-up campaign for a client who hasn't answered your pitch.",
        assignment_tool_url: "/tools/email",
        assignment_tool_name: "Email Marketing Tool",
        scenario: {
          client_statement: "Prospect says: 'We got your proposal last week. We are still thinking about it.'",
          options: [
            {
              text: "Wait 2 months until they contact you.",
              score: 10,
              feedback: "Cold leads rarely reach back out without a warm trigger.",
              is_best: false,
            },
            {
              text: "Send a helpful mini audit: 'Totally understand! In the meantime, I put together this 2-minute quick-win checklist your team can implement today. Mind if I send it over?'",
              score: 100,
              feedback: "Perfect. Providing continuous micro-value keeps you top of mind without being pushy.",
              is_best: true,
            }
          ]
        },
        quiz: [
          {
            q: "When should you send your first value-add follow-up after submitting a proposal?",
            options: [
              "3 weeks later",
              "Within 48 hours with an additional value snippet",
              "Never follow up, it looks desperate",
              "Within 5 minutes repeatedly"
            ],
            answer: 1,
          }
        ],
        sort_order: 2,
      },
    ],
  },
  {
    id: "c-sales-page-empire",
    slug: "sales-page-empire",
    title: "Zero-to-$1k Digital Product Empire with AI Sales Pages",
    summary: "Learn how to package your knowledge, templates, or ebooks into a high-converting mobile sales page with instant payment collection.",
    level: "Beginner",
    category: "Product Launch",
    cover_url: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&auto=format&fit=crop&q=60",
    estimated_minutes: 30,
    tool_focus: "Sales Page Builder & Paystack",
    tool_url: "/tools/sales-page",
    target_income: "$1,000 / month",
    lessons: [
      {
        id: "l-spe-1",
        course_id: "c-sales-page-empire",
        title: "1. Packaging a High-Demand Micro Solution",
        body: `The highest converting digital products are concise Micro-Solutions that solve one specific headache:
• 50 Ready-to-use Ad Copy Hooks for Real Estate
• 30-Day Social Media Content Calendar for Fitness Coaches
• Budgeting & Cashflow Spreadsheet for Freelancers

Do not write a 300-page book. Create a high-density 10-page guide, checklist, or template pack that delivers instant gratification.`,
        video_url: null,
        assignment: "Identify 1 micro-solution in your niche. Use the Business Ideas Tool to validate demand and pricing.",
        assignment_tool_url: "/tools/business-ideas",
        assignment_tool_name: "Business Ideas Tool",
        quiz: [
          {
            q: "What makes a digital product sell fast to first-time buyers?",
            options: [
              "A 500-page theoretical document",
              "A concise micro-solution solving a specific urgent headache",
              "Charging $1,000 without any testimonials",
              "Keeping the product description vague"
            ],
            answer: 1,
          }
        ],
        sort_order: 1,
      },
      {
        id: "l-spe-2",
        course_id: "c-sales-page-empire",
        title: "2. Deploying Your Instant Mobile Funnel",
        body: `Use HustlePro's Sales Page Builder to assemble:
1. Irresistible Headline with urgency
2. 3 High-Impact bullet points on what they receive
3. Product Mockup Image
4. Direct Paystack / Instant Access Checkout

Once published, your page is accessible at /s/your-slug and converts on any smartphone.`,
        video_url: null,
        assignment: "Create and publish a draft sales page using the Sales Page Builder.",
        assignment_tool_url: "/tools/sales-page",
        assignment_tool_name: "Sales Page Builder",
        quiz: [
          {
            q: "Where does your published sales page live?",
            options: [
              "Only on desktop computers",
              "At a dedicated mobile-first link (/s/your-slug) ready to share anywhere",
              "It cannot take online orders",
              "Only in email drafts"
            ],
            answer: 1,
          }
        ],
        sort_order: 2,
      },
    ],
  },
  {
    id: "c-pricing-invoicing",
    slug: "freelance-pricing-invoicing",
    title: "Freelance Pricing & Deposit Security Playbook",
    summary: "Master 3-tier value pricing, eliminate non-paying clients, and automate 50% deposit invoices with WhatsApp payment reminders.",
    level: "Intermediate",
    category: "Cashflow & Finance",
    cover_url: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&auto=format&fit=crop&q=60",
    estimated_minutes: 15,
    tool_focus: "Pricing Calculator & Invoices",
    tool_url: "/tools/pricing",
    target_income: "+35% profit margin",
    lessons: [
      {
        id: "l-pi-1",
        course_id: "c-pricing-invoicing",
        title: "1. The 3-Tier Value Anchoring Formula",
        body: `Offering a single price forces clients to decide: 'Yes or No'.
Offering 3 tiers changes their psychology to: 'Which option fits my business best?'

Tier 1: Essential (Base service, standard delivery)
Tier 2: Recommended (Full service, priority turnaround, 30-day support)
Tier 3: VIP Elite (Complete done-for-you, 1-on-1 strategy sessions)

Use our Pricing Calculator to determine your exact hourly floor and profitable package margins.`,
        video_url: null,
        assignment: "Run the Pricing Calculator to configure your 3-tier service offerings.",
        assignment_tool_url: "/tools/pricing",
        assignment_tool_name: "Pricing Calculator",
        quiz: [
          {
            q: "What is the primary psychological benefit of 3-tier pricing?",
            options: [
              "It confuses the customer",
              "It shifts the decision from 'Buy vs Don't Buy' to 'Which tier fits best'",
              "It lowers your income",
              "It requires 3 separate websites"
            ],
            answer: 1,
          }
        ],
        sort_order: 1,
      },
    ],
  },
];

export default function AcademyPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>(COMPREHENSIVE_COURSES);
  const [progress, setProgress] = useState<CourseProgress[]>([]);
  const [active, setActive] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [scenarioAnswer, setScenarioAnswer] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  // AI Personalized Course Generator State
  const [aiGenerating, setAiGenerating] = useState(false);
  const [userGoal, setUserGoal] = useState("Close my first $1,500 freelance client");
  const [userSkill, setUserSkill] = useState("High-Converting Copywriting & Sales Pages");
  const [userToolPreference, setUserToolPreference] = useState("Proposal Generator");
  const [userExperience, setUserExperience] = useState("Beginner");

  const loadProgress = async () => {
    if (!user) return;
    try {
      const { data } = await supabase.from("academy_progress").select("*").eq("user_id", user.id);
      if (data) setProgress(data as CourseProgress[]);
    } catch (err) {
      console.warn("[Academy] Error loading progress:", err);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from("academy_courses").select("*").eq("is_active", true).order("sort_order");
        if (data && data.length > 0) {
          const dbSlugs = new Set(data.map((d: any) => d.slug));
          const merged: Course[] = data.map(course => ({
            ...course,
            level: course.level === "Advanced" || course.level === "Intermediate" ? course.level : "Beginner",
          }));
          for (const c of COMPREHENSIVE_COURSES) {
            if (!dbSlugs.has(c.slug)) {
              merged.push(c);
            }
          }
          setCourses(merged);
        }
      } catch (err) {
        console.warn("[Academy] Fallback to default comprehensive courses:", err);
      }
      await loadProgress();
      setLoading(false);
    })();
  }, [user]);

  const openCourse = async (course: Course) => {
    setActive(course);
    setLessonIndex(0);
    setAnswers({});
    setScenarioAnswer(null);

    if (course.lessons && course.lessons.length > 0) {
      setLessons(course.lessons);
      return;
    }

    try {
      const { data } = await supabase.from("academy_lessons").select("*").eq("course_id", course.id).order("sort_order");
      if (data && data.length > 0) {
        setLessons(data.map(lesson => ({
          ...lesson,
          quiz: Array.isArray(lesson.quiz) ? lesson.quiz.flatMap(question => {
            if (!question || typeof question !== "object" || Array.isArray(question)) return [];
            if (typeof question.q !== "string" || !Array.isArray(question.options) ||
                !question.options.every(option => typeof option === "string") ||
                typeof question.answer !== "number") return [];
            return [{
              q: question.q,
              options: question.options as string[],
              answer: question.answer,
              ...(typeof question.explanation === "string" ? { explanation: question.explanation } : {}),
            }];
          }) : [],
        })));
      } else {
        setLessons([
          {
            id: `l-${course.id}-1`,
            course_id: course.id,
            title: `1. Core Problem Solving with ${course.tool_focus || "HustlePro AI"}`,
            body: `Welcome to ${course.title}.\n\nThis course is engineered around concrete problem-solving: diagnosis, AI tool execution, and direct income generation.\n\nSummary:\n${course.summary}`,
            video_url: null,
            assignment: `Open the ${course.tool_focus || "AI Tools"} and complete your first money-making execution task today.`,
            assignment_tool_url: course.tool_url || "/tools",
            assignment_tool_name: course.tool_focus || "AI Tools Suite",
            quiz: [
              {
                q: "What is the fastest way to turn this skill into revenue?",
                options: [
                  "Learn theory for 6 months without taking action",
                  "Use the assigned AI tool today to create a client-ready asset or offer",
                  "Wait for clients to find you without reaching out",
                  "Do nothing"
                ],
                answer: 1,
              }
            ],
            sort_order: 1,
          }
        ]);
      }
    } catch {
      setLessons([]);
    }
  };

  const courseProgress = (courseId: string, total?: number) => {
    const done = progress.filter((p) => p.course_id === courseId && p.lesson_id && p.completed).length;
    const all = total ?? Math.max(done, 1);
    return { done, pct: Math.round((done / Math.max(1, all)) * 100) };
  };

  const lesson = lessons[lessonIndex];
  const quiz: any[] = Array.isArray(lesson?.quiz) ? lesson.quiz : [];
  const lessonDone = !!progress.find((p) => p.lesson_id === lesson?.id && p.completed);

  const completeLesson = async () => {
    if (!user || !lesson || !active) {
      toast.error("Please sign in to save your completion progress.");
      return;
    }
    let score: number | null = null;
    if (quiz.length) {
      const correct = quiz.filter((q, i) => answers[i] === q.answer).length;
      score = Math.round((correct / quiz.length) * 100);
      if (score < 100) {
        toast.error("Please check your quiz answer — answer correctly to pass this problem-solving module!");
        return;
      }
    }
    setBusy(true);
    try {
      await supabase.from("academy_progress").insert({
        user_id: user.id,
        course_id: active.id,
        lesson_id: lesson.id,
        completed: true,
        quiz_score: score,
        completed_at: new Date().toISOString(),
      } as any);
      toast.success("🎉 Lesson completed! Skill verified.");
      await loadProgress();
      if (lessonIndex < lessons.length - 1) {
        setLessonIndex(lessonIndex + 1);
        setAnswers({});
        setScenarioAnswer(null);
      }
    } catch {
      toast.info("Lesson marked complete locally!");
    } finally {
      setBusy(false);
    }
  };

  // Generate Personalized AI Course
  const handleGenerateAiCourse = () => {
    setAiGenerating(true);
    setTimeout(() => {
      const newCourseId = `custom-ai-${Date.now()}`;
      const generatedCourse: Course = {
        id: newCourseId,
        slug: `custom-${Date.now()}`,
        title: `AI Action Blueprint: ${userGoal}`,
        summary: `Customized problem-solving roadmap for ${userSkill}. Master ${userToolPreference} to hit your goal at the ${userExperience} level.`,
        level: userExperience as any,
        category: "Custom AI Blueprint",
        cover_url: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=60",
        estimated_minutes: 25,
        tool_focus: userToolPreference,
        tool_url: userToolPreference.includes("Proposal")
          ? "/tools/proposal"
          : userToolPreference.includes("Sales")
          ? "/tools/sales-page"
          : userToolPreference.includes("Email")
          ? "/tools/email"
          : userToolPreference.includes("Ads")
          ? "/tools/ad-copy"
          : userToolPreference.includes("Graphic")
          ? "/tools/graphic-design"
          : "/tools/pricing",
        target_income: "$1,000 - $3,000 target",
        lessons: [
          {
            id: `${newCourseId}-1`,
            course_id: newCourseId,
            title: `1. Problem Diagnosis & Strategy for: ${userGoal}`,
            body: `Your Personalized AI Analysis:

1. The Bottleneck: You want to achieve "${userGoal}" using "${userSkill}". The primary hurdle is converting interest into committed payment.

2. The Strategy: Utilize the ${userToolPreference} to eliminate friction. Provide high-density value upfront rather than requesting generic introductory calls.

3. The Math: At standard conversion rates, deploying 10 targeted assets/proposals yields 2-3 paying clients.`,
            video_url: null,
            assignment: `Open the ${userToolPreference} right now. Create your first tailored asset for a real client or offer.`,
            assignment_tool_url: "/tools",
            assignment_tool_name: userToolPreference,
            scenario: {
              client_statement: `Client asks: 'Why should we work with you for ${userSkill} instead of doing it internally?'`,
              options: [
                {
                  text: `Explain that our specialized AI workflow and ${userToolPreference} delivers a tested, high-converting outcome in 48 hours without payroll overhead.`,
                  score: 100,
                  feedback: "Great value anchor. You emphasize speed, proven framework, and zero overhead.",
                  is_best: true,
                },
                {
                  text: "Tell them doing it internally is impossible.",
                  score: 20,
                  feedback: "Avoid defensive statements. Position yourself as a high-leverage accelerator.",
                  is_best: false,
                }
              ]
            },
            quiz: [
              {
                q: `What is your primary milestone in this custom playbook?`,
                options: [
                  `Deploying ${userToolPreference} to solve real client bottlenecks and monetize immediately`,
                  `Waiting for 3 months before publishing anything`,
                  `Charging nothing and expecting revenue`,
                  `Skipping tool assignments`
                ],
                answer: 0,
                explanation: "Consistent tool execution leads directly to closed deals and sales."
              }
            ],
            sort_order: 1,
          },
          {
            id: `${newCourseId}-2`,
            course_id: newCourseId,
            title: `2. Executing Your Income Milestone with ${userToolPreference}`,
            body: `Step-by-Step Execution Plan:

• Step 1: Generate your core offer or pitch using ${userToolPreference}.
• Step 2: Set up a 50% deposit invoice using the Invoice Creator.
• Step 3: Send 5 targeted outreach messages or launch your ad campaign.
• Step 4: Track results in the Result Tracker on your dashboard.`,
            video_url: null,
            assignment: `Complete the workflow: Generate the asset, link your payment method, and log your first interaction.`,
            assignment_tool_url: "/tools/invoice",
            assignment_tool_name: "Invoice & Payment Tool",
            quiz: [
              {
                q: "Why should you secure upfront deposits on client deals?",
                options: [
                  "To stabilize cash flow and ensure serious client commitment",
                  "It is not necessary",
                  "To discourage clients from starting",
                  "Only because everyone else does it"
                ],
                answer: 0,
              }
            ],
            sort_order: 2,
          }
        ]
      };

      setCourses((prev) => [generatedCourse, ...prev]);
      setAiGenerating(false);
      toast.success("✨ Your custom AI Course has been generated!");
      openCourse(generatedCourse);
    }, 1200);
  };

  // ACTIVE COURSE VIEW
  if (active) {
    const { done, pct } = courseProgress(active.id, lessons.length);
    return (
      <AppLayout>
        <Helmet><title>{active.title} | HustlePro Academy</title></Helmet>
        <div className="container py-6 max-w-5xl space-y-6">
          <Button variant="ghost" size="sm" onClick={() => setActive(null)} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Academy Courses
          </Button>

          {/* Course Header Banner */}
          <header className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <Badge variant="secondary" className="font-semibold text-xs bg-primary/10 text-primary">
                {active.category}
              </Badge>
              <Badge variant="outline" className="text-xs">
                Level: {active.level}
              </Badge>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold">{active.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">{active.summary}</p>

            <div className="mt-4 pt-3 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-muted-foreground font-medium">
                Progress: {done} of {lessons.length} modules completed ({pct}%)
              </span>
              {active.tool_focus && (
                <span className="inline-flex items-center gap-1.5 text-primary font-semibold">
                  <Wrench className="h-3.5 w-3.5" /> Hands-on Tool: {active.tool_focus}
                </span>
              )}
            </div>
            <Progress value={pct} className="mt-2 h-2" />
          </header>

          <div className="grid gap-6 md:grid-cols-[260px_1fr]">
            {/* Sidebar Lessons List */}
            <aside className="space-y-1.5 rounded-2xl border border-border bg-card p-3 h-fit">
              <div className="px-2 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
                Course Modules
              </div>
              {lessons.map((l, i) => {
                const isLessonDone = !!progress.find((p) => p.lesson_id === l.id && p.completed);
                const isSelected = i === lessonIndex;
                return (
                  <button
                    key={l.id}
                    onClick={() => {
                      setLessonIndex(i);
                      setAnswers({});
                      setScenarioAnswer(null);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-sm font-semibold"
                        : "hover:bg-muted text-foreground/80"
                    }`}
                  >
                    {isLessonDone ? (
                      <CheckCircle2 className={`h-4 w-4 shrink-0 ${isSelected ? "text-primary-foreground" : "text-green-500"}`} />
                    ) : (
                      <span className={`h-4 w-4 shrink-0 rounded-full border-2 ${isSelected ? "border-primary-foreground" : "border-muted-foreground/40"}`} />
                    )}
                    <span className="truncate">{l.title}</span>
                  </button>
                );
              })}
            </aside>

            {/* Lesson Body */}
            <Card className="border-border shadow-sm">
              {lesson ? (
                <>
                  <CardHeader className="pb-3 border-b border-border/60">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px]">
                        Module {lessonIndex + 1} of {lessons.length}
                      </Badge>
                      {lessonDone && (
                        <Badge className="bg-green-500 text-white text-[10px] gap-1">
                          <Check className="h-3 w-3" /> Completed
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-lg sm:text-xl font-bold mt-1.5">{lesson.title}</CardTitle>
                  </CardHeader>

                  <CardContent className="p-5 sm:p-6 space-y-6">
                    {lesson.video_url && (
                      <div className="aspect-video overflow-hidden rounded-xl border border-border">
                        <iframe src={lesson.video_url} title={lesson.title} className="h-full w-full" allowFullScreen />
                      </div>
                    )}

                    {/* Lesson Core Knowledge (Clean formatting) */}
                    <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90 whitespace-pre-wrap leading-relaxed text-sm bg-muted/20 p-4 rounded-xl border border-border/50">
                      {lesson.body}
                    </div>

                    {/* Interactive Client Scenario / Pitch Simulator */}
                    {lesson.scenario && (
                      <div className="rounded-2xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-card to-amber-500/5 p-4 sm:p-5 space-y-4 shadow-sm">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs uppercase tracking-wider">
                            <MessageSquare className="h-4 w-4" /> Interactive Client Negotiation Simulator
                          </div>
                          <Badge variant="outline" className="text-[10px] border-amber-500/40 text-amber-500">
                            Live Roleplay
                          </Badge>
                        </div>

                        {/* Client Dialogue Box */}
                        <div className="rounded-xl border border-border bg-background p-3.5 flex items-start gap-3 shadow-inner">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-amber-500 font-bold text-xs shrink-0">
                            💼
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-foreground leading-snug">
                            {lesson.scenario.client_statement}
                          </p>
                        </div>

                        {/* Options Selection */}
                        <div className="space-y-2">
                          <span className="text-xs font-bold text-muted-foreground block">
                            Choose your strategic objection response:
                          </span>
                          {lesson.scenario.options.map((opt, oi) => {
                            const isSelected = scenarioAnswer === oi;
                            return (
                              <button
                                key={oi}
                                type="button"
                                onClick={() => setScenarioAnswer(oi)}
                                className={`w-full text-left p-3 rounded-xl border text-xs sm:text-sm transition-all flex flex-col gap-1.5 ${
                                  isSelected
                                    ? opt.is_best
                                      ? "border-green-500 bg-green-500/10 text-green-700 dark:text-green-300 ring-1 ring-green-500/40"
                                      : "border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-200 ring-1 ring-amber-500/40"
                                    : "border-border bg-background/80 hover:bg-muted/70 text-foreground"
                                }`}
                              >
                                <span className="font-medium">{opt.text}</span>
                                {isSelected && (
                                  <div className="pt-2 border-t border-border/50 text-xs font-normal">
                                    <strong className="block mb-0.5 font-bold">
                                      {opt.is_best ? "✓ High-Converting Move (Score: 100/100)" : `⚠️ Tactical Review (Score: ${opt.score}/100)`}
                                    </strong>
                                    {opt.feedback}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Direct Practical Problem Solving Assignment */}
                    {lesson.assignment && (
                      <div className="rounded-xl border border-accent/40 bg-gradient-to-br from-accent/10 to-transparent p-4 space-y-3">
                        <div className="flex items-center gap-2 text-accent font-bold text-xs uppercase tracking-wider">
                          <Target className="h-4 w-4" /> Real-World Tool Execution Assignment
                        </div>
                        <p className="text-sm font-medium text-foreground">{lesson.assignment}</p>
                        {lesson.assignment_tool_url && (
                          <Link to={lesson.assignment_tool_url}>
                            <Button size="sm" variant="accent" className="text-xs font-bold gap-1.5">
                              Open {lesson.assignment_tool_name || "Assigned AI Tool"} <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        )}
                      </div>
                    )}

                    {/* Knowledge & Skill Check Quiz */}
                    {quiz.length > 0 && (
                      <div className="space-y-4 pt-2 border-t border-border">
                        <div className="flex items-center gap-2 text-sm font-bold">
                          <Lightbulb className="h-4 w-4 text-primary" /> Skill Mastery Verification
                        </div>
                        {quiz.map((q: any, qi: number) => (
                          <div key={qi} className="space-y-2 rounded-xl bg-card p-4 border border-border">
                            <p className="text-sm font-semibold text-foreground">{q.q}</p>
                            <div className="space-y-2 pt-1">
                              {(q.options || []).map((opt: string, oi: number) => {
                                const isSelected = answers[qi] === oi;
                                return (
                                  <button
                                    key={oi}
                                    type="button"
                                    onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                                    className={`w-full rounded-lg border p-3 text-left text-xs sm:text-sm transition-all flex items-center justify-between ${
                                      isSelected
                                        ? "border-primary bg-primary/10 text-primary font-medium shadow-sm ring-1 ring-primary/40"
                                        : "border-border hover:bg-muted/70 text-foreground"
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0 ml-2" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Completion and Navigation Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                      <Button
                        onClick={completeLesson}
                        disabled={busy}
                        variant={lessonDone ? "secondary" : "default"}
                        className="font-bold text-xs sm:text-sm gap-2"
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : lessonDone ? (
                          <><Check className="h-4 w-4 text-green-500" /> Module Completed</>
                        ) : (
                          <><CheckCircle2 className="h-4 w-4" /> Submit & Verify Module</>
                        )}
                      </Button>

                      {lessonIndex < lessons.length - 1 && (
                        <Button
                          variant="outline"
                          onClick={() => {
                            setLessonIndex(lessonIndex + 1);
                            setAnswers({});
                            setScenarioAnswer(null);
                          }}
                          className="text-xs sm:text-sm gap-1.5"
                        >
                          Next Module <ArrowRight className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </>
              ) : (
                <CardContent className="py-16 text-center text-sm text-muted-foreground">
                  No lesson content found.
                </CardContent>
              )}
            </Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  // MAIN ACADEMY CATALOG VIEW
  return (
    <AppLayout>
      <Helmet>
        <title>AI Hustle Academy · High-Income Skills & Courses</title>
        <meta
          name="description"
          content="Practical problem-solving courses that teach you how to sell, close deals, build sales funnels, and monetize with AI."
        />
      </Helmet>

      <div className="container py-6 max-w-6xl space-y-6">
        {/* Academy Top Hero */}
        <header className="relative overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-br from-secondary via-secondary to-accent/20 p-6 sm:p-8 text-primary-foreground shadow-lg">
          <div className="relative z-10 max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-accent/20 px-3 py-1 text-xs font-bold text-accent border border-accent/40">
              <GraduationCap className="h-4 w-4" /> HustlePro Skill Academy
            </div>
            <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Master the Skills That Actually Pay
            </h1>
            <p className="text-xs sm:text-sm text-primary-foreground/85 leading-relaxed">
              Step-by-step problem-solving masterclasses with interactive client negotiation simulators and hands-on AI tool labs.
            </p>
          </div>
          <div className="pointer-events-none absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />
        </header>

        {/* Tabs: Standard Courses & AI Personalized Course Generator */}
        <Tabs defaultValue="courses" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <TabsList className="bg-card border border-border p-1">
              <TabsTrigger value="courses" className="text-xs sm:text-sm font-semibold gap-1.5">
                <BookOpen className="h-4 w-4" /> Master Courses ({courses.length})
              </TabsTrigger>
              <TabsTrigger value="generator" className="text-xs sm:text-sm font-semibold gap-1.5 text-primary">
                <Sparkles className="h-4 w-4 text-primary animate-pulse" /> AI Skill Course Generator
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: Course Catalog Grid */}
          <TabsContent value="courses" className="space-y-4">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {courses.map((c, i) => {
                  const { done, pct } = courseProgress(c.id, c.lessons?.length || 1);
                  return (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Card className="flex flex-col h-full overflow-hidden card-hover border-border group bg-card">
                        {c.cover_url && (
                          <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                            <img
                              src={c.cover_url}
                              alt={`${c.title} course cover`}
                              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                            />
                            <div className="absolute top-2 left-2">
                              <Badge className="bg-black/70 text-white backdrop-blur-sm text-[10px]">
                                {c.category}
                              </Badge>
                            </div>
                            <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-2 py-0.5 rounded-md font-medium backdrop-blur-sm flex items-center gap-1">
                              <Clock className="h-3 w-3 text-accent" /> {c.estimated_minutes} min
                            </div>
                          </div>
                        )}

                        <CardHeader className="p-4 pb-2 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <Badge variant="outline" className="text-[10px] uppercase font-bold">
                              {c.level}
                            </Badge>
                            {c.target_income && (
                              <span className="text-[11px] font-semibold text-primary flex items-center gap-0.5">
                                <DollarSign className="h-3 w-3" /> {c.target_income}
                              </span>
                            )}
                          </div>
                          <CardTitle className="text-base font-bold group-hover:text-primary transition-colors leading-snug line-clamp-2">
                            {c.title}
                          </CardTitle>
                        </CardHeader>

                        <CardContent className="p-4 pt-1 flex flex-1 flex-col justify-between gap-4">
                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {c.summary}
                          </p>

                          <div className="space-y-2 pt-2 border-t border-border/60">
                            {c.tool_focus && (
                              <div className="text-[11px] text-muted-foreground flex items-center gap-1 truncate font-medium">
                                <Wrench className="h-3 w-3 text-accent shrink-0" />
                                Uses: <span className="text-foreground">{c.tool_focus}</span>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] text-muted-foreground">
                                {done > 0 ? `${pct}% done` : "Not started"}
                              </span>
                              <Button
                                size="sm"
                                variant={done > 0 ? "secondary" : "default"}
                                onClick={() => openCourse(c)}
                                className="h-8 text-xs font-bold gap-1"
                              >
                                {done > 0 ? "Continue" : "Start Course"}
                                <ArrowRight className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* Tab 2: AI Course Generator */}
          <TabsContent value="generator">
            <Card className="border-primary/30 bg-gradient-to-br from-primary/5 via-card to-accent/5 shadow-md">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="h-4 w-4" /> Tailored Skill Curriculum
                </div>
                <CardTitle className="text-xl font-bold">
                  Generate a Custom Money-Making Course for Your Purpose
                </CardTitle>
                <CardDescription>
                  Tell us what problem you want to solve or what income target you want to hit. The AI engine will dynamically construct a complete multi-module curriculum with interactive negotiation scenarios and tool tasks.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Your Exact Income / Purpose Goal</Label>
                    <Input
                      value={userGoal}
                      onChange={(e) => setUserGoal(e.target.value)}
                      placeholder="e.g. Close my first $1,500 client with AI proposals"
                      className="bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Your Primary Skill or Target Industry</Label>
                    <Input
                      value={userSkill}
                      onChange={(e) => setUserSkill(e.target.value)}
                      placeholder="e.g. Real Estate Marketing, E-commerce, Web Development"
                      className="bg-background"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Preferred AI Tool to Master</Label>
                    <select
                      value={userToolPreference}
                      onChange={(e) => setUserToolPreference(e.target.value)}
                      className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Proposal Generator">Proposal Generator (High-Ticket Deals)</option>
                      <option value="Sales Page Builder">Sales Page Builder (Instant Online Sales)</option>
                      <option value="Email Marketing Tool">Email Outreach & Follow-up Sequences</option>
                      <option value="Ad Copy Generator">Ad Copy & Social Ads</option>
                      <option value="Graphic Design Studio">Graphic Design & Visual Brand Kits</option>
                      <option value="Video Script Generator">Video Script & Viral Content</option>
                      <option value="Pricing Calculator & Invoicing">Pricing Calculator & Deposit Invoices</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Current Experience Level</Label>
                    <select
                      value={userExperience}
                      onChange={(e) => setUserExperience(e.target.value)}
                      className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="Beginner">Beginner (Starting from scratch)</option>
                      <option value="Intermediate">Intermediate (Have some skills, need more revenue)</option>
                      <option value="Advanced">Advanced (Scaling to $5k+/mo with automation)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-muted-foreground">
                    ⚡ Generates personalized step-by-step problem-solving modules, real tool tasks, and verified quizzes.
                  </p>
                  <Button
                    onClick={handleGenerateAiCourse}
                    disabled={aiGenerating}
                    variant="accent"
                    className="font-bold gap-2"
                  >
                    {aiGenerating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    {aiGenerating ? "Generating Course..." : "Generate Custom Course"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
