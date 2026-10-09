import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  MessageCircle,
  ShieldCheck,
  Star,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Eye,
  Sparkles,
  Calendar,
  Globe,
  Share2,
  Layers,
} from "lucide-react";

export interface DirectoryListingData {
  id: string;
  business_name: string;
  category: string;
  description?: string | null;
  location?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  contact_whatsapp?: string | null;
  image_url?: string | null;
  gallery_images?: string[] | null;
  is_active: boolean;
  is_approved: boolean;
  is_featured?: boolean;
  slug?: string | null;
  created_at?: string;
  user_id?: string;
  owner_name?: string;
}

interface DirectoryPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listing: DirectoryListingData | null;
  onToggleActive?: (id: string, currentlyActive: boolean) => void;
  onToggleApprove?: (id: string, currentlyApproved: boolean) => void;
  onToggleFeatured?: (id: string, currentlyFeatured: boolean) => void;
}

export default function DirectoryPreviewModal({
  open,
  onOpenChange,
  listing,
  onToggleActive,
  onToggleApprove,
  onToggleFeatured,
}: DirectoryPreviewModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  if (!listing) return null;

  const images = [
    ...(listing.image_url ? [listing.image_url] : []),
    ...(listing.gallery_images || []),
  ].filter(Boolean);

  const displayImages = images.length > 0 ? Array.from(new Set(images)) : [
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=60"
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl p-0 gap-0 border-border bg-background">
        <DialogHeader className="p-4 sm:p-6 pb-3 border-b border-border/60 bg-muted/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/30">
                <Eye className="h-3 w-3 mr-1" /> Directory Listing Preview
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {listing.category || "General Business"}
              </Badge>
              {listing.is_featured && (
                <Badge className="bg-amber-500 text-black text-xs font-bold gap-1">
                  <Star className="h-3 w-3 fill-black" /> Featured
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant={listing.is_approved ? "default" : "outline"} className="text-xs">
                {listing.is_approved ? "Approved" : "Pending Approval"}
              </Badge>
              <Badge variant={listing.is_active ? "secondary" : "destructive"} className="text-xs">
                {listing.is_active ? "Active" : "Deactivated"}
              </Badge>
            </div>
          </div>

          <DialogTitle className="text-xl sm:text-2xl font-display font-bold mt-2 text-foreground flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary shrink-0" />
            <span>{listing.business_name}</span>
          </DialogTitle>

          {listing.location && (
            <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <MapPin className="h-3.5 w-3.5 text-accent shrink-0" />
              <span>{listing.location}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="p-4 sm:p-6 space-y-6">
          {/* Banner & Gallery Showcase */}
          <div className="space-y-2">
            <div className="relative aspect-[21/9] sm:aspect-[2/1] w-full overflow-hidden rounded-2xl border border-border bg-black/70 shadow-md">
              <img
                src={displayImages[activeImageIndex] || displayImages[0]}
                alt={listing.business_name}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-xs text-white backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5 text-green-400" /> Verified Listing
              </div>
            </div>

            {displayImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {displayImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImageIndex(i)}
                    className={`relative h-14 w-20 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                      activeImageIndex === i ? "border-primary shadow-md" : "border-border/60 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contact Action Bar (Customer View) */}
          <div className="rounded-2xl border border-border/80 bg-gradient-to-br from-card via-card to-primary/5 p-4 shadow-sm">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 block">
              Direct Contact & Customer Inquiries
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {listing.contact_whatsapp ? (
                <Button size="sm" variant="default" className="w-full bg-green-600 hover:bg-green-700 text-white font-bold gap-2" asChild>
                  <a href={`https://wa.me/${listing.contact_whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    <span>Chat WhatsApp</span>
                  </a>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled className="w-full text-xs">
                  <MessageCircle className="h-4 w-4 mr-1 text-muted-foreground" /> No WhatsApp
                </Button>
              )}

              {listing.contact_phone ? (
                <Button size="sm" variant="secondary" className="w-full font-bold gap-2" asChild>
                  <a href={`tel:${listing.contact_phone}`}>
                    <Phone className="h-4 w-4" />
                    <span>Call Phone</span>
                  </a>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled className="w-full text-xs">
                  <Phone className="h-4 w-4 mr-1 text-muted-foreground" /> No Phone
                </Button>
              )}

              {listing.contact_email ? (
                <Button size="sm" variant="outline" className="w-full font-bold gap-2" asChild>
                  <a href={`mailto:${listing.contact_email}`}>
                    <Mail className="h-4 w-4" />
                    <span>Send Email</span>
                  </a>
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled className="w-full text-xs">
                  <Mail className="h-4 w-4 mr-1 text-muted-foreground" /> No Email
                </Button>
              )}
            </div>
          </div>

          {/* Business Bio / Description */}
          <div className="space-y-2">
            <h3 className="text-base font-bold font-display">About This Service</h3>
            <div className="rounded-xl border border-border/80 bg-muted/30 p-4">
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {listing.description || "No public description provided for this directory listing."}
              </p>
            </div>
          </div>

          {/* Metadata & Admin Quick Actions */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span><strong>Owner ID / Name:</strong> {listing.owner_name || listing.user_id?.slice(0, 8) || "N/A"}</span>
              {listing.slug && <span><strong>Slug URL:</strong> <code>/businesses/{listing.slug}</code></span>}
            </div>

            <div className="border-t border-border/70 pt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-foreground">Admin Directory Controls:</span>
              <div className="flex flex-wrap items-center gap-2">
                {onToggleActive && (
                  <Button
                    size="sm"
                    variant={listing.is_active ? "destructive" : "default"}
                    onClick={() => onToggleActive(listing.id, listing.is_active)}
                    className="h-8 text-xs font-bold"
                  >
                    {listing.is_active ? "Deactivate Service" : "Activate Service"}
                  </Button>
                )}

                {onToggleApprove && (
                  <Button
                    size="sm"
                    variant={listing.is_approved ? "outline" : "hero"}
                    onClick={() => onToggleApprove(listing.id, listing.is_approved)}
                    className="h-8 text-xs font-bold"
                  >
                    {listing.is_approved ? "Revoke Approval" : "Approve Listing"}
                  </Button>
                )}

                {onToggleFeatured && (
                  <Button
                    size="sm"
                    variant={listing.is_featured ? "secondary" : "outline"}
                    onClick={() => onToggleFeatured(listing.id, !!listing.is_featured)}
                    className="h-8 text-xs font-bold"
                  >
                    <Star className={`h-3.5 w-3.5 mr-1 ${listing.is_featured ? "text-amber-500 fill-amber-500" : ""}`} />
                    {listing.is_featured ? "Unfeature" : "Feature on Directory"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
