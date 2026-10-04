export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      academy_courses: {
        Row: {
          category: string
          cover_url: string | null
          created_at: string
          estimated_minutes: number
          id: string
          is_active: boolean
          level: string
          slug: string
          sort_order: number
          summary: string
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          cover_url?: string | null
          created_at?: string
          estimated_minutes?: number
          id?: string
          is_active?: boolean
          level?: string
          slug: string
          sort_order?: number
          summary?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          cover_url?: string | null
          created_at?: string
          estimated_minutes?: number
          id?: string
          is_active?: boolean
          level?: string
          slug?: string
          sort_order?: number
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      academy_lessons: {
        Row: {
          assignment: string | null
          body: string
          course_id: string
          created_at: string
          id: string
          quiz: Json
          sort_order: number
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          assignment?: string | null
          body?: string
          course_id: string
          created_at?: string
          id?: string
          quiz?: Json
          sort_order?: number
          title: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          assignment?: string | null
          body?: string
          course_id?: string
          created_at?: string
          id?: string
          quiz?: Json
          sort_order?: number
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "academy_lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "academy_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      academy_progress: {
        Row: {
          completed: boolean
          completed_at: string | null
          course_id: string
          created_at: string
          id: string
          lesson_id: string | null
          quiz_score: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean
          completed_at?: string | null
          course_id: string
          created_at?: string
          id?: string
          lesson_id?: string | null
          quiz_score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          course_id?: string
          created_at?: string
          id?: string
          lesson_id?: string | null
          quiz_score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "academy_progress_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "academy_courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "academy_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "academy_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_log: {
        Row: {
          created_at: string
          event_type: string
          id: string
          label: string
          meta: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          label?: string
          meta?: Json
          user_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          label?: string
          meta?: Json
          user_id?: string
        }
        Relationships: []
      }
      ad_campaigns: {
        Row: {
          banner_url: string
          clicks: number
          created_at: string
          credits_charged: number
          duration_days: number
          expires_at: string | null
          id: string
          impressions: number
          starts_at: string | null
          status: string
          target_link: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          banner_url: string
          clicks?: number
          created_at?: string
          credits_charged?: number
          duration_days?: number
          expires_at?: string | null
          id?: string
          impressions?: number
          starts_at?: string | null
          status?: string
          target_link: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          banner_url?: string
          clicks?: number
          created_at?: string
          credits_charged?: number
          duration_days?: number
          expires_at?: string | null
          id?: string
          impressions?: number
          starts_at?: string | null
          status?: string
          target_link?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ad_network_settings: {
        Row: {
          api_key: string | null
          auto_approve: boolean | null
          created_at: string
          id: string
          is_active: boolean | null
          updated_at: string
        }
        Insert: {
          api_key?: string | null
          auto_approve?: boolean | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          updated_at?: string
        }
        Update: {
          api_key?: string | null
          auto_approve?: boolean | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      ad_pricing: {
        Row: {
          credit_cost: number
          duration_days: number
          id: string
          is_active: boolean
          label: string
        }
        Insert: {
          credit_cost: number
          duration_days: number
          id?: string
          is_active?: boolean
          label: string
        }
        Update: {
          credit_cost?: number
          duration_days?: number
          id?: string
          is_active?: boolean
          label?: string
        }
        Relationships: []
      }
      ai_memory: {
        Row: {
          created_at: string
          id: string
          importance: number
          kind: string
          label: string
          source: string
          updated_at: string
          user_id: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          importance?: number
          kind?: string
          label: string
          source?: string
          updated_at?: string
          user_id: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          importance?: number
          kind?: string
          label?: string
          source?: string
          updated_at?: string
          user_id?: string
          value?: string
        }
        Relationships: []
      }
      ai_providers: {
        Row: {
          auth_header: string
          base_url: string | null
          created_at: string
          endpoint_path: string | null
          id: string
          is_active: boolean
          kind: string
          name: string
          notes: string | null
          provider_key: string
          request_template: Json
          response_path: string | null
          secret_name: string | null
          updated_at: string
        }
        Insert: {
          auth_header?: string
          base_url?: string | null
          created_at?: string
          endpoint_path?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          name: string
          notes?: string | null
          provider_key: string
          request_template?: Json
          response_path?: string | null
          secret_name?: string | null
          updated_at?: string
        }
        Update: {
          auth_header?: string
          base_url?: string | null
          created_at?: string
          endpoint_path?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          name?: string
          notes?: string | null
          provider_key?: string
          request_template?: Json
          response_path?: string | null
          secret_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      app_store_products: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_free: boolean
          name: string
          price_credits: number
          product_access_link: string | null
          product_images: string[] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_free?: boolean
          name: string
          price_credits?: number
          product_access_link?: string | null
          product_images?: string[] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_free?: boolean
          name?: string
          price_credits?: number
          product_access_link?: string | null
          product_images?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      app_store_purchases: {
        Row: {
          created_at: string
          credits_paid: number
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          credits_paid?: number
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits_paid?: number
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_store_purchases_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "app_store_products"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_profiles: {
        Row: {
          business_name: string | null
          created_at: string
          font_style: string | null
          id: string
          logo_url: string | null
          notes: string | null
          offer_summary: string | null
          personality: string | null
          preferred_layouts: string | null
          previous_designs: Json
          primary_color: string | null
          secondary_color: string | null
          target_audience: string | null
          updated_at: string
          user_id: string
          writing_style: string | null
        }
        Insert: {
          business_name?: string | null
          created_at?: string
          font_style?: string | null
          id?: string
          logo_url?: string | null
          notes?: string | null
          offer_summary?: string | null
          personality?: string | null
          preferred_layouts?: string | null
          previous_designs?: Json
          primary_color?: string | null
          secondary_color?: string | null
          target_audience?: string | null
          updated_at?: string
          user_id: string
          writing_style?: string | null
        }
        Update: {
          business_name?: string | null
          created_at?: string
          font_style?: string | null
          id?: string
          logo_url?: string | null
          notes?: string | null
          offer_summary?: string | null
          personality?: string | null
          preferred_layouts?: string | null
          previous_designs?: Json
          primary_color?: string | null
          secondary_color?: string | null
          target_audience?: string | null
          updated_at?: string
          user_id?: string
          writing_style?: string | null
        }
        Relationships: []
      }
      business_collaborations: {
        Row: {
          budget: string | null
          business_listing_id: string | null
          category: string
          created_at: string
          creator_id: string
          description: string
          id: string
          location: string | null
          looking_for: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          budget?: string | null
          business_listing_id?: string | null
          category?: string
          created_at?: string
          creator_id: string
          description: string
          id?: string
          location?: string | null
          looking_for?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          budget?: string | null
          business_listing_id?: string | null
          category?: string
          created_at?: string
          creator_id?: string
          description?: string
          id?: string
          location?: string | null
          looking_for?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_collaborations_business_listing_id_fkey"
            columns: ["business_listing_id"]
            isOneToOne: false
            referencedRelation: "business_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      business_listings: {
        Row: {
          business_name: string
          category: string
          contact_email: string | null
          contact_phone: string | null
          contact_whatsapp: string | null
          created_at: string
          description: string | null
          featured_until: string | null
          featured_via: string | null
          gallery_images: string[] | null
          id: string
          image_url: string | null
          is_active: boolean
          is_approved: boolean
          is_featured: boolean
          location: string | null
          seo_description: string | null
          seo_title: string | null
          slug: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          business_name: string
          category?: string
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          description?: string | null
          featured_until?: string | null
          featured_via?: string | null
          gallery_images?: string[] | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_approved?: boolean
          is_featured?: boolean
          location?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          business_name?: string
          category?: string
          contact_email?: string | null
          contact_phone?: string | null
          contact_whatsapp?: string | null
          created_at?: string
          description?: string | null
          featured_until?: string | null
          featured_via?: string | null
          gallery_images?: string[] | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_approved?: boolean
          is_featured?: boolean
          location?: string | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      challenge_participants: {
        Row: {
          challenge_id: string
          completed: boolean
          id: string
          joined_at: string
          progress: number
          updated_at: string
          user_id: string
        }
        Insert: {
          challenge_id: string
          completed?: boolean
          id?: string
          joined_at?: string
          progress?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed?: boolean
          id?: string
          joined_at?: string
          progress?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_participants_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "weekly_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          created_at: string
          id: string
          is_admin_message: boolean
          message: string
          read: boolean
          receiver_id: string
          sender_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_admin_message?: boolean
          message: string
          read?: boolean
          receiver_id: string
          sender_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_admin_message?: boolean
          message?: string
          read?: boolean
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      collab_agreements: {
        Row: {
          budget: string | null
          collab_id: string | null
          created_at: string
          deliverables: string | null
          id: string
          partner_id: string
          partner_signed_at: string | null
          proposer_id: string
          proposer_signed_at: string | null
          status: string
          terms: string
          timeline: string | null
          title: string
          updated_at: string
        }
        Insert: {
          budget?: string | null
          collab_id?: string | null
          created_at?: string
          deliverables?: string | null
          id?: string
          partner_id: string
          partner_signed_at?: string | null
          proposer_id: string
          proposer_signed_at?: string | null
          status?: string
          terms: string
          timeline?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          budget?: string | null
          collab_id?: string | null
          created_at?: string
          deliverables?: string | null
          id?: string
          partner_id?: string
          partner_signed_at?: string | null
          proposer_id?: string
          proposer_signed_at?: string | null
          status?: string
          terms?: string
          timeline?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "collab_agreements_collab_id_fkey"
            columns: ["collab_id"]
            isOneToOne: false
            referencedRelation: "business_collaborations"
            referencedColumns: ["id"]
          },
        ]
      }
      community_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          content: string
          created_at: string
          id: string
          image_url: string | null
          is_pinned: boolean
          likes_count: number
          post_type: string
          tips_received: number
          updated_at: string
          user_id: string
          youtube_url: string | null
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_pinned?: boolean
          likes_count?: number
          post_type?: string
          tips_received?: number
          updated_at?: string
          user_id: string
          youtube_url?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_pinned?: boolean
          likes_count?: number
          post_type?: string
          tips_received?: number
          updated_at?: string
          user_id?: string
          youtube_url?: string | null
        }
        Relationships: []
      }
      community_reactions: {
        Row: {
          created_at: string
          id: string
          post_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          reaction_type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_tips: {
        Row: {
          amount: number
          created_at: string
          id: string
          post_id: string
          receiver_id: string
          tipper_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          post_id: string
          receiver_id: string
          tipper_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          post_id?: string
          receiver_id?: string
          tipper_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_tips_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_vendors: {
        Row: {
          approved: boolean
          bank_account_name: string | null
          bank_account_number: string | null
          bank_name: string | null
          created_at: string
          credit_stock: number
          currency: string | null
          email: string | null
          id: string
          is_active: boolean
          price_per_credit: number | null
          rating: number | null
          response_time: string | null
          telegram: string | null
          total_sales: number | null
          updated_at: string
          user_id: string
          vendor_name: string
          whatsapp: string | null
        }
        Insert: {
          approved?: boolean
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_name?: string | null
          created_at?: string
          credit_stock?: number
          currency?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          price_per_credit?: number | null
          rating?: number | null
          response_time?: string | null
          telegram?: string | null
          total_sales?: number | null
          updated_at?: string
          user_id: string
          vendor_name: string
          whatsapp?: string | null
        }
        Update: {
          approved?: boolean
          bank_account_name?: string | null
          bank_account_number?: string | null
          bank_name?: string | null
          created_at?: string
          credit_stock?: number
          currency?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          price_per_credit?: number | null
          rating?: number | null
          response_time?: string | null
          telegram?: string | null
          total_sales?: number | null
          updated_at?: string
          user_id?: string
          vendor_name?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      credit_wallets: {
        Row: {
          balance: number
          created_at: string
          daily_balance: number
          id: string
          last_daily_reset: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          daily_balance?: number
          id?: string
          last_daily_reset?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          daily_balance?: number
          id?: string
          last_daily_reset?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_feedback: {
        Row: {
          created_at: string
          feedback_date: string
          id: string
          insights: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feedback_date?: string
          id?: string
          insights: string
          user_id: string
        }
        Update: {
          created_at?: string
          feedback_date?: string
          id?: string
          insights?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_results: {
        Row: {
          created_at: string
          id: string
          messages_sent: number
          replies_received: number
          result_date: string
          revenue: number
          sales_made: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages_sent?: number
          replies_received?: number
          result_date?: string
          revenue?: number
          sales_made?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages_sent?: number
          replies_received?: number
          result_date?: string
          revenue?: number
          sales_made?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_tasks: {
        Row: {
          created_at: string
          cta_label: string | null
          cta_link: string | null
          description: string | null
          id: string
          snooze_until: string | null
          source: string
          status: string
          task_date: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          cta_label?: string | null
          cta_link?: string | null
          description?: string | null
          id?: string
          snooze_until?: string | null
          source?: string
          status?: string
          task_date?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          cta_label?: string | null
          cta_link?: string | null
          description?: string | null
          id?: string
          snooze_until?: string | null
          source?: string
          status?: string
          task_date?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dashboard_sliders: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          sort_order: number
          title: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      executive_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          parts: Json
          role: string
          sdk_message_id: string | null
          thread_id: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          id?: string
          parts?: Json
          role: string
          sdk_message_id?: string | null
          thread_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          parts?: Json
          role?: string
          sdk_message_id?: string | null
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "executive_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "executive_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      executive_threads: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      executor_actions: {
        Row: {
          assets: Json
          category: string
          created_at: string
          flyer_url: string | null
          id: string
          plan_id: string
          priority: number
          scheduled_for: string | null
          status: string
          suggested_time: string | null
          title: string
          updated_at: string
          user_id: string
          why: string | null
        }
        Insert: {
          assets?: Json
          category?: string
          created_at?: string
          flyer_url?: string | null
          id?: string
          plan_id: string
          priority?: number
          scheduled_for?: string | null
          status?: string
          suggested_time?: string | null
          title: string
          updated_at?: string
          user_id: string
          why?: string | null
        }
        Update: {
          assets?: Json
          category?: string
          created_at?: string
          flyer_url?: string | null
          id?: string
          plan_id?: string
          priority?: number
          scheduled_for?: string | null
          status?: string
          suggested_time?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          why?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "executor_actions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "executor_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      executor_plans: {
        Row: {
          created_at: string
          focus: string | null
          goal_snapshot: Json | null
          id: string
          mission: string
          plan_date: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          focus?: string | null
          goal_snapshot?: Json | null
          id?: string
          mission: string
          plan_date?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          focus?: string | null
          goal_snapshot?: Json | null
          id?: string
          mission?: string
          plan_date?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      executor_pricing: {
        Row: {
          allow_renewal: boolean
          created_at: string
          credit_cost: number
          daily_action_limit: number
          duration_days: number
          id: string
          is_active: boolean
          label: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          allow_renewal?: boolean
          created_at?: string
          credit_cost: number
          daily_action_limit?: number
          duration_days: number
          id?: string
          is_active?: boolean
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          allow_renewal?: boolean
          created_at?: string
          credit_cost?: number
          daily_action_limit?: number
          duration_days?: number
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      executor_subscriptions: {
        Row: {
          auto_renew: boolean
          created_at: string
          credits_paid: number
          daily_action_limit: number
          expires_at: string
          id: string
          plan_label: string
          pricing_id: string | null
          started_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_renew?: boolean
          created_at?: string
          credits_paid?: number
          daily_action_limit?: number
          expires_at: string
          id?: string
          plan_label: string
          pricing_id?: string | null
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_renew?: boolean
          created_at?: string
          credits_paid?: number
          daily_action_limit?: number
          expires_at?: string
          id?: string
          plan_label?: string
          pricing_id?: string | null
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "executor_subscriptions_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "executor_pricing"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_toggles: {
        Row: {
          feature_key: string
          id: string
          is_enabled: boolean
          label: string
        }
        Insert: {
          feature_key: string
          id?: string
          is_enabled?: boolean
          label: string
        }
        Update: {
          feature_key?: string
          id?: string
          is_enabled?: boolean
          label?: string
        }
        Relationships: []
      }
      generations: {
        Row: {
          created_at: string
          credits_used: number
          id: string
          input_data: Json | null
          output_text: string
          tool_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          credits_used?: number
          id?: string
          input_data?: Json | null
          output_text: string
          tool_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits_used?: number
          id?: string
          input_data?: Json | null
          output_text?: string
          tool_type?: string
          user_id?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          bank_details: string | null
          business_logo_url: string | null
          business_name: string | null
          client_email: string | null
          client_id: string | null
          client_name: string
          client_phone: string | null
          created_at: string
          currency: string
          deposit_percent: number
          due_date: string | null
          id: string
          invoice_number: string
          items: Json
          last_reminder_at: string | null
          notes: string | null
          paid_at: string | null
          payment_link: string | null
          status: string
          subtotal: number
          total: number
          updated_at: string
          user_id: string
        }
        Insert: {
          bank_details?: string | null
          business_logo_url?: string | null
          business_name?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name: string
          client_phone?: string | null
          created_at?: string
          currency?: string
          deposit_percent?: number
          due_date?: string | null
          id?: string
          invoice_number: string
          items?: Json
          last_reminder_at?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_link?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bank_details?: string | null
          business_logo_url?: string | null
          business_name?: string | null
          client_email?: string | null
          client_id?: string | null
          client_name?: string
          client_phone?: string | null
          created_at?: string
          currency?: string
          deposit_percent?: number
          due_date?: string | null
          id?: string
          invoice_number?: string
          items?: Json
          last_reminder_at?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_link?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      linktree_pages: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          id: string
          is_published: boolean | null
          links: Json
          slug: string
          social_links: Json
          template: string
          theme_color: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_published?: boolean | null
          links?: Json
          slug: string
          social_links?: Json
          template?: string
          theme_color?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          id?: string
          is_published?: boolean | null
          links?: Json
          slug?: string
          social_links?: Json
          template?: string
          theme_color?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mission_tasks: {
        Row: {
          assets: Json
          created_at: string
          detail: string | null
          id: string
          mission_id: string
          sort_order: number
          status: string
          title: string
          tool_key: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          assets?: Json
          created_at?: string
          detail?: string | null
          id?: string
          mission_id: string
          sort_order?: number
          status?: string
          title: string
          tool_key?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          assets?: Json
          created_at?: string
          detail?: string | null
          id?: string
          mission_id?: string
          sort_order?: number
          status?: string
          title?: string
          tool_key?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_tasks_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "user_missions"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_templates: {
        Row: {
          category: string
          created_at: string
          difficulty: string
          id: string
          is_active: boolean
          objective: string
          reward_credits: number
          sort_order: number
          tasks: Json
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          difficulty?: string
          id?: string
          is_active?: boolean
          objective?: string
          reward_credits?: number
          sort_order?: number
          tasks?: Json
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          difficulty?: string
          id?: string
          is_active?: boolean
          objective?: string
          reward_credits?: number
          sort_order?: number
          tasks?: Json
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          link_url: string | null
          message: string
          title: string
          type: string
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          link_url?: string | null
          message: string
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          link_url?: string | null
          message?: string
          title?: string
          type?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banned_reason: string | null
          bio: string | null
          business_size: string | null
          country: string | null
          created_at: string
          display_name: string | null
          id: string
          industry: string | null
          is_banned: boolean
          onboarding_completed: boolean
          onboarding_data: Json | null
          opt_in_top_earners: boolean
          paystack_public_key: string | null
          phone: string | null
          push_opted_in: boolean
          push_opted_in_at: string | null
          social_links: Json
          timezone: string | null
          updated_at: string
          user_id: string
          website_url: string | null
        }
        Insert: {
          avatar_url?: string | null
          banned_reason?: string | null
          bio?: string | null
          business_size?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          industry?: string | null
          is_banned?: boolean
          onboarding_completed?: boolean
          onboarding_data?: Json | null
          opt_in_top_earners?: boolean
          paystack_public_key?: string | null
          phone?: string | null
          push_opted_in?: boolean
          push_opted_in_at?: string | null
          social_links?: Json
          timezone?: string | null
          updated_at?: string
          user_id: string
          website_url?: string | null
        }
        Update: {
          avatar_url?: string | null
          banned_reason?: string | null
          bio?: string | null
          business_size?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          industry?: string | null
          is_banned?: boolean
          onboarding_completed?: boolean
          onboarding_data?: Json | null
          opt_in_top_earners?: boolean
          paystack_public_key?: string | null
          phone?: string | null
          push_opted_in?: boolean
          push_opted_in_at?: string | null
          social_links?: Json
          timezone?: string | null
          updated_at?: string
          user_id?: string
          website_url?: string | null
        }
        Relationships: []
      }
      push_blasts: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          message: string
          onesignal_id: string | null
          recipients: number
          response: Json | null
          sent_by: string
          status: string
          title: string
          url: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          message: string
          onesignal_id?: string | null
          recipients?: number
          response?: Json | null
          sent_by: string
          status?: string
          title: string
          url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          message?: string
          onesignal_id?: string | null
          recipients?: number
          response?: Json | null
          sent_by?: string
          status?: string
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      push_deliveries: {
        Row: {
          blast_id: string
          created_at: string
          error: string | null
          id: string
          status: string
          user_id: string
        }
        Insert: {
          blast_id: string
          created_at?: string
          error?: string | null
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          blast_id?: string
          created_at?: string
          error?: string | null
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_deliveries_blast_id_fkey"
            columns: ["blast_id"]
            isOneToOne: false
            referencedRelation: "push_blasts"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_pages: {
        Row: {
          checkout_link: string | null
          content_blocks: Json
          created_at: string
          cta_text: string | null
          description: string
          faq: Json | null
          features: Json | null
          generated_content: string | null
          hero_headline: string | null
          hero_subheadline: string | null
          id: string
          is_digital_product: boolean
          is_published: boolean | null
          mockup_images: string[]
          paystack_public_key: string | null
          price: string | null
          problem_text: string | null
          product_access_link: string | null
          product_images: string[] | null
          product_name: string
          proof_screenshots: string[]
          reviewer_avatars: Json
          secondary_youtube_url: string | null
          slug: string | null
          solution_text: string | null
          template: string
          testimonials: Json | null
          title: string
          updated_at: string
          user_id: string
          whatsapp_link: string | null
          youtube_url: string | null
        }
        Insert: {
          checkout_link?: string | null
          content_blocks?: Json
          created_at?: string
          cta_text?: string | null
          description: string
          faq?: Json | null
          features?: Json | null
          generated_content?: string | null
          hero_headline?: string | null
          hero_subheadline?: string | null
          id?: string
          is_digital_product?: boolean
          is_published?: boolean | null
          mockup_images?: string[]
          paystack_public_key?: string | null
          price?: string | null
          problem_text?: string | null
          product_access_link?: string | null
          product_images?: string[] | null
          product_name: string
          proof_screenshots?: string[]
          reviewer_avatars?: Json
          secondary_youtube_url?: string | null
          slug?: string | null
          solution_text?: string | null
          template?: string
          testimonials?: Json | null
          title: string
          updated_at?: string
          user_id: string
          whatsapp_link?: string | null
          youtube_url?: string | null
        }
        Update: {
          checkout_link?: string | null
          content_blocks?: Json
          created_at?: string
          cta_text?: string | null
          description?: string
          faq?: Json | null
          features?: Json | null
          generated_content?: string | null
          hero_headline?: string | null
          hero_subheadline?: string | null
          id?: string
          is_digital_product?: boolean
          is_published?: boolean | null
          mockup_images?: string[]
          paystack_public_key?: string | null
          price?: string | null
          problem_text?: string | null
          product_access_link?: string | null
          product_images?: string[] | null
          product_name?: string
          proof_screenshots?: string[]
          reviewer_avatars?: Json
          secondary_youtube_url?: string | null
          slug?: string | null
          solution_text?: string | null
          template?: string
          testimonials?: Json | null
          title?: string
          updated_at?: string
          user_id?: string
          whatsapp_link?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
      saved_content: {
        Row: {
          content: string
          created_at: string
          generation_id: string | null
          id: string
          title: string | null
          tool_type: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          generation_id?: string | null
          id?: string
          title?: string | null
          tool_type: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          generation_id?: string | null
          id?: string
          title?: string | null
          tool_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_content_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "generations"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_credit_costs: {
        Row: {
          cost: number
          id: string
          label: string
          tool_key: string
          updated_at: string
        }
        Insert: {
          cost?: number
          id?: string
          label: string
          tool_key: string
          updated_at?: string
        }
        Update: {
          cost?: number
          id?: string
          label?: string
          tool_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      tool_registry: {
        Row: {
          api_connection: string | null
          categories: string[]
          created_at: string
          credit_cost: number
          description: string
          id: string
          input_schema: Json
          is_active: boolean
          name: string
          output_types: string[]
          permissions: string
          purpose: string
          route: string | null
          sort_order: number
          tool_key: string
          updated_at: string
        }
        Insert: {
          api_connection?: string | null
          categories?: string[]
          created_at?: string
          credit_cost?: number
          description?: string
          id?: string
          input_schema?: Json
          is_active?: boolean
          name: string
          output_types?: string[]
          permissions?: string
          purpose?: string
          route?: string | null
          sort_order?: number
          tool_key: string
          updated_at?: string
        }
        Update: {
          api_connection?: string | null
          categories?: string[]
          created_at?: string
          credit_cost?: number
          description?: string
          id?: string
          input_schema?: Json
          is_active?: boolean
          name?: string
          output_types?: string[]
          permissions?: string
          purpose?: string
          route?: string | null
          sort_order?: number
          tool_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_goals: {
        Row: {
          budget: number | null
          business_type: string | null
          created_at: string
          goal_type: string
          id: string
          is_active: boolean
          preferred_platform: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          budget?: number | null
          business_type?: string | null
          created_at?: string
          goal_type: string
          id?: string
          is_active?: boolean
          preferred_platform?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          budget?: number | null
          business_type?: string | null
          created_at?: string
          goal_type?: string
          id?: string
          is_active?: boolean
          preferred_platform?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_missions: {
        Row: {
          category: string
          completed_at: string | null
          created_at: string
          id: string
          objective: string
          progress: number
          reward_credits: number
          source: string
          status: string
          template_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          objective?: string
          progress?: number
          reward_credits?: number
          source?: string
          status?: string
          template_id?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          objective?: string
          progress?: number
          reward_credits?: number
          source?: string
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_missions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "mission_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notification_reads: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_websites: {
        Row: {
          about: string | null
          ai_template_config: Json | null
          business_name: string
          contact: Json
          created_at: string
          hero_image_url: string | null
          id: string
          is_published: boolean
          sections: Json
          seo_description: string | null
          seo_title: string | null
          slug: string
          tagline: string | null
          template: string
          theme: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          about?: string | null
          ai_template_config?: Json | null
          business_name: string
          contact?: Json
          created_at?: string
          hero_image_url?: string | null
          id?: string
          is_published?: boolean
          sections?: Json
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          tagline?: string | null
          template?: string
          theme?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          about?: string | null
          ai_template_config?: Json | null
          business_name?: string
          contact?: Json
          created_at?: string
          hero_image_url?: string | null
          id?: string
          is_published?: boolean
          sections?: Json
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          tagline?: string | null
          template?: string
          theme?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vendor_upgrade_settings: {
        Row: {
          credit_cost: number
          id: string
          stock_grant: number
        }
        Insert: {
          credit_cost?: number
          id?: string
          stock_grant?: number
        }
        Update: {
          credit_cost?: number
          id?: string
          stock_grant?: number
        }
        Relationships: []
      }
      website_bookings: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          note: string | null
          scheduled_for: string
          service_id: string | null
          status: string
          updated_at: string
          website_id: string
        }
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          note?: string | null
          scheduled_for: string
          service_id?: string | null
          status?: string
          updated_at?: string
          website_id: string
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          note?: string | null
          scheduled_for?: string
          service_id?: string | null
          status?: string
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "website_services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_bookings_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "user_websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_orders: {
        Row: {
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          note: string | null
          product_id: string | null
          quantity: number
          status: string
          total: number
          updated_at: string
          website_id: string
        }
        Insert: {
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          note?: string | null
          product_id?: string | null
          quantity?: number
          status?: string
          total?: number
          updated_at?: string
          website_id: string
        }
        Update: {
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          note?: string | null
          product_id?: string | null
          quantity?: number
          status?: string
          total?: number
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "website_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_orders_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "user_websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_products: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price: number
          sort_order: number
          stock: number
          updated_at: string
          website_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          stock?: number
          updated_at?: string
          website_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          stock?: number
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_products_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "user_websites"
            referencedColumns: ["id"]
          },
        ]
      }
      website_services: {
        Row: {
          created_at: string
          description: string | null
          duration_mins: number
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price: number
          sort_order: number
          updated_at: string
          website_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration_mins?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          updated_at?: string
          website_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_mins?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          updated_at?: string
          website_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "website_services_website_id_fkey"
            columns: ["website_id"]
            isOneToOne: false
            referencedRelation: "user_websites"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_challenges: {
        Row: {
          created_at: string
          description: string | null
          ends_on: string
          goal_type: string
          id: string
          is_active: boolean
          reward_credits: number
          starts_on: string
          target_value: number
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          ends_on?: string
          goal_type?: string
          id?: string
          is_active?: boolean
          reward_credits?: number
          starts_on?: string
          target_value?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          ends_on?: string
          goal_type?: string
          id?: string
          is_active?: boolean
          reward_credits?: number
          starts_on?: string
          target_value?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_support_admin_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_ad_clicks: { Args: { ad_id: string }; Returns: undefined }
      increment_ad_impressions: { Args: { ad_id: string }; Returns: undefined }
      refresh_daily_credits: { Args: never; Returns: Json }
      send_community_tip: {
        Args: { _amount: number; _post_id: string }
        Returns: Json
      }
      spend_credits: { Args: { _amount: number }; Returns: Json }
      transfer_credits_service: {
        Args: {
          _amount: number
          _recipient_identifier: string
          _sender: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "vendor" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "vendor", "user"],
    },
  },
} as const
