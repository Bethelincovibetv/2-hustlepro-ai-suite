import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { GraduationCap, Clock, ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Helmet } from "react-helmet-async";

type Course = {
  id: string; slug: string; title: string; summary: string; level: string;
  category: string; cover_url: string | null; estimated_minutes: number;
};
type Lesson = {
  id: string; course_id: string; title: string; body: string;
  video_url: string | null; assignment: string | null; quiz: any; sort_order: number;
};
type Progress = { id: string; course_id: string; lesson_id: string | null; completed: boolean; quiz_score: number | null };

export default function AcademyPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [active, setActive] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadProgress = async () => {
    if (!user) return;
    const { data } = await supabase.from("academy_progress").select("*").eq("user_id", user.id);
    setProgress((data || []) as Progress[]);
  };

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("academy_courses").select("*").eq("is_active", true).order("sort_order");
      setCourses((data || []) as Course[]);
      await loadProgress();
      setLoading(false);
    })();
  }, [user]);

  const openCourse = async (course: Course) => {
    setActive(course);
    setLessonIndex(0);
    setAnswers({});
    const { data } = await supabase.from("academy_lessons").select("*").eq("course_id", course.id).order("sort_order");
    setLessons((data || []) as Lesson[]);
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
    if (!user || !lesson || !active) { toast.error("Sign in to track your progress"); return; }
    let score: number | null = null;
    if (quiz.length) {
      const correct = quiz.filter((q, i) => answers[i] === q.answer).length;
      score = Math.round((correct / quiz.length) * 100);
      if (score < 100) {
        toast.error("Check your answers — every question must be right to complete the lesson.");
        return;
      }
    }
    setBusy(true);
    const { error } = await supabase.from("academy_progress").insert({
      user_id: user.id, course_id: active.id, lesson_id: lesson.id,
      completed: true, quiz_score: score, completed_at: new Date().toISOString(),
    });
    setBusy(false);
    if (error) { toast.error("Could not save your progress"); return; }
    toast.success("Lesson complete");
    await loadProgress();
    if (lessonIndex < lessons.length - 1) setLessonIndex(lessonIndex + 1);
  };

  if (active) {
    const { pct } = courseProgress(active.id, lessons.length);
    return (
      <AppLayout>
        <Helmet><title>{active.title} | HustlePro Academy</title></Helmet>
        <div className="space-y-4">
          <Button variant="ghost" size="sm" onClick={() => setActive(null)}>
            <ArrowLeft className="mr-1.5 h-4 w-4" /> All courses
          </Button>
          <header className="rounded-2xl border bg-card p-5">
            <h1 className="font-display text-xl font-bold">{active.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{active.summary}</p>
            <Progress value={pct} className="mt-3 h-2" />
          </header>

          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <aside className="space-y-1 rounded-2xl border bg-card p-2">
              {lessons.map((l, i) => {
                const done = !!progress.find((p) => p.lesson_id === l.id && p.completed);
                return (
                  <button
                    key={l.id}
                    onClick={() => { setLessonIndex(i); setAnswers({}); }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm ${
                      i === lessonIndex ? "bg-primary/10 text-primary" : "hover:bg-muted"
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" /> : <span className="h-4 w-4 shrink-0 rounded-full border" />}
                    <span className="truncate">{l.title}</span>
                  </button>
                );
              })}
            </aside>

            <Card>
              {lesson ? (
                <>
                  <CardHeader><CardTitle className="text-base">{lesson.title}</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {lesson.video_url && (
                      <div className="aspect-video overflow-hidden rounded-xl border">
                        <iframe src={lesson.video_url} title={lesson.title} className="h-full w-full" allowFullScreen />
                      </div>
                    )}
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{lesson.body}</p>
                    {lesson.assignment && (
                      <div className="rounded-xl border border-accent/40 bg-accent/10 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Assignment</p>
                        <p className="mt-1 text-sm">{lesson.assignment}</p>
                      </div>
                    )}
                    {quiz.length > 0 && (
                      <div className="space-y-4">
                        <p className="text-sm font-semibold">Quick check</p>
                        {quiz.map((q: any, qi: number) => (
                          <div key={qi} className="space-y-2">
                            <p className="text-sm">{q.q}</p>
                            <div className="space-y-1.5">
                              {(q.options || []).map((opt: string, oi: number) => (
                                <button
                                  key={oi}
                                  onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))}
                                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                                    answers[qi] === oi ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"
                                  }`}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Button onClick={completeLesson} disabled={busy || lessonDone}>
                        {lessonDone ? "Completed" : quiz.length ? "Submit & complete" : "Mark complete"}
                      </Button>
                      {lessonIndex < lessons.length - 1 && (
                        <Button variant="outline" onClick={() => { setLessonIndex(lessonIndex + 1); setAnswers({}); }}>Next lesson</Button>
                      )}
                    </div>
                  </CardContent>
                </>
              ) : (
                <CardContent className="py-10 text-center text-sm text-muted-foreground">No lessons in this course yet.</CardContent>
              )}
            </Card>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Helmet>
        <title>AI Learning Academy | HustlePro AI</title>
        <meta name="description" content="Short, practical courses that teach you how to sell, run ads and build digital income with AI." />
      </Helmet>
      <div className="space-y-6">
        <header className="rounded-2xl border bg-gradient-to-br from-accent/10 to-primary/10 p-5">
          <div className="flex items-center gap-2 text-accent">
            <GraduationCap className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Academy</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold">Learn the skills that pay</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Short lessons with real assignments. Finish a lesson, apply it the same day.
          </p>
        </header>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const { done } = courseProgress(c.id);
              return (
                <Card key={c.id} className="flex flex-col overflow-hidden">
                  {c.cover_url && <img src={c.cover_url} alt={`${c.title} course cover`} className="h-32 w-full object-cover" loading="lazy" />}
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="capitalize">{c.level}</Badge>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> {c.estimated_minutes} min
                      </span>
                    </div>
                    <CardTitle className="mt-2 text-base">{c.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-3">
                    <p className="text-sm text-muted-foreground">{c.summary}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{done} lesson{done === 1 ? "" : "s"} done</span>
                      <Button size="sm" onClick={() => openCourse(c)}>{done ? "Continue" : "Start course"}</Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
