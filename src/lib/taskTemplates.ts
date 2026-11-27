export type TaskTemplate = {
  title: string;
  description: string;
  cta_label: string;
  cta_link: string;
};

const t = (title: string, description: string, cta_label: string, cta_link: string): TaskTemplate => ({
  title, description, cta_label, cta_link,
});

const templates: Record<string, TaskTemplate[]> = {
  "Get Clients": [
    t("Send 15 outreach DMs", "Message warm leads on your preferred platform with a short value pitch.", "Generate Message", "/tools/email"),
    t("Write 1 client proposal", "Pick your strongest lead and send a tailored proposal today.", "Open Proposal Tool", "/tools/proposal"),
    t("Post 1 case study or win", "Build social proof. Share a result or testimonial.", "Generate Caption", "/tools/captions"),
    t("Follow up with 5 old leads", "Re-engage contacts who went cold. One message each.", "Draft Follow-up", "/tools/email"),
    t("Share your services in a community", "Drop a value comment in 1 group, then mention what you do.", "Open Community", "/community"),
  ],
  "Sell a Product": [
    t("List or refresh your product", "Make sure your offer is visible in the marketplace.", "Manage Offer", "/store/manage"),
    t("Build or polish your sales page", "Use the AI builder to create a high-converting page.", "Open Builder", "/tools/sales-page"),
    t("Write 3 ad variations", "Test different angles. Best one wins more sales.", "Generate Ads", "/tools/ad-copy"),
    t("Send your sales page to 10 prospects", "Direct traffic to your offer today.", "Open Email Tool", "/tools/email"),
    t("Post 1 product teaser", "Build curiosity. Include the link.", "Generate Caption", "/tools/captions"),
  ],
  "Promote My Business": [
    t("Launch 1 ad campaign", "Set a budget. Push your best offer to the network.", "Create Ad", "/ads/create"),
    t("Update your business website", "Make sure photos, contact, and services are sharp.", "Open Website", "/my-website"),
    t("Generate 3 social captions", "Pre-load this week's content.", "Generate Captions", "/tools/captions"),
    t("Build a Linktree", "One link for your bio with everything in it.", "Open Linktree", "/tools/linktree"),
    t("Engage 10 accounts in your niche", "Comment, like, and DM. Visibility builds reach.", "Open Community", "/community"),
  ],
  "Test a Business Idea": [
    t("Research your idea with AI", "Validate demand and competition fast.", "Open Tool", "/tools/business-ideas"),
    t("Write a 1-page pitch", "Distill your idea into a proposal you can show people.", "Open Proposal Tool", "/tools/proposal"),
    t("Build a landing page", "Create a simple sales page to capture interest.", "Open Builder", "/tools/sales-page"),
    t("Show it to 10 people", "Get real feedback before building more.", "Draft Outreach", "/tools/email"),
    t("Post about it in the community", "Get reactions from real hustlers.", "Open Community", "/community"),
  ],
};

export function getRuleTasks(goalType: string | undefined): TaskTemplate[] {
  if (!goalType) return templates["Get Clients"];
  return templates[goalType] || templates["Get Clients"];
}

export const GOAL_TYPES = ["Get Clients", "Sell a Product", "Promote My Business", "Test a Business Idea"] as const;
export const PLATFORMS = ["WhatsApp", "Instagram", "Twitter/X", "TikTok", "Facebook", "LinkedIn", "Email"] as const;