import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action } = await req.json();
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    if (action === "setup-admin") {
      // Check if admin already exists
      const { data: existingUsers } = await supabase.auth.admin.listUsers();
      const adminUser = existingUsers?.users?.find(u => u.email === "bethelgoodgift3@gmail.com");
      
      if (adminUser) {
        // Just ensure admin role exists
        const { data: existingRole } = await supabase
          .from("user_roles")
          .select("*")
          .eq("user_id", adminUser.id)
          .eq("role", "admin")
          .single();

        if (!existingRole) {
          await supabase.from("user_roles").insert({ user_id: adminUser.id, role: "admin" });
        }

        // Set up as vendor too
        const { data: existingVendor } = await supabase
          .from("credit_vendors")
          .select("*")
          .eq("user_id", adminUser.id)
          .single();

        if (!existingVendor) {
          await supabase.from("credit_vendors").insert({
            user_id: adminUser.id,
            vendor_name: "Bethel (Admin)",
            approved: true,
            is_active: true,
            rating: 5.0,
            response_time: "< 5 min",
          });
        }

        // Give admin lots of credits
        await supabase.from("credit_wallets").update({ balance: 9999 }).eq("user_id", adminUser.id);

        return new Response(JSON.stringify({ success: true, message: "Admin role assigned" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Create the admin user
      const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
        email: "bethelgoodgift3@gmail.com",
        password: "Bethel1234",
        email_confirm: true,
        user_metadata: { display_name: "Bethel" },
      });

      if (createError) {
        return new Response(JSON.stringify({ error: createError.message }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Assign admin role
      await supabase.from("user_roles").insert({ user_id: newUser.user.id, role: "admin" });

      // Set up as vendor
      await supabase.from("credit_vendors").insert({
        user_id: newUser.user.id,
        vendor_name: "Bethel (Admin)",
        approved: true,
        is_active: true,
        rating: 5.0,
        response_time: "< 5 min",
      });

      // Give admin lots of credits
      await supabase.from("credit_wallets").update({ balance: 9999 }).eq("user_id", newUser.user.id);

      return new Response(JSON.stringify({ success: true, message: "Admin created and configured" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("admin-setup error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
