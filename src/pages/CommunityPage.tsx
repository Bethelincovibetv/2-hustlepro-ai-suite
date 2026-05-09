import { notifyOutOfCredits } from "@/lib/credits";
import { useState, useEffect, useCallback } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare, Heart, Flame, ThumbsUp, Send, Trash2,
  Youtube, Share2, Coins, Pin, ChevronDown, ChevronUp, Users, Image as ImageIcon, X as XIcon
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import communityBg from "@/assets/community-bg.jpg";
import ChallengesPanel from "@/components/community/ChallengesPanel";
import Leaderboard from "@/components/community/Leaderboard";

interface Post {
  id: string;
  user_id: string;
  content: string;
  youtube_url: string | null;
  image_url?: string | null;
  post_type: string;
  likes_count: number;
  tips_received: number;
  is_pinned: boolean;
  created_at: string;
  profile?: { display_name: string | null; avatar_url: string | null };
  comments_count?: number;
  user_reaction?: string | null;
}

interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profile?: { display_name: string | null; avatar_url: string | null };
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match?.[1] || null;
}

function TimeAgo({ date }: { date: string }) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return <span>just now</span>;
  if (mins < 60) return <span>{mins}m ago</span>;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return <span>{hrs}h ago</span>;
  const days = Math.floor(hrs / 24);
  return <span>{days}d ago</span>;
}

export default function CommunityPage() {
  const { user, credits, refreshCredits, isAdmin } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [newPost, setNewPost] = useState("");
  const [newYoutube, setNewYoutube] = useState("");
  const [newImage, setNewImage] = useState<File | null>(null);
  const [newImagePreview, setNewImagePreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [tipAmounts, setTipAmounts] = useState<Record<string, string>>({});
  const [tipDialogPost, setTipDialogPost] = useState<Post | null>(null);

  const fetchPosts = useCallback(async () => {
    const { data: postsData } = await supabase
      .from("community_posts")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50);

    if (!postsData) return;

    // Fetch profiles for all post authors
    const userIds = [...new Set(postsData.map((p: any) => p.user_id))];
    const { data: profiles } = await supabase.from("profiles").select("user_id, display_name, avatar_url").in("user_id", userIds);

    // Fetch comment counts
    const postIds = postsData.map((p: any) => p.id);
    const { data: commentCounts } = await supabase
      .from("community_comments")
      .select("post_id")
      .in("post_id", postIds);

    // Fetch user reactions
    let userReactions: any[] = [];
    if (user) {
      const { data: reactions } = await supabase
        .from("community_reactions")
        .select("post_id, reaction_type")
        .eq("user_id", user.id)
        .in("post_id", postIds);
      userReactions = reactions || [];
    }

    const countMap: Record<string, number> = {};
    (commentCounts || []).forEach((c: any) => {
      countMap[c.post_id] = (countMap[c.post_id] || 0) + 1;
    });

    const profileMap = new Map((profiles || []).map((p: any) => [p.user_id, p]));
    const reactionMap = new Map(userReactions.map((r: any) => [r.post_id, r.reaction_type]));

    setPosts(postsData.map((p: any) => ({
      ...p,
      profile: profileMap.get(p.user_id) || { display_name: "User", avatar_url: null },
      comments_count: countMap[p.id] || 0,
      user_reaction: reactionMap.get(p.id) || null,
    })));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchPosts();

    const channel = supabase
      .channel("community-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "community_posts" }, () => fetchPosts())
      .on("postgres_changes", { event: "*", schema: "public", table: "community_comments" }, () => fetchPosts())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchPosts]);

  const handlePost = async () => {
    if (!user) return toast.error("Please sign in");
    if (!newPost.trim() && !newImage) return toast.error("Write something or attach an image!");
    setPosting(true);

    let image_url: string | null = null;
    if (newImage) {
      setUploading(true);
      const ext = newImage.name.split(".").pop() || "jpg";
      const path = `community/${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("app-uploads").upload(path, newImage, { contentType: newImage.type, upsert: true });
      if (!upErr) image_url = supabase.storage.from("app-uploads").getPublicUrl(path).data.publicUrl;
      setUploading(false);
    }

    const postType = newYoutube ? "youtube" : (image_url ? "image" : "text");
    const { error } = await supabase.from("community_posts").insert({
      user_id: user.id,
      content: newPost.trim() || "",
      youtube_url: newYoutube || null,
      image_url,
      post_type: postType,
    } as any);

    if (error) toast.error("Failed to post");
    else {
      setNewPost("");
      setNewYoutube("");
      setNewImage(null);
      setNewImagePreview("");
      toast.success("Posted!");
    }
    setPosting(false);
  };

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast.error("Image must be under 5MB"); return; }
    setNewImage(f);
    const reader = new FileReader();
    reader.onload = (ev) => setNewImagePreview(ev.target?.result as string);
    reader.readAsDataURL(f);
  };

  const handleReaction = async (postId: string, currentReaction: string | null) => {
    if (!user) return toast.error("Please sign in");
    if (currentReaction) {
      await supabase.from("community_reactions").delete().eq("post_id", postId).eq("user_id", user.id);
      // Decrement
      const post = posts.find(p => p.id === postId);
      if (post) {
        await supabase.from("community_posts").update({ likes_count: Math.max(0, post.likes_count - 1) } as any).eq("id", postId);
      }
    } else {
      await supabase.from("community_reactions").insert({ post_id: postId, user_id: user.id, reaction_type: "like" } as any);
      const post = posts.find(p => p.id === postId);
      if (post) {
        await supabase.from("community_posts").update({ likes_count: post.likes_count + 1 } as any).eq("id", postId);
      }
    }
    fetchPosts();
  };

  const handleTip = async (post: Post) => {
    if (!user) return toast.error("Please sign in");
    const amount = parseInt(tipAmounts[post.id] || "1");
    if (isNaN(amount) || amount < 1) return toast.error("Enter a valid amount");
    if (credits < amount) return notifyOutOfCredits("send a tip");
    if (post.user_id === user.id) return toast.error("Can't tip yourself");

    // Deduct from tipper
    const { error: deductErr } = await supabase.from("credit_wallets")
      .update({ balance: credits - amount }).eq("user_id", user.id);
    if (deductErr) return toast.error("Failed");

    // Add to receiver
    const { data: receiverWallet } = await supabase.from("credit_wallets")
      .select("balance").eq("user_id", post.user_id).single();
    if (receiverWallet) {
      await supabase.from("credit_wallets").update({ balance: receiverWallet.balance + amount }).eq("user_id", post.user_id);
    }

    // Record tip
    await supabase.from("community_tips").insert({
      post_id: post.id, tipper_id: user.id, receiver_id: post.user_id, amount,
    } as any);

    // Update post tips
    await supabase.from("community_posts").update({ tips_received: post.tips_received + amount } as any).eq("id", post.id);

    await refreshCredits();
    setTipDialogPost(null);
    setTipAmounts(prev => ({ ...prev, [post.id]: "" }));
    toast.success(`Tipped ${amount} credit${amount > 1 ? "s" : ""}!`);
    fetchPosts();
  };

  const toggleComments = async (postId: string) => {
    const next = new Set(expandedComments);
    if (next.has(postId)) {
      next.delete(postId);
    } else {
      next.add(postId);
      if (!comments[postId]) {
        const { data } = await supabase.from("community_comments")
          .select("*").eq("post_id", postId).order("created_at");
        if (data) {
          const uids = [...new Set(data.map((c: any) => c.user_id))];
          const { data: profs } = await supabase.from("profiles").select("user_id, display_name, avatar_url").in("user_id", uids);
          const profMap = new Map((profs || []).map((p: any) => [p.user_id, p]));
          setComments(prev => ({
            ...prev,
            [postId]: data.map((c: any) => ({ ...c, profile: profMap.get(c.user_id) || { display_name: "User", avatar_url: null } })),
          }));
        }
      }
    }
    setExpandedComments(next);
  };

  const addComment = async (postId: string) => {
    if (!user) return toast.error("Please sign in");
    const text = commentInputs[postId]?.trim();
    if (!text) return;
    await supabase.from("community_comments").insert({ post_id: postId, user_id: user.id, content: text } as any);
    setCommentInputs(prev => ({ ...prev, [postId]: "" }));
    // Refresh comments
    const { data } = await supabase.from("community_comments").select("*").eq("post_id", postId).order("created_at");
    if (data) {
      const uids = [...new Set(data.map((c: any) => c.user_id))];
      const { data: profs } = await supabase.from("profiles").select("user_id, display_name, avatar_url").in("user_id", uids);
      const profMap = new Map((profs || []).map((p: any) => [p.user_id, p]));
      setComments(prev => ({
        ...prev,
        [postId]: data.map((c: any) => ({ ...c, profile: profMap.get(c.user_id) || { display_name: "User", avatar_url: null } })),
      }));
    }
  };

  const deletePost = async (postId: string) => {
    await supabase.from("community_posts").delete().eq("id", postId);
    fetchPosts();
    toast.success("Post deleted");
  };

  const deleteComment = async (commentId: string, postId: string) => {
    await supabase.from("community_comments").delete().eq("id", commentId);
    setComments(prev => ({ ...prev, [postId]: (prev[postId] || []).filter(c => c.id !== commentId) }));
  };

  const pinPost = async (postId: string, pinned: boolean) => {
    await supabase.from("community_posts").update({ is_pinned: !pinned } as any).eq("id", postId);
    fetchPosts();
    toast.success(pinned ? "Unpinned" : "Pinned");
  };

  const sharePost = (post: Post) => {
    const url = `${window.location.origin}/community`;
    navigator.clipboard.writeText(`${post.content.slice(0, 100)}... — ${url}`);
    toast.success("Link copied!");
  };

  return (
    <AppLayout>
      {/* Hero Banner */}
      <div className="relative h-48 md:h-56 overflow-hidden">
        <img src={communityBg} alt="AI Community" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute bottom-4 left-0 right-0 text-center">
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">AI Community</h1>
          <p className="text-sm text-muted-foreground mt-1">Share tools, updates & collaborate</p>
        </div>
      </div>

      <div className="container py-6 max-w-2xl">
        <ChallengesPanel />
        <Leaderboard />

        {/* Create Post */}
        {user && (
          <Card className="mb-6">
            <CardContent className="py-4 space-y-3">
              <Textarea
                placeholder="Share AI tools, updates, or tips with the community..."
                value={newPost}
                onChange={e => setNewPost(e.target.value)}
                rows={3}
                className="resize-none"
              />
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Youtube className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="YouTube URL (optional)"
                    className="pl-9"
                    value={newYoutube}
                    onChange={e => setNewYoutube(e.target.value)}
                  />
                </div>
                <label className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-input hover:bg-muted transition" title="Add image">
                  <ImageIcon className="h-4 w-4" />
                  <input type="file" accept="image/*" className="hidden" onChange={onPickImage} />
                </label>
                <Button onClick={handlePost} disabled={posting || uploading} size="sm">
                  <Send className="h-4 w-4 mr-1" /> {uploading ? "Uploading…" : "Post"}
                </Button>
              </div>
              {newImagePreview && (
                <div className="relative inline-block">
                  <img src={newImagePreview} alt="preview" className="max-h-48 rounded-lg border border-border" />
                  <button onClick={() => { setNewImage(null); setNewImagePreview(""); }} className="absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 hover:bg-black">
                    <XIcon className="h-3 w-3" />
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Posts Feed */}
        {loading ? (
          <p className="text-center text-muted-foreground py-8">Loading posts...</p>
        ) : posts.length === 0 ? (
          <Card><CardContent className="py-12 text-center text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No posts yet</p>
            <p className="text-sm">Be the first to share something!</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {posts.map((post, i) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className={post.is_pinned ? "border-primary/40 bg-primary/5" : ""}>
                    <CardContent className="py-4">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary">
                            {post.profile?.avatar_url ? (
                              <img src={post.profile.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                              (post.profile?.display_name || "U")[0].toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{post.profile?.display_name || "User"}</p>
                            <p className="text-xs text-muted-foreground"><TimeAgo date={post.created_at} /></p>
                          </div>
                          {post.is_pinned && <Badge variant="secondary" className="text-xs ml-2"><Pin className="h-3 w-3 mr-1" />Pinned</Badge>}
                        </div>
                        <div className="flex items-center gap-1">
                          {(user?.id === post.user_id || isAdmin) && (
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => deletePost(post.id)}>
                              <Trash2 className="h-3 w-3 text-muted-foreground" />
                            </Button>
                          )}
                          {isAdmin && (
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => pinPost(post.id, post.is_pinned)}>
                              <Pin className={`h-3 w-3 ${post.is_pinned ? "text-primary" : "text-muted-foreground"}`} />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Content */}
                      <p className="text-sm whitespace-pre-wrap mb-3">{post.content}</p>

                      {/* Image */}
                      {post.image_url && (
                        <a href={post.image_url} target="_blank" rel="noopener noreferrer" className="block mb-3 rounded-lg overflow-hidden border border-border">
                          <img src={post.image_url} alt="Post image" loading="lazy" className="w-full max-h-96 object-cover" />
                        </a>
                      )}

                      {/* YouTube Embed */}
                      {post.youtube_url && extractYouTubeId(post.youtube_url) && (
                        <div className="mb-3 rounded-lg overflow-hidden aspect-video">
                          <iframe
                            src={`https://www.youtube.com/embed/${extractYouTubeId(post.youtube_url)}`}
                            title="YouTube video"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="w-full h-full"
                          />
                        </div>
                      )}

                      {/* Tips badge */}
                      {post.tips_received > 0 && (
                        <div className="mb-2">
                          <Badge variant="secondary" className="text-xs"><Coins className="h-3 w-3 mr-1" />{post.tips_received} tips received</Badge>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-1 border-t border-border pt-2 mt-2">
                        <Button
                          size="sm" variant="ghost"
                          className={`h-8 text-xs ${post.user_reaction ? "text-primary" : "text-muted-foreground"}`}
                          onClick={() => handleReaction(post.id, post.user_reaction || null)}
                        >
                          <ThumbsUp className="h-3.5 w-3.5 mr-1" />
                          {post.likes_count > 0 && post.likes_count}
                        </Button>

                        <Button size="sm" variant="ghost" className="h-8 text-xs text-muted-foreground" onClick={() => toggleComments(post.id)}>
                          <MessageSquare className="h-3.5 w-3.5 mr-1" />
                          {(post.comments_count || 0) > 0 && post.comments_count}
                          {expandedComments.has(post.id) ? <ChevronUp className="h-3 w-3 ml-1" /> : <ChevronDown className="h-3 w-3 ml-1" />}
                        </Button>

                        {user && post.user_id !== user.id && (
                          <Dialog open={tipDialogPost?.id === post.id} onOpenChange={(open) => !open && setTipDialogPost(null)}>
                            <DialogTrigger asChild>
                              <Button size="sm" variant="ghost" className="h-8 text-xs text-accent" onClick={() => setTipDialogPost(post)}>
                                <Coins className="h-3.5 w-3.5 mr-1" /> Tip
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-sm">
                              <DialogHeader><DialogTitle>Tip {post.profile?.display_name || "User"}</DialogTitle></DialogHeader>
                              <div className="space-y-3 mt-2">
                                <p className="text-sm text-muted-foreground">Send credits from your wallet as a tip.</p>
                                <p className="text-sm">Your balance: <strong>{credits}</strong> credits</p>
                                <Input
                                  type="number" min="1" placeholder="Amount"
                                  value={tipAmounts[post.id] || ""}
                                  onChange={e => setTipAmounts(prev => ({ ...prev, [post.id]: e.target.value }))}
                                />
                                <Button className="w-full" onClick={() => handleTip(post)}>
                                  <Coins className="h-4 w-4 mr-1" /> Send Tip
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        )}

                        <Button size="sm" variant="ghost" className="h-8 text-xs text-muted-foreground ml-auto" onClick={() => sharePost(post)}>
                          <Share2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      {/* Comments Section */}
                      {expandedComments.has(post.id) && (
                        <div className="mt-3 space-y-2">
                          {(comments[post.id] || []).map(comment => (
                            <div key={comment.id} className="flex items-start gap-2 bg-muted/50 rounded-lg p-2">
                              <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                                {(comment.profile?.display_name || "U")[0].toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold">{comment.profile?.display_name || "User"}</span>
                                  <span className="text-xs text-muted-foreground"><TimeAgo date={comment.created_at} /></span>
                                </div>
                                <p className="text-xs mt-0.5">{comment.content}</p>
                              </div>
                              {(user?.id === comment.user_id || isAdmin) && (
                                <Button size="sm" variant="ghost" className="h-6 w-6 p-0 shrink-0" onClick={() => deleteComment(comment.id, post.id)}>
                                  <Trash2 className="h-3 w-3 text-muted-foreground" />
                                </Button>
                              )}
                            </div>
                          ))}
                          {user && (
                            <div className="flex gap-2">
                              <Input
                                placeholder="Write a comment..."
                                className="text-xs h-8"
                                value={commentInputs[post.id] || ""}
                                onChange={e => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                                onKeyDown={e => e.key === "Enter" && addComment(post.id)}
                              />
                              <Button size="sm" className="h-8" onClick={() => addComment(post.id)}>
                                <Send className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
