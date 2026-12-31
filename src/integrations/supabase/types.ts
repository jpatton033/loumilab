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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_email_attachments: {
        Row: {
          content_type: string | null
          created_at: string
          file_name: string
          id: string
          message_id: string
          size_bytes: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          file_name: string
          id?: string
          message_id: string
          size_bytes?: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          file_name?: string
          id?: string
          message_id?: string
          size_bytes?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_email_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "admin_email_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_email_messages: {
        Row: {
          bcc_addresses: string[]
          body_html: string
          body_text: string
          cc_addresses: string[]
          created_at: string
          direction: string
          display_name: string
          error_text: string | null
          id: string
          provider_message_id: string | null
          sent_at: string | null
          sent_by: string | null
          sent_by_email: string | null
          status: string
          subject: string
          template_id: string | null
          thread_id: string
          to_addresses: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bcc_addresses?: string[]
          body_html?: string
          body_text?: string
          cc_addresses?: string[]
          created_at?: string
          direction?: string
          display_name?: string
          error_text?: string | null
          id?: string
          provider_message_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          sent_by_email?: string | null
          status?: string
          subject?: string
          template_id?: string | null
          thread_id?: string
          to_addresses?: string[]
          updated_at?: string
        }
        Update: {
          bcc_addresses?: string[]
          body_html?: string
          body_text?: string
          cc_addresses?: string[]
          created_at?: string
          direction?: string
          display_name?: string
          error_text?: string | null
          id?: string
          provider_message_id?: string | null
          sent_at?: string | null
          sent_by?: string | null
          sent_by_email?: string | null
          status?: string
          subject?: string
          template_id?: string | null
          thread_id?: string
          to_addresses?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_email_messages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "admin_email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_email_signatures: {
        Row: {
          body_html: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body_html?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body_html?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_email_templates: {
        Row: {
          body_html: string
          category: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          subject?: string
          updated_at?: string
        }
        Update: {
          body_html?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_nav_defaults: {
        Row: {
          id: number
          layout: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          layout?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          layout?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      admin_nav_preferences: {
        Row: {
          layout: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          layout?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          layout?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["admin_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["admin_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          user_id?: string
        }
        Relationships: []
      }
      app_user_connections: {
        Row: {
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      appointment_availability: {
        Row: {
          end_time: string
          id: string
          merchant_id: string
          start_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          end_time: string
          id?: string
          merchant_id: string
          start_time: string
          weekday: number
        }
        Update: {
          end_time?: string
          id?: string
          merchant_id?: string
          start_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "appointment_availability_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_types: {
        Row: {
          active: boolean
          buffer_min: number
          created_at: string
          description: string | null
          duration_min: number
          id: string
          merchant_id: string
          name: string
          price_cents: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          buffer_min?: number
          created_at?: string
          description?: string | null
          duration_min?: number
          id?: string
          merchant_id: string
          name: string
          price_cents?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          buffer_min?: number
          created_at?: string
          description?: string | null
          duration_min?: number
          id?: string
          merchant_id?: string
          name?: string
          price_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_types_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          busy_until: string
          created_at: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          ends_at: string
          id: string
          merchant_id: string
          notes: string | null
          starts_at: string
          status: string
          type_id: string | null
          type_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          busy_until: string
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          ends_at: string
          id?: string
          merchant_id: string
          notes?: string | null
          starts_at: string
          status?: string
          type_id?: string | null
          type_name: string
          updated_at?: string
        }
        Update: {
          busy_until?: string
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          ends_at?: string
          id?: string
          merchant_id?: string
          notes?: string | null
          starts_at?: string
          status?: string
          type_id?: string | null
          type_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_type_id_fkey"
            columns: ["type_id"]
            isOneToOne: false
            referencedRelation: "appointment_types"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          actor_role: string | null
          created_at: string
          id: string
          metadata: Json | null
          new_value: Json | null
          old_value: Json | null
          reason: string | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          new_value?: Json | null
          old_value?: Json | null
          reason?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          new_value?: Json | null
          old_value?: Json | null
          reason?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      automation_rules: {
        Row: {
          action: string
          active: boolean
          config: NonNullable<Json>
          created_at: string
          id: string
          merchant_id: string
          name: string
          trigger_event: string
        }
        ComputedFields: never
        Insert: {
          action: string
          active?: boolean
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          merchant_id: string
          name: string
          trigger_event: string
        }
        Update: {
          action?: string
          active?: boolean
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          merchant_id?: string
          name?: string
          trigger_event?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_rules_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          created_at: string
          id: string
          merchant_id: string
          ref_id: string | null
          result: string
          rule_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          merchant_id: string
          ref_id?: string | null
          result: string
          rule_id: string
        }
        Update: {
          created_at?: string
          id?: string
          merchant_id?: string
          ref_id?: string | null
          result?: string
          rule_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          budget: string | null
          company: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          service: string | null
          status: Database["public"]["Enums"]["submission_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          budget?: string | null
          company?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          service?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          updated_at?: string
        }
        Update: {
          budget?: string | null
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          service?: string | null
          status?: Database["public"]["Enums"]["submission_status"]
          updated_at?: string
        }
        Relationships: []
      }
      custom_project_leads: {
        Row: {
          additional_notes: string | null
          attachment_paths: string[]
          budget_range: string | null
          build_goal: string
          business_name: string
          business_type: string | null
          category: string | null
          contact_name: string
          created_at: string
          desired_features: string | null
          desired_outcome: string | null
          email: string
          existing_software: string | null
          existing_website: string | null
          id: string
          integrations_required: string | null
          internal_notes: string | null
          launch_timeframe: string | null
          location_count: string | null
          merchant_id: string | null
          monthly_order_volume: string | null
          orders_account_email: string | null
          phone: string | null
          project_description: string
          request_kind: string
          reusable_candidate: boolean
          source_module: string | null
          source_page: string | null
          source_product: string | null
          status: Database["public"]["Enums"]["custom_lead_status"]
          storefront_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_notes?: string | null
          attachment_paths?: string[]
          budget_range?: string | null
          build_goal?: string
          business_name?: string
          business_type?: string | null
          category?: string | null
          contact_name: string
          created_at?: string
          desired_features?: string | null
          desired_outcome?: string | null
          email: string
          existing_software?: string | null
          existing_website?: string | null
          id?: string
          integrations_required?: string | null
          internal_notes?: string | null
          launch_timeframe?: string | null
          location_count?: string | null
          merchant_id?: string | null
          monthly_order_volume?: string | null
          orders_account_email?: string | null
          phone?: string | null
          project_description: string
          request_kind?: string
          reusable_candidate?: boolean
          source_module?: string | null
          source_page?: string | null
          source_product?: string | null
          status?: Database["public"]["Enums"]["custom_lead_status"]
          storefront_url?: string | null
          updated_at?: string
        }
        Update: {
          additional_notes?: string | null
          attachment_paths?: string[]
          budget_range?: string | null
          build_goal?: string
          business_name?: string
          business_type?: string | null
          category?: string | null
          contact_name?: string
          created_at?: string
          desired_features?: string | null
          desired_outcome?: string | null
          email?: string
          existing_software?: string | null
          existing_website?: string | null
          id?: string
          integrations_required?: string | null
          internal_notes?: string | null
          launch_timeframe?: string | null
          location_count?: string | null
          merchant_id?: string | null
          monthly_order_volume?: string | null
          orders_account_email?: string | null
          phone?: string | null
          project_description?: string
          request_kind?: string
          reusable_candidate?: boolean
          source_module?: string | null
          source_page?: string | null
          source_product?: string | null
          status?: Database["public"]["Enums"]["custom_lead_status"]
          storefront_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      custom_project_upload_slots: {
        Row: {
          created_at: string
          folder: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          folder?: string
        }
        Update: {
          created_at?: string
          folder?: string
        }
        Relationships: []
      }
      domain_provider_events: {
        Row: {
          created_at: string
          error: string | null
          http_status: number | null
          id: string
          ok: boolean
          op: string
          result_count: number | null
          surface: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          ok: boolean
          op: string
          result_count?: number | null
          surface?: string | null
        }
        Update: {
          created_at?: string
          error?: string | null
          http_status?: number | null
          id?: string
          ok?: boolean
          op?: string
          result_count?: number | null
          surface?: string | null
        }
        Relationships: []
      }
      domain_settings: {
        Row: {
          checks_per_hour: number
          enabled: boolean
          id: number
          searches_per_hour: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checks_per_hour?: number
          enabled?: boolean
          id?: number
          searches_per_hour?: number
          updated_at?: string
        }
        Update: {
          checks_per_hour?: number
          enabled?: boolean
          id?: number
          searches_per_hour?: number
          updated_at?: string
        }
        Relationships: []
      }
      dot_issue_templates: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      dot_issues: {
        Row: {
          closing_thought: string | null
          content_format: string
          cover_image_url: string | null
          created_at: string
          editors_note: string | null
          emailed_at: string | null
          emailed_count: number
          id: string
          issue_month: string | null
          issue_number: number
          presentation: NonNullable<Json>
          product_update: string | null
          published_at: string | null
          resource_links: NonNullable<Json>
          short_stories: NonNullable<Json>
          slug: string
          status: string
          story_body: string | null
          story_title: string | null
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closing_thought?: string | null
          content_format?: string
          cover_image_url?: string | null
          created_at?: string
          editors_note?: string | null
          emailed_at?: string | null
          emailed_count?: number
          id?: string
          issue_month?: string | null
          issue_number: number
          presentation?: NonNullable<Json>
          product_update?: string | null
          published_at?: string | null
          resource_links?: NonNullable<Json>
          short_stories?: NonNullable<Json>
          slug: string
          status?: string
          story_body?: string | null
          story_title?: string | null
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          closing_thought?: string | null
          content_format?: string
          cover_image_url?: string | null
          created_at?: string
          editors_note?: string | null
          emailed_at?: string | null
          emailed_count?: number
          id?: string
          issue_month?: string | null
          issue_number?: number
          presentation?: NonNullable<Json>
          product_update?: string | null
          published_at?: string | null
          resource_links?: NonNullable<Json>
          short_stories?: NonNullable<Json>
          slug?: string
          status?: string
          story_body?: string | null
          story_title?: string | null
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_provider_prices: {
        Row: {
          active: boolean
          billing_note: string
          checked_on: string
          key: string
          monthly_available: boolean
          monthly_cents: number
          per_user: boolean
          plan_name: string
          provider: string
          sort: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_note?: string
          checked_on?: string
          key: string
          monthly_available?: boolean
          monthly_cents: number
          per_user?: boolean
          plan_name: string
          provider: string
          sort?: number
          updated_at?: string
          url: string
        }
        Update: {
          active?: boolean
          billing_note?: string
          checked_on?: string
          key?: string
          monthly_available?: boolean
          monthly_cents?: number
          per_user?: boolean
          plan_name?: string
          provider?: string
          sort?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_setup_adjustments: {
        Row: {
          amount_cents: number
          change_set_id: string
          created_at: string
          created_by: string | null
          customer_note: string | null
          id: string
          kind: string
          label: string
          quantity: number
          reason: string
          request_id: string
          unit_cents: number
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          change_set_id: string
          created_at?: string
          created_by?: string | null
          customer_note?: string | null
          id?: string
          kind: string
          label: string
          quantity?: number
          reason: string
          request_id: string
          unit_cents: number
        }
        Update: {
          amount_cents?: number
          change_set_id?: string
          created_at?: string
          created_by?: string | null
          customer_note?: string | null
          id?: string
          kind?: string
          label?: string
          quantity?: number
          reason?: string
          request_id?: string
          unit_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_adjustments_change_set_id_fkey"
            columns: ["change_set_id"]
            isOneToOne: false
            referencedRelation: "email_setup_change_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_setup_adjustments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_change_sets: {
        Row: {
          amount_due_cents: number
          canceled_at: string | null
          created_at: string
          created_by: string | null
          credit_cents: number
          customer_reason: string
          decided_at: string | null
          devices_to: number | null
          id: string
          internal_note: string | null
          mailboxes_to: number | null
          package_from: string
          package_to: string
          paid_at: string | null
          paid_before_cents: number
          request_id: string
          sent_count: number
          status: string
          stripe_session_id: string | null
          third_party_delta_cents: number
          total_after_cents: number
          total_before_cents: number
        }
        ComputedFields: never
        Insert: {
          amount_due_cents: number
          canceled_at?: string | null
          created_at?: string
          created_by?: string | null
          credit_cents?: number
          customer_reason: string
          decided_at?: string | null
          devices_to?: number | null
          id?: string
          internal_note?: string | null
          mailboxes_to?: number | null
          package_from: string
          package_to: string
          paid_at?: string | null
          paid_before_cents: number
          request_id: string
          sent_count?: number
          status?: string
          stripe_session_id?: string | null
          third_party_delta_cents?: number
          total_after_cents: number
          total_before_cents: number
        }
        Update: {
          amount_due_cents?: number
          canceled_at?: string | null
          created_at?: string
          created_by?: string | null
          credit_cents?: number
          customer_reason?: string
          decided_at?: string | null
          devices_to?: number | null
          id?: string
          internal_note?: string | null
          mailboxes_to?: number | null
          package_from?: string
          package_to?: string
          paid_at?: string | null
          paid_before_cents?: number
          request_id?: string
          sent_count?: number
          status?: string
          stripe_session_id?: string | null
          third_party_delta_cents?: number
          total_after_cents?: number
          total_before_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_change_sets_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_events: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          request_id: string
          visible_to_customer: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          request_id: string
          visible_to_customer?: boolean
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          request_id?: string
          visible_to_customer?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_mgmt_checks: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: string
          notes: string | null
          request_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          notes?: string | null
          request_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          notes?: string | null
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_mgmt_checks_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_notes: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          request_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          request_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_notes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_notifications: {
        Row: {
          kind: string
          request_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          request_id: string
          sent_at?: string
        }
        Update: {
          kind?: string
          request_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_notifications_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_payments: {
        Row: {
          amount_cents: number
          change_set_id: string | null
          created_at: string
          id: string
          kind: string
          request_id: string
          stripe_payment_intent_id: string | null
          stripe_ref: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          change_set_id?: string | null
          created_at?: string
          id?: string
          kind: string
          request_id: string
          stripe_payment_intent_id?: string | null
          stripe_ref: string
        }
        Update: {
          amount_cents?: number
          change_set_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          request_id?: string
          stripe_payment_intent_id?: string | null
          stripe_ref?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_payments_change_set_id_fkey"
            columns: ["change_set_id"]
            isOneToOne: false
            referencedRelation: "email_setup_change_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_setup_payments_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_purchases: {
        Row: {
          amount_cents: number
          commitment: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string
          purchased_on: string
          reference: string | null
          renews_on: string | null
          request_id: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          commitment?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind: string
          purchased_on: string
          reference?: string | null
          renews_on?: string | null
          request_id: string
          vendor: string
        }
        Update: {
          amount_cents?: number
          commitment?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string
          purchased_on?: string
          reference?: string | null
          renews_on?: string | null
          request_id?: string
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_setup_purchases_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "email_setup_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      email_setup_requests: {
        Row: {
          access_token_hash: string
          business_name: string
          checklist: NonNullable<Json>
          completed_at: string | null
          completion_record: Json | null
          contact_email: string
          created_at: string
          customer_action_message: string | null
          extra_devices: number
          fulfillment_stage: string
          full_name: string
          handoff: NonNullable<Json>
          handoff_customer_actions: string | null
          handoff_manual_review: boolean
          id: string
          intake: NonNullable<Json>
          mailboxes: number
          management_consent_at: string | null
          management_plan: string | null
          management_status: string
          management_subscription_id: string | null
          needs_review: boolean
          package: string
          paid_at: string | null
          paid_cents: number | null
          payment_status: string
          phone: string | null
          price_lines: NonNullable<Json>
          primary_address: string | null
          provider: string
          provider_plan: string | null
          purchase_auth: Json | null
          purchase_auth_at: string | null
          purchase_mode: string
          quote_cents: number | null
          quote_note: string | null
          request_number: string
          review_reasons: string[]
          service_status: string
          standalone_domain: boolean
          stripe_customer_id: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          third_party_ack_at: string | null
          third_party_budget_cents: number
          third_party_lines: NonNullable<Json>
          third_party_snapshot: Json | null
          total_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token_hash: string
          business_name: string
          checklist?: NonNullable<Json>
          completed_at?: string | null
          completion_record?: Json | null
          contact_email: string
          created_at?: string
          customer_action_message?: string | null
          extra_devices?: number
          fulfillment_stage?: string
          full_name: string
          handoff?: NonNullable<Json>
          handoff_customer_actions?: string | null
          handoff_manual_review?: boolean
          id?: string
          intake?: NonNullable<Json>
          mailboxes?: number
          management_consent_at?: string | null
          management_plan?: string | null
          management_status?: string
          management_subscription_id?: string | null
          needs_review?: boolean
          package: string
          paid_at?: string | null
          paid_cents?: number | null
          payment_status?: string
          phone?: string | null
          price_lines?: NonNullable<Json>
          primary_address?: string | null
          provider: string
          provider_plan?: string | null
          purchase_auth?: Json | null
          purchase_auth_at?: string | null
          purchase_mode?: string
          quote_cents?: number | null
          quote_note?: string | null
          request_number?: string
          review_reasons?: string[]
          service_status?: string
          standalone_domain?: boolean
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          third_party_ack_at?: string | null
          third_party_budget_cents?: number
          third_party_lines?: NonNullable<Json>
          third_party_snapshot?: Json | null
          total_cents?: number
          updated_at?: string
        }
        Update: {
          access_token_hash?: string
          business_name?: string
          checklist?: NonNullable<Json>
          completed_at?: string | null
          completion_record?: Json | null
          contact_email?: string
          created_at?: string
          customer_action_message?: string | null
          extra_devices?: number
          fulfillment_stage?: string
          full_name?: string
          handoff?: NonNullable<Json>
          handoff_customer_actions?: string | null
          handoff_manual_review?: boolean
          id?: string
          intake?: NonNullable<Json>
          mailboxes?: number
          management_consent_at?: string | null
          management_plan?: string | null
          management_status?: string
          management_subscription_id?: string | null
          needs_review?: boolean
          package?: string
          paid_at?: string | null
          paid_cents?: number | null
          payment_status?: string
          phone?: string | null
          price_lines?: NonNullable<Json>
          primary_address?: string | null
          provider?: string
          provider_plan?: string | null
          purchase_auth?: Json | null
          purchase_auth_at?: string | null
          purchase_mode?: string
          quote_cents?: number | null
          quote_note?: string | null
          request_number?: string
          review_reasons?: string[]
          service_status?: string
          standalone_domain?: boolean
          stripe_customer_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          third_party_ack_at?: string | null
          third_party_budget_cents?: number
          third_party_lines?: NonNullable<Json>
          third_party_snapshot?: Json | null
          total_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      feature_requests: {
        Row: {
          created_at: string
          current_process: string | null
          desired_outcome: string | null
          existing_software: string | null
          id: string
          internal_notes: string | null
          merchant_id: string | null
          needed: string | null
          problem: string
          source_module: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_process?: string | null
          desired_outcome?: string | null
          existing_software?: string | null
          id?: string
          internal_notes?: string | null
          merchant_id?: string | null
          needed?: string | null
          problem: string
          source_module?: string | null
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          current_process?: string | null
          desired_outcome?: string | null
          existing_software?: string | null
          id?: string
          internal_notes?: string | null
          merchant_id?: string | null
          needed?: string | null
          problem?: string
          source_module?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      hero_products: {
        Row: {
          accent_hsl: string
          attribution: string | null
          category: string | null
          created_at: string
          cta_primary_href: string | null
          cta_primary_label: string | null
          cta_secondary_href: string | null
          cta_secondary_label: string | null
          description: string
          desktop_image_url: string | null
          display_order: number
          eyebrow: string
          headline: string
          id: string
          is_active: boolean
          is_featured: boolean
          layout: string
          logo_text: string | null
          media_video_url: string | null
          mobile_image_url: string | null
          name: string
          nav_label: string
          slug: string
          treatment: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent_hsl?: string
          attribution?: string | null
          category?: string | null
          created_at?: string
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          description?: string
          desktop_image_url?: string | null
          display_order?: number
          eyebrow: string
          headline: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          layout?: string
          logo_text?: string | null
          media_video_url?: string | null
          mobile_image_url?: string | null
          name: string
          nav_label: string
          slug: string
          treatment?: string
          updated_at?: string
        }
        Update: {
          accent_hsl?: string
          attribution?: string | null
          category?: string | null
          created_at?: string
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          description?: string
          desktop_image_url?: string | null
          display_order?: number
          eyebrow?: string
          headline?: string
          id?: string
          is_active?: boolean
          is_featured?: boolean
          layout?: string
          logo_text?: string | null
          media_video_url?: string | null
          mobile_image_url?: string | null
          name?: string
          nav_label?: string
          slug?: string
          treatment?: string
          updated_at?: string
        }
        Relationships: []
      }
      inquiry_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          job_id: string
          merchant_id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          job_id: string
          merchant_id: string
          sender: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          job_id?: string
          merchant_id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "inquiry_messages_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "merchant_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inquiry_messages_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      kc_article_tags: {
        Row: {
          article_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          tag_id: string
        }
        Update: {
          article_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kc_article_tags_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "kc_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kc_article_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "kc_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      kc_article_views: {
        Row: {
          article_id: string
          created_at: string
          id: string
          viewer_hash: string | null
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          viewer_hash?: string | null
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          viewer_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kc_article_views_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "kc_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      kc_articles: {
        Row: {
          author: string | null
          body: string
          body_doc: Json | null
          body_format: string
          canonical_url: string | null
          created_at: string
          document_url: string | null
          focus_keyword: string | null
          hero_image_url: string | null
          id: string
          is_featured: boolean
          noindex: boolean
          og_description: string | null
          og_image_url: string | null
          og_title: string | null
          published_at: string | null
          read_minutes: number
          related_link_href: string | null
          related_link_label: string | null
          section_id: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["kc_article_status"]
          summary: string | null
          title: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          body?: string
          body_doc?: Json | null
          body_format?: string
          canonical_url?: string | null
          created_at?: string
          document_url?: string | null
          focus_keyword?: string | null
          hero_image_url?: string | null
          id?: string
          is_featured?: boolean
          noindex?: boolean
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          read_minutes?: number
          related_link_href?: string | null
          related_link_label?: string | null
          section_id: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["kc_article_status"]
          summary?: string | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          author?: string | null
          body?: string
          body_doc?: Json | null
          body_format?: string
          canonical_url?: string | null
          created_at?: string
          document_url?: string | null
          focus_keyword?: string | null
          hero_image_url?: string | null
          id?: string
          is_featured?: boolean
          noindex?: boolean
          og_description?: string | null
          og_image_url?: string | null
          og_title?: string | null
          published_at?: string | null
          read_minutes?: number
          related_link_href?: string | null
          related_link_label?: string | null
          section_id?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["kc_article_status"]
          summary?: string | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "kc_articles_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "kc_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      kc_attachments: {
        Row: {
          article_id: string
          created_at: string
          file_type: string | null
          file_url: string
          id: string
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          file_type?: string | null
          file_url: string
          id?: string
          label: string
          sort_order?: number
        }
        Update: {
          article_id?: string
          created_at?: string
          file_type?: string | null
          file_url?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "kc_attachments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "kc_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      kc_sections: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_visible: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_visible?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_visible?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      kc_tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      legal_acceptances: {
        Row: {
          accepted_at: string
          content_hash: string
          document_id: string
          id: string
          method: string
          user_id: string
          version_id: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          content_hash: string
          document_id: string
          id?: string
          method: string
          user_id: string
          version_id: string
          workspace_id?: string | null
        }
        Update: {
          accepted_at?: string
          content_hash?: string
          document_id?: string
          id?: string
          method?: string
          user_id?: string
          version_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "legal_acceptances_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_acceptances_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "legal_document_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_document_versions: {
        Row: {
          approval_note: string | null
          approved_by: string | null
          content: string
          content_hash: string
          created_at: string
          document_id: string
          effective_date: string | null
          id: string
          published_at: string | null
          requires_reacceptance: boolean
          status: string
          version: string
        }
        ComputedFields: never
        Insert: {
          approval_note?: string | null
          approved_by?: string | null
          content: string
          content_hash?: string
          created_at?: string
          document_id: string
          effective_date?: string | null
          id?: string
          published_at?: string | null
          requires_reacceptance?: boolean
          status?: string
          version: string
        }
        Update: {
          approval_note?: string | null
          approved_by?: string | null
          content?: string
          content_hash?: string
          created_at?: string
          document_id?: string
          effective_date?: string | null
          id?: string
          published_at?: string | null
          requires_reacceptance?: boolean
          status?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_documents: {
        Row: {
          created_at: string
          id: string
          slug: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          slug: string
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          slug?: string
          title?: string
        }
        Relationships: []
      }
      local_candidates: {
        Row: {
          affiliation_note: string | null
          batch_id: string | null
          business_name: string | null
          category: string | null
          city: string | null
          created_at: string
          created_by: string | null
          cuisines: string[]
          description: string | null
          dup_decision: string | null
          hours_text: string | null
          id: string
          idempotency_key: string | null
          is_sample: boolean
          market_id: string | null
          match_candidate_id: string | null
          match_kind: string | null
          match_profile_id: string | null
          name_key: string | null
          observed_at: string | null
          offers_delivery: boolean | null
          offers_pickup: boolean | null
          phone_norm: string | null
          postal_code: string | null
          public_email: string | null
          public_phone: string | null
          published_profile_id: string | null
          region: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          service_area: string | null
          social_links: NonNullable<Json>
          source_type: string | null
          source_url: string | null
          status: string
          submitter_affiliation: string | null
          submitter_email: string | null
          submitter_name: string | null
          updated_at: string
          website_domain: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          affiliation_note?: string | null
          batch_id?: string | null
          business_name?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          cuisines?: string[]
          description?: string | null
          dup_decision?: string | null
          hours_text?: string | null
          id?: string
          idempotency_key?: string | null
          is_sample?: boolean
          market_id?: string | null
          match_candidate_id?: string | null
          match_kind?: string | null
          match_profile_id?: string | null
          name_key?: string | null
          observed_at?: string | null
          offers_delivery?: boolean | null
          offers_pickup?: boolean | null
          phone_norm?: string | null
          postal_code?: string | null
          public_email?: string | null
          public_phone?: string | null
          published_profile_id?: string | null
          region?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_area?: string | null
          social_links?: NonNullable<Json>
          source_type?: string | null
          source_url?: string | null
          status?: string
          submitter_affiliation?: string | null
          submitter_email?: string | null
          submitter_name?: string | null
          updated_at?: string
          website_domain?: string | null
          website_url?: string | null
        }
        Update: {
          affiliation_note?: string | null
          batch_id?: string | null
          business_name?: string | null
          category?: string | null
          city?: string | null
          created_at?: string
          created_by?: string | null
          cuisines?: string[]
          description?: string | null
          dup_decision?: string | null
          hours_text?: string | null
          id?: string
          idempotency_key?: string | null
          is_sample?: boolean
          market_id?: string | null
          match_candidate_id?: string | null
          match_kind?: string | null
          match_profile_id?: string | null
          name_key?: string | null
          observed_at?: string | null
          offers_delivery?: boolean | null
          offers_pickup?: boolean | null
          phone_norm?: string | null
          postal_code?: string | null
          public_email?: string | null
          public_phone?: string | null
          published_profile_id?: string | null
          region?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_area?: string | null
          social_links?: NonNullable<Json>
          source_type?: string | null
          source_url?: string | null
          status?: string
          submitter_affiliation?: string | null
          submitter_email?: string | null
          submitter_name?: string | null
          updated_at?: string
          website_domain?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "local_candidates_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "local_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "local_candidates_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "local_markets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "local_candidates_match_candidate_id_fkey"
            columns: ["match_candidate_id"]
            isOneToOne: false
            referencedRelation: "local_candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "local_candidates_match_profile_id_fkey"
            columns: ["match_profile_id"]
            isOneToOne: false
            referencedRelation: "merchant_local_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "local_candidates_published_profile_id_fkey"
            columns: ["published_profile_id"]
            isOneToOne: false
            referencedRelation: "merchant_local_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      local_claims: {
        Row: {
          contact_name: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          evidence: string | null
          id: string
          profile_id: string
          role: string | null
          status: string
          user_email: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          contact_name: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          evidence?: string | null
          id?: string
          profile_id: string
          role?: string | null
          status?: string
          user_email?: string | null
          user_id: string
        }
        Update: {
          contact_name?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          evidence?: string | null
          id?: string
          profile_id?: string
          role?: string | null
          status?: string
          user_email?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "local_claims_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "merchant_local_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      local_field_evidence: {
        Row: {
          candidate_id: string
          created_at: string
          excerpt: string | null
          expires_at: string | null
          field: string
          id: string
          method: string
          quality: string
          retrieved_at: string
          source_url: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          excerpt?: string | null
          expires_at?: string | null
          field: string
          id?: string
          method?: string
          quality?: string
          retrieved_at?: string
          source_url?: string | null
          value?: string | null
        }
        Update: {
          candidate_id?: string
          created_at?: string
          excerpt?: string | null
          expires_at?: string | null
          field?: string
          id?: string
          method?: string
          quality?: string
          retrieved_at?: string
          source_url?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "local_field_evidence_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "local_candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      local_import_batches: {
        Row: {
          created_at: string
          created_by: string | null
          file_hash: string | null
          filename: string | null
          id: string
          kind: string
          market_id: string | null
          row_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          file_hash?: string | null
          filename?: string | null
          id?: string
          kind: string
          market_id?: string | null
          row_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_hash?: string | null
          filename?: string | null
          id?: string
          kind?: string
          market_id?: string | null
          row_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "local_import_batches_market_id_fkey"
            columns: ["market_id"]
            isOneToOne: false
            referencedRelation: "local_markets"
            referencedColumns: ["id"]
          },
        ]
      }
      local_importer_settings: {
        Row: {
          credits_used_week: number
          csv_max_rows: number
          daily_page_limit: number
          dispatch_paused: boolean
          evidence_retention_days: number
          freshness_days: number
          freshness_enabled: boolean
          id: number
          kill_switch: boolean
          max_domains_per_batch: number
          max_pages_per_domain: number
          min_delay_seconds: number
          pages_used_today: number
          provider_retention_days: number
          recrawl_cooldown_days: number
          updated_at: string
          usage_date: string
          usage_week: string | null
          weekly_credit_limit: number
        }
        ComputedFields: never
        Insert: {
          credits_used_week?: number
          csv_max_rows?: number
          daily_page_limit?: number
          dispatch_paused?: boolean
          evidence_retention_days?: number
          freshness_days?: number
          freshness_enabled?: boolean
          id?: number
          kill_switch?: boolean
          max_domains_per_batch?: number
          max_pages_per_domain?: number
          min_delay_seconds?: number
          pages_used_today?: number
          provider_retention_days?: number
          recrawl_cooldown_days?: number
          updated_at?: string
          usage_date?: string
          usage_week?: string | null
          weekly_credit_limit?: number
        }
        Update: {
          credits_used_week?: number
          csv_max_rows?: number
          daily_page_limit?: number
          dispatch_paused?: boolean
          evidence_retention_days?: number
          freshness_days?: number
          freshness_enabled?: boolean
          id?: number
          kill_switch?: boolean
          max_domains_per_batch?: number
          max_pages_per_domain?: number
          min_delay_seconds?: number
          pages_used_today?: number
          provider_retention_days?: number
          recrawl_cooldown_days?: number
          updated_at?: string
          usage_date?: string
          usage_week?: string | null
          weekly_credit_limit?: number
        }
        Relationships: []
      }
      local_jobs: {
        Row: {
          attempts: number
          batch_id: string | null
          candidate_id: string | null
          created_at: string
          id: string
          idempotency_key: string | null
          kind: string
          last_error: string | null
          lease_until: string | null
          max_pages: number
          next_attempt_at: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          batch_id?: string | null
          candidate_id?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string | null
          kind?: string
          last_error?: string | null
          lease_until?: string | null
          max_pages?: number
          next_attempt_at?: string
          state?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          batch_id?: string | null
          candidate_id?: string | null
          created_at?: string
          id?: string
          idempotency_key?: string | null
          kind?: string
          last_error?: string | null
          lease_until?: string | null
          max_pages?: number
          next_attempt_at?: string
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "local_jobs_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "local_import_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "local_jobs_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "local_candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      local_markets: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          state: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          state?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          state?: string
        }
        Relationships: []
      }
      local_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_notes: string | null
          email: string
          id: string
          kind: string
          message: string
          name: string | null
          profile_id: string | null
          profile_slug: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          email: string
          id?: string
          kind: string
          message: string
          name?: string | null
          profile_id?: string | null
          profile_slug?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_notes?: string | null
          email?: string
          id?: string
          kind?: string
          message?: string
          name?: string | null
          profile_id?: string | null
          profile_slug?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "local_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "merchant_local_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      local_sources: {
        Row: {
          allowed_paths: string[]
          created_at: string
          domain: string
          excluded_paths: string[]
          id: string
          min_delay_seconds: number
          notes: string | null
          permitted_fields: string[]
          reviewed_at: string | null
          reviewed_by: string | null
          source_type: string
          status: string
          updated_at: string
          usage_evidence: string | null
        }
        ComputedFields: never
        Insert: {
          allowed_paths?: string[]
          created_at?: string
          domain: string
          excluded_paths?: string[]
          id?: string
          min_delay_seconds?: number
          notes?: string | null
          permitted_fields?: string[]
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          usage_evidence?: string | null
        }
        Update: {
          allowed_paths?: string[]
          created_at?: string
          domain?: string
          excluded_paths?: string[]
          id?: string
          min_delay_seconds?: number
          notes?: string | null
          permitted_fields?: string[]
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_type?: string
          status?: string
          updated_at?: string
          usage_evidence?: string | null
        }
        Relationships: []
      }
      local_suppressions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          key: string
          kind: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          key: string
          kind: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          key?: string
          kind?: string
          reason?: string | null
        }
        Relationships: []
      }
      marketing_campaigns: {
        Row: {
          body: string
          created_at: string
          id: string
          merchant_id: string
          recipient_count: number
          sent_at: string | null
          status: string
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          merchant_id: string
          recipient_count?: number
          sent_at?: string | null
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          merchant_id?: string
          recipient_count?: number
          sent_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_subscribers: {
        Row: {
          consent_at: string
          created_at: string
          email: string
          id: string
          merchant_id: string
          name: string | null
          source: string
          unsubscribe_token: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          consent_at?: string
          created_at?: string
          email: string
          id?: string
          merchant_id: string
          name?: string | null
          source?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
        }
        Update: {
          consent_at?: string
          created_at?: string
          email?: string
          id?: string
          merchant_id?: string
          name?: string | null
          source?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_subscribers_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_agreements: {
        Row: {
          accepted_at: string
          created_at: string
          document: string
          id: string
          merchant_id: string | null
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          created_at?: string
          document: string
          id?: string
          merchant_id?: string | null
          user_id: string
          version: string
        }
        Update: {
          accepted_at?: string
          created_at?: string
          document?: string
          id?: string
          merchant_id?: string | null
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_agreements_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_calendar_links: {
        Row: {
          account_email: string | null
          calendar_id: string | null
          calendar_name: string | null
          created_at: string
          id: string
          merchant_id: string
          provider: string
          reconnect_required: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_email?: string | null
          calendar_id?: string | null
          calendar_name?: string | null
          created_at?: string
          id?: string
          merchant_id: string
          provider: string
          reconnect_required?: boolean
          updated_at?: string
        }
        Update: {
          account_email?: string | null
          calendar_id?: string | null
          calendar_name?: string | null
          created_at?: string
          id?: string
          merchant_id?: string
          provider?: string
          reconnect_required?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_calendar_links_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_customer_merges: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          kept_id: string
          merchant_id: string
          merged_id: string
          merged_snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kept_id: string
          merchant_id: string
          merged_id: string
          merged_snapshot: NonNullable<Json>
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kept_id?: string
          merchant_id?: string
          merged_id?: string
          merged_snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "merchant_customer_merges_kept_id_fkey"
            columns: ["kept_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_customer_merges_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_customer_merges_merged_id_fkey"
            columns: ["merged_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_customer_notes: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          customer_id: string
          id: string
          merchant_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          customer_id: string
          id?: string
          merchant_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          customer_id?: string
          id?: string
          merchant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_customer_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_customer_notes_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_customers: {
        Row: {
          address: string | null
          archived_at: string | null
          created_at: string
          deal_value_cents: number | null
          email: string | null
          email_norm: string | null
          follow_up_on: string | null
          id: string
          last_activity_at: string | null
          merchant_id: string
          merged_into: string | null
          name: string
          notes: string | null
          phone: string | null
          phone_norm: string | null
          pipeline_stage: string | null
          source: string
          tags: string[]
          total_spent_cents: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          archived_at?: string | null
          created_at?: string
          deal_value_cents?: number | null
          email?: string | null
          email_norm?: string | null
          follow_up_on?: string | null
          id?: string
          last_activity_at?: string | null
          merchant_id: string
          merged_into?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          phone_norm?: string | null
          pipeline_stage?: string | null
          source?: string
          tags?: string[]
          total_spent_cents?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          created_at?: string
          deal_value_cents?: number | null
          email?: string | null
          email_norm?: string | null
          follow_up_on?: string | null
          id?: string
          last_activity_at?: string | null
          merchant_id?: string
          merged_into?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          phone_norm?: string | null
          pipeline_stage?: string | null
          source?: string
          tags?: string[]
          total_spent_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_customers_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_customers_merged_into_fkey"
            columns: ["merged_into"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_document_shares: {
        Row: {
          created_at: string
          document_id: string
          expires_at: string
          id: string
          merchant_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id: string
          expires_at: string
          id?: string
          merchant_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          document_id?: string
          expires_at?: string
          id?: string
          merchant_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_document_shares_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "merchant_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_document_shares_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_documents: {
        Row: {
          content_type: string | null
          created_at: string
          folder: string
          id: string
          merchant_id: string
          name: string
          size_bytes: number
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          folder?: string
          id?: string
          merchant_id: string
          name: string
          size_bytes?: number
          storage_path: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          folder?: string
          id?: string
          merchant_id?: string
          name?: string
          size_bytes?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_documents_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_inquiry_opens: {
        Row: {
          day: string
          merchant_id: string
          opens: number
          product_id: string | null
        }
        ComputedFields: never
        Insert: {
          day?: string
          merchant_id: string
          opens?: number
          product_id?: string | null
        }
        Update: {
          day?: string
          merchant_id?: string
          opens?: number
          product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_inquiry_opens_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_inquiry_opens_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "merchant_products"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_invoices: {
        Row: {
          amount_cents: number
          checkout_attempt: string | null
          checkout_expires_at: string | null
          checkout_params: Json | null
          created_at: string
          due_at: string | null
          fee_breakdown: Json | null
          fee_refunded_cents: number
          fee_schedule_id: string | null
          fee_volume_start_cents: number | null
          id: string
          job_id: string | null
          kind: string
          merchant_id: string
          paid_at: string | null
          platform_fee_bps: number | null
          platform_fee_cents: number | null
          public_token: string
          quote_id: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          checkout_attempt?: string | null
          checkout_expires_at?: string | null
          checkout_params?: Json | null
          created_at?: string
          due_at?: string | null
          fee_breakdown?: Json | null
          fee_refunded_cents?: number
          fee_schedule_id?: string | null
          fee_volume_start_cents?: number | null
          id?: string
          job_id?: string | null
          kind?: string
          merchant_id: string
          paid_at?: string | null
          platform_fee_bps?: number | null
          platform_fee_cents?: number | null
          public_token?: string
          quote_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          checkout_attempt?: string | null
          checkout_expires_at?: string | null
          checkout_params?: Json | null
          created_at?: string
          due_at?: string | null
          fee_breakdown?: Json | null
          fee_refunded_cents?: number
          fee_schedule_id?: string | null
          fee_volume_start_cents?: number | null
          id?: string
          job_id?: string | null
          kind?: string
          merchant_id?: string
          paid_at?: string | null
          platform_fee_bps?: number | null
          platform_fee_cents?: number | null
          public_token?: string
          quote_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_invoices_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "merchant_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_invoices_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_invoices_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "merchant_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_job_calendar_events: {
        Row: {
          attempts: number
          external_event_id: string | null
          id: string
          job_id: string
          last_error: string | null
          merchant_id: string
          provider: string
          sync_status: string
          synced_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          external_event_id?: string | null
          id?: string
          job_id: string
          last_error?: string | null
          merchant_id: string
          provider: string
          sync_status?: string
          synced_at?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          external_event_id?: string | null
          id?: string
          job_id?: string
          last_error?: string | null
          merchant_id?: string
          provider?: string
          sync_status?: string
          synced_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_job_calendar_events_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "merchant_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_job_calendar_events_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_jobs: {
        Row: {
          attachment_paths: string[]
          created_at: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string
          customer_notes: string | null
          customer_phone: string | null
          form_responses: NonNullable<Json>
          id: string
          internal_notes: string | null
          merchant_id: string
          merchant_unread_count: number
          preferred_date: string | null
          problem_description: string | null
          product_id: string | null
          public_token: string
          quantity: number | null
          read_at: string | null
          reference: string | null
          request_status: string
          request_type: string | null
          scheduled_for: string | null
          scheduled_window: string | null
          service_address: string | null
          service_id: string | null
          status: Database["public"]["Enums"]["job_status"]
          title: string
          total_cents: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachment_paths?: string[]
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name: string
          customer_notes?: string | null
          customer_phone?: string | null
          form_responses?: NonNullable<Json>
          id?: string
          internal_notes?: string | null
          merchant_id: string
          merchant_unread_count?: number
          preferred_date?: string | null
          problem_description?: string | null
          product_id?: string | null
          public_token?: string
          quantity?: number | null
          read_at?: string | null
          reference?: string | null
          request_status?: string
          request_type?: string | null
          scheduled_for?: string | null
          scheduled_window?: string | null
          service_address?: string | null
          service_id?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title: string
          total_cents?: number | null
          updated_at?: string
        }
        Update: {
          attachment_paths?: string[]
          created_at?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_notes?: string | null
          customer_phone?: string | null
          form_responses?: NonNullable<Json>
          id?: string
          internal_notes?: string | null
          merchant_id?: string
          merchant_unread_count?: number
          preferred_date?: string | null
          problem_description?: string | null
          product_id?: string | null
          public_token?: string
          quantity?: number | null
          read_at?: string | null
          reference?: string | null
          request_status?: string
          request_type?: string | null
          scheduled_for?: string | null
          scheduled_window?: string | null
          service_address?: string | null
          service_id?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          total_cents?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_jobs_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_jobs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "merchant_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_jobs_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "merchant_services"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_local_profiles: {
        Row: {
          category: string | null
          city: string | null
          created_at: string
          cuisines: string[]
          display_name: string | null
          featured_image_url: string | null
          featured_rank: number
          gallery_urls: string[]
          hours_text: string | null
          id: string
          is_featured: boolean
          is_listed: boolean
          is_sample: boolean
          last_checked_at: string | null
          logo_url: string | null
          merchant_id: string | null
          name_key: string | null
          offers_delivery: boolean | null
          offers_pickup: boolean | null
          ownership_status: string
          phone_norm: string | null
          postal_code: string | null
          public_email: string | null
          public_phone: string | null
          region: string | null
          service_area_label: string | null
          slug: string | null
          social_links: NonNullable<Json>
          source_kind: string
          tagline: string | null
          updated_at: string
          website_domain: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          city?: string | null
          created_at?: string
          cuisines?: string[]
          display_name?: string | null
          featured_image_url?: string | null
          featured_rank?: number
          gallery_urls?: string[]
          hours_text?: string | null
          id?: string
          is_featured?: boolean
          is_listed?: boolean
          is_sample?: boolean
          last_checked_at?: string | null
          logo_url?: string | null
          merchant_id?: string | null
          name_key?: string | null
          offers_delivery?: boolean | null
          offers_pickup?: boolean | null
          ownership_status?: string
          phone_norm?: string | null
          postal_code?: string | null
          public_email?: string | null
          public_phone?: string | null
          region?: string | null
          service_area_label?: string | null
          slug?: string | null
          social_links?: NonNullable<Json>
          source_kind?: string
          tagline?: string | null
          updated_at?: string
          website_domain?: string | null
          website_url?: string | null
        }
        Update: {
          category?: string | null
          city?: string | null
          created_at?: string
          cuisines?: string[]
          display_name?: string | null
          featured_image_url?: string | null
          featured_rank?: number
          gallery_urls?: string[]
          hours_text?: string | null
          id?: string
          is_featured?: boolean
          is_listed?: boolean
          is_sample?: boolean
          last_checked_at?: string | null
          logo_url?: string | null
          merchant_id?: string | null
          name_key?: string | null
          offers_delivery?: boolean | null
          offers_pickup?: boolean | null
          ownership_status?: string
          phone_norm?: string | null
          postal_code?: string | null
          public_email?: string | null
          public_phone?: string | null
          region?: string | null
          service_area_label?: string | null
          slug?: string | null
          social_links?: NonNullable<Json>
          source_kind?: string
          tagline?: string | null
          updated_at?: string
          website_domain?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_local_profiles_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_media_assets: {
        Row: {
          alt_text: string
          bytes: number
          created_at: string
          deleting: boolean
          folder: string
          height: number
          id: string
          merchant_id: string
          mime_type: string
          name: string
          path: string
          preview_path: string | null
          width: number
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          bytes?: number
          created_at?: string
          deleting?: boolean
          folder?: string
          height?: number
          id?: string
          merchant_id: string
          mime_type: string
          name: string
          path: string
          preview_path?: string | null
          width?: number
        }
        Update: {
          alt_text?: string
          bytes?: number
          created_at?: string
          deleting?: boolean
          folder?: string
          height?: number
          id?: string
          merchant_id?: string
          mime_type?: string
          name?: string
          path?: string
          preview_path?: string | null
          width?: number
        }
        Relationships: [
          {
            foreignKeyName: "merchant_media_assets_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_module_subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          grace_until: string | null
          livemode: boolean
          merchant_id: string
          module_key: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          grace_until?: string | null
          livemode?: boolean
          merchant_id: string
          module_key: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          grace_until?: string | null
          livemode?: boolean
          merchant_id?: string
          module_key?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_module_subscriptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_modules: {
        Row: {
          admin_locked: boolean
          enabled: boolean
          id: string
          merchant_id: string
          module_key: string
          settings: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_locked?: boolean
          enabled?: boolean
          id?: string
          merchant_id: string
          module_key: string
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admin_locked?: boolean
          enabled?: boolean
          id?: string
          merchant_id?: string
          module_key?: string
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_modules_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_modules_module_key_fkey"
            columns: ["module_key"]
            isOneToOne: false
            referencedRelation: "sites_module_catalog"
            referencedColumns: ["module_key"]
          },
        ]
      }
      merchant_products: {
        Row: {
          action: string | null
          action_label: string | null
          availability: string
          category: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          merchant_id: string
          name: string
          price_cents: number
          storefront_id: string
          tax_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          action_label?: string | null
          availability?: string
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          merchant_id: string
          name: string
          price_cents?: number
          storefront_id: string
          tax_code?: string
          updated_at?: string
        }
        Update: {
          action?: string | null
          action_label?: string | null
          availability?: string
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          merchant_id?: string
          name?: string
          price_cents?: number
          storefront_id?: string
          tax_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_products_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_products_storefront_id_fkey"
            columns: ["storefront_id"]
            isOneToOne: false
            referencedRelation: "merchant_storefronts"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_promotions: {
        Row: {
          activated_at: string | null
          created_at: string
          duration_days: number
          eligible_volume_cents: number
          ended_reason: string | null
          expires_at: string | null
          fees_waived_cents: number
          id: string
          merchant_id: string
          normal_fee_bps: number
          promo_fee_bps: number
          promotion_id: string
          qualified_at: string
          start_trigger: string
          status: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          duration_days: number
          eligible_volume_cents?: number
          ended_reason?: string | null
          expires_at?: string | null
          fees_waived_cents?: number
          id?: string
          merchant_id: string
          normal_fee_bps: number
          promo_fee_bps: number
          promotion_id: string
          qualified_at?: string
          start_trigger: string
          status?: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          duration_days?: number
          eligible_volume_cents?: number
          ended_reason?: string | null
          expires_at?: string | null
          fees_waived_cents?: number
          id?: string
          merchant_id?: string
          normal_fee_bps?: number
          promo_fee_bps?: number
          promotion_id?: string
          qualified_at?: string
          start_trigger?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_promotions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_promotions_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "orders_promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_quotes: {
        Row: {
          approved_at: string | null
          created_at: string
          declined_at: string | null
          deposit_cents: number
          expires_at: string | null
          id: string
          job_id: string | null
          line_items: NonNullable<Json>
          merchant_id: string
          message: string | null
          public_token: string
          sent_at: string | null
          status: Database["public"]["Enums"]["quote_status"]
          subtotal_cents: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          declined_at?: string | null
          deposit_cents?: number
          expires_at?: string | null
          id?: string
          job_id?: string | null
          line_items?: NonNullable<Json>
          merchant_id: string
          message?: string | null
          public_token?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_cents?: number
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          declined_at?: string | null
          deposit_cents?: number
          expires_at?: string | null
          id?: string
          job_id?: string | null
          line_items?: NonNullable<Json>
          merchant_id?: string
          message?: string | null
          public_token?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["quote_status"]
          subtotal_cents?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_quotes_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "merchant_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_quotes_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_services: {
        Row: {
          action: string | null
          action_label: string | null
          category: string | null
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          kind: string
          merchant_id: string
          name: string
          price_cents: number | null
          price_is_starting: boolean
          unit: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          action_label?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          kind?: string
          merchant_id: string
          name: string
          price_cents?: number | null
          price_is_starting?: boolean
          unit?: string | null
          updated_at?: string
        }
        Update: {
          action?: string | null
          action_label?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          kind?: string
          merchant_id?: string
          name?: string
          price_cents?: number | null
          price_is_starting?: boolean
          unit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_services_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_storefronts: {
        Row: {
          created_at: string
          currency: string
          customer_fee_share_bps: number
          default_action: string | null
          delivery_enabled: boolean
          delivery_fee_cents: number
          delivery_minimum_cents: number
          delivery_radius_miles: number | null
          delivery_tiers: NonNullable<Json>
          description: string | null
          hero_image_url: string | null
          hours: string | null
          id: string
          inquiry_cta: string
          inquiry_form: NonNullable<Json>
          is_published: boolean
          location: string | null
          logo_url: string | null
          merchant_id: string
          monogram: string | null
          name: string
          pickup_enabled: boolean
          pickup_info: string | null
          service_fee_cents: number
          service_fee_label: string
          slug: string
          status: Database["public"]["Enums"]["storefront_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          customer_fee_share_bps?: number
          default_action?: string | null
          delivery_enabled?: boolean
          delivery_fee_cents?: number
          delivery_minimum_cents?: number
          delivery_radius_miles?: number | null
          delivery_tiers?: NonNullable<Json>
          description?: string | null
          hero_image_url?: string | null
          hours?: string | null
          id?: string
          inquiry_cta?: string
          inquiry_form?: NonNullable<Json>
          is_published?: boolean
          location?: string | null
          logo_url?: string | null
          merchant_id: string
          monogram?: string | null
          name: string
          pickup_enabled?: boolean
          pickup_info?: string | null
          service_fee_cents?: number
          service_fee_label?: string
          slug: string
          status?: Database["public"]["Enums"]["storefront_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          customer_fee_share_bps?: number
          default_action?: string | null
          delivery_enabled?: boolean
          delivery_fee_cents?: number
          delivery_minimum_cents?: number
          delivery_radius_miles?: number | null
          delivery_tiers?: NonNullable<Json>
          description?: string | null
          hero_image_url?: string | null
          hours?: string | null
          id?: string
          inquiry_cta?: string
          inquiry_form?: NonNullable<Json>
          is_published?: boolean
          location?: string | null
          logo_url?: string | null
          merchant_id?: string
          monogram?: string | null
          name?: string
          pickup_enabled?: boolean
          pickup_info?: string | null
          service_fee_cents?: number
          service_fee_label?: string
          slug?: string
          status?: Database["public"]["Enums"]["storefront_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_storefronts_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_stripe_accounts: {
        Row: {
          charges_enabled: boolean
          created_at: string
          details_submitted: boolean
          id: string
          last_synced_at: string | null
          livemode: boolean
          merchant_id: string
          payout_status: Database["public"]["Enums"]["payout_status"]
          payouts_enabled: boolean
          requirements_disabled_reason: string | null
          requirements_due: NonNullable<Json>
          stripe_account_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          charges_enabled?: boolean
          created_at?: string
          details_submitted?: boolean
          id?: string
          last_synced_at?: string | null
          livemode?: boolean
          merchant_id: string
          payout_status?: Database["public"]["Enums"]["payout_status"]
          payouts_enabled?: boolean
          requirements_disabled_reason?: string | null
          requirements_due?: NonNullable<Json>
          stripe_account_id: string
          updated_at?: string
        }
        Update: {
          charges_enabled?: boolean
          created_at?: string
          details_submitted?: boolean
          id?: string
          last_synced_at?: string | null
          livemode?: boolean
          merchant_id?: string
          payout_status?: Database["public"]["Enums"]["payout_status"]
          payouts_enabled?: boolean
          requirements_disabled_reason?: string | null
          requirements_due?: NonNullable<Json>
          stripe_account_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_stripe_accounts_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_subscriptions: {
        Row: {
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          id: string
          interval: string
          livemode: boolean
          merchant_id: string
          plan_slug: string
          platform_fee_bps: number | null
          status: string
          stripe_checkout_session_id: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          id?: string
          interval?: string
          livemode?: boolean
          merchant_id: string
          plan_slug: string
          platform_fee_bps?: number | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          id?: string
          interval?: string
          livemode?: boolean
          merchant_id?: string
          plan_slug?: string
          platform_fee_bps?: number | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_subscriptions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_tasks: {
        Row: {
          created_at: string
          customer_id: string | null
          done_at: string | null
          due_on: string | null
          id: string
          merchant_id: string
          source: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          done_at?: string | null
          due_on?: string | null
          id?: string
          merchant_id: string
          source?: string
          title: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          done_at?: string | null
          due_on?: string | null
          id?: string
          merchant_id?: string
          source?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_tasks_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_tasks_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_welcome_emails: {
        Row: {
          kind: string
          merchant_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          kind?: string
          merchant_id: string
          sent_at?: string
        }
        Update: {
          kind?: string
          merchant_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_welcome_emails_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          accepting_orders: boolean
          address_line1: string | null
          address_line2: string | null
          booking_timezone: string
          business_name: string
          business_type: string | null
          city: string | null
          contact_email: string
          contact_name: string | null
          country: string
          created_at: string
          fee_share_override_bps: number | null
          id: string
          industry_slug: string
          inquiry_notify: boolean
          inquiry_notify_email: string | null
          inquiry_retention_months: number | null
          owner_id: string
          phone: string | null
          plan_slug: string
          postal_code: string | null
          purchase_models: string[]
          region: string | null
          relationship: string | null
          site_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepting_orders?: boolean
          address_line1?: string | null
          address_line2?: string | null
          booking_timezone?: string
          business_name: string
          business_type?: string | null
          city?: string | null
          contact_email: string
          contact_name?: string | null
          country?: string
          created_at?: string
          fee_share_override_bps?: number | null
          id?: string
          industry_slug?: string
          inquiry_notify?: boolean
          inquiry_notify_email?: string | null
          inquiry_retention_months?: number | null
          owner_id: string
          phone?: string | null
          plan_slug?: string
          postal_code?: string | null
          purchase_models?: string[]
          region?: string | null
          relationship?: string | null
          site_type?: string | null
          updated_at?: string
        }
        Update: {
          accepting_orders?: boolean
          address_line1?: string | null
          address_line2?: string | null
          booking_timezone?: string
          business_name?: string
          business_type?: string | null
          city?: string | null
          contact_email?: string
          contact_name?: string | null
          country?: string
          created_at?: string
          fee_share_override_bps?: number | null
          id?: string
          industry_slug?: string
          inquiry_notify?: boolean
          inquiry_notify_email?: string | null
          inquiry_retention_months?: number | null
          owner_id?: string
          phone?: string | null
          plan_slug?: string
          postal_code?: string | null
          purchase_models?: string[]
          region?: string | null
          relationship?: string | null
          site_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          interests: string[]
          prefs_token_expires_at: string | null
          prefs_token_hash: string | null
          source: string | null
          status: string
          unsubscribe_token: string
          unsubscribed_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          interests?: string[]
          prefs_token_expires_at?: string | null
          prefs_token_hash?: string | null
          source?: string | null
          status?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          interests?: string[]
          prefs_token_expires_at?: string | null
          prefs_token_hash?: string | null
          source?: string | null
          status?: string
          unsubscribe_token?: string
          unsubscribed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ops_alerts: {
        Row: {
          affected_system: string | null
          category: string
          created_at: string
          detail: string | null
          detected_at: string
          id: string
          link_path: string | null
          notified_at: string | null
          payload: NonNullable<Json>
          recommended_action: string | null
          resolved_at: string | null
          severity: Database["public"]["Enums"]["ops_alert_severity"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affected_system?: string | null
          category: string
          created_at?: string
          detail?: string | null
          detected_at?: string
          id?: string
          link_path?: string | null
          notified_at?: string | null
          payload?: NonNullable<Json>
          recommended_action?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["ops_alert_severity"]
          title: string
          updated_at?: string
        }
        Update: {
          affected_system?: string | null
          category?: string
          created_at?: string
          detail?: string | null
          detected_at?: string
          id?: string
          link_path?: string | null
          notified_at?: string | null
          payload?: NonNullable<Json>
          recommended_action?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["ops_alert_severity"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_brief_deliveries: {
        Row: {
          attempts: number
          created_at: string
          error: string | null
          id: string
          queued_at: string | null
          recipient: string
          report_id: string
          sent_at: string | null
          status: Database["public"]["Enums"]["ops_delivery_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          queued_at?: string | null
          recipient: string
          report_id: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["ops_delivery_status"]
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          queued_at?: string | null
          recipient?: string
          report_id?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["ops_delivery_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ops_brief_deliveries_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "ops_brief_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_brief_reports: {
        Row: {
          action_count: number
          created_at: string
          critical_count: number
          generated_by: string
          html: string | null
          id: string
          important_count: number
          is_test: boolean
          recipients: string[]
          report_date: string
          snapshot: NonNullable<Json>
          subject: string
          summary: string | null
          window_end: string
          window_label: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          action_count?: number
          created_at?: string
          critical_count?: number
          generated_by?: string
          html?: string | null
          id?: string
          important_count?: number
          is_test?: boolean
          recipients?: string[]
          report_date: string
          snapshot?: NonNullable<Json>
          subject: string
          summary?: string | null
          window_end: string
          window_label?: string
          window_start: string
        }
        Update: {
          action_count?: number
          created_at?: string
          critical_count?: number
          generated_by?: string
          html?: string | null
          id?: string
          important_count?: number
          is_test?: boolean
          recipients?: string[]
          report_date?: string
          snapshot?: NonNullable<Json>
          subject?: string
          summary?: string | null
          window_end?: string
          window_label?: string
          window_start?: string
        }
        Relationships: []
      }
      ops_brief_settings: {
        Row: {
          created_at: string
          custom_window_hours: number
          delivery_hour: number
          delivery_minute: number
          enabled: boolean
          id: string
          immediate_alerts: NonNullable<Json>
          modules: NonNullable<Json>
          recipients: string[]
          reporting_window: string
          sections: NonNullable<Json>
          singleton: boolean
          thresholds: NonNullable<Json>
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_window_hours?: number
          delivery_hour?: number
          delivery_minute?: number
          enabled?: boolean
          id?: string
          immediate_alerts?: NonNullable<Json>
          modules?: NonNullable<Json>
          recipients?: string[]
          reporting_window?: string
          sections?: NonNullable<Json>
          singleton?: boolean
          thresholds?: NonNullable<Json>
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_window_hours?: number
          delivery_hour?: number
          delivery_minute?: number
          enabled?: boolean
          id?: string
          immediate_alerts?: NonNullable<Json>
          modules?: NonNullable<Json>
          recipients?: string[]
          reporting_window?: string
          sections?: NonNullable<Json>
          singleton?: boolean
          thresholds?: NonNullable<Json>
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      ops_job_runs: {
        Row: {
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          job: string
          lease_until: string | null
          metadata: NonNullable<Json>
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          job: string
          lease_until?: string | null
          metadata?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          job?: string
          lease_until?: string | null
          metadata?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      order_conversations: {
        Row: {
          created_at: string
          customer_unread_count: number
          id: string
          last_message_at: string | null
          locked_at: string | null
          merchant_id: string
          merchant_unread_count: number
          order_id: string
          storefront_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_unread_count?: number
          id?: string
          last_message_at?: string | null
          locked_at?: string | null
          merchant_id: string
          merchant_unread_count?: number
          order_id: string
          storefront_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_unread_count?: number
          id?: string
          last_message_at?: string | null
          locked_at?: string | null
          merchant_id?: string
          merchant_unread_count?: number
          order_id?: string
          storefront_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_conversations_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_conversations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_conversations_storefront_id_fkey"
            columns: ["storefront_id"]
            isOneToOne: false
            referencedRelation: "merchant_storefronts"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total_cents: number
          name: string
          order_id: string
          product_id: string | null
          quantity: number
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total_cents: number
          name: string
          order_id: string
          product_id?: string | null
          quantity: number
          unit_price_cents: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total_cents?: number
          name?: string
          order_id?: string
          product_id?: string | null
          quantity?: number
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "merchant_products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          event_type: string | null
          id: string
          merchant_id: string
          read_at: string | null
          sender: string
          sender_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          event_type?: string | null
          id?: string
          merchant_id: string
          read_at?: string | null
          sender: string
          sender_user_id?: string | null
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          event_type?: string | null
          id?: string
          merchant_id?: string
          read_at?: string | null
          sender?: string
          sender_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "order_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_messages_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          currency: string
          customer_email: string
          customer_fee_cents: number
          customer_id: string | null
          customer_name: string
          customer_notes: string | null
          customer_phone: string | null
          customer_user_id: string | null
          delivery_address: string | null
          delivery_fee_cents: number
          failure_reason: string | null
          fee_breakdown: Json | null
          fee_refunded_cents: number
          fee_schedule_id: string | null
          fee_volume_start_cents: number | null
          fulfilment: Database["public"]["Enums"]["fulfilment_type"]
          id: string
          livemode: boolean
          merchant_fee_cents: number
          merchant_id: string
          merchant_promotion_id: string | null
          paid_at: string | null
          platform_fee_bps: number
          platform_fee_cents: number
          promo_waived_cents: number
          public_token: string
          reference: string | null
          service_fee_cents: number
          status: Database["public"]["Enums"]["order_status"]
          storefront_id: string
          stripe_account_id: string | null
          stripe_checkout_session_id: string | null
          stripe_fee_cents: number | null
          stripe_payment_intent_id: string | null
          subtotal_cents: number
          tax_cents: number
          tip_cents: number
          tip_paid_at: string | null
          tip_stripe_checkout_session_id: string | null
          tip_stripe_payment_intent_id: string | null
          total_cents: number
          updated_at: string
          order_conversation_lock_at: string | null
        }
        ComputedFields: "order_conversation_lock_at"
        Insert: {
          created_at?: string
          currency?: string
          customer_email: string
          customer_fee_cents?: number
          customer_id?: string | null
          customer_name: string
          customer_notes?: string | null
          customer_phone?: string | null
          customer_user_id?: string | null
          delivery_address?: string | null
          delivery_fee_cents?: number
          failure_reason?: string | null
          fee_breakdown?: Json | null
          fee_refunded_cents?: number
          fee_schedule_id?: string | null
          fee_volume_start_cents?: number | null
          fulfilment?: Database["public"]["Enums"]["fulfilment_type"]
          id?: string
          livemode?: boolean
          merchant_fee_cents?: number
          merchant_id: string
          merchant_promotion_id?: string | null
          paid_at?: string | null
          platform_fee_bps?: number
          platform_fee_cents?: number
          promo_waived_cents?: number
          public_token?: string
          reference?: string | null
          service_fee_cents?: number
          status?: Database["public"]["Enums"]["order_status"]
          storefront_id: string
          stripe_account_id?: string | null
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number | null
          stripe_payment_intent_id?: string | null
          subtotal_cents?: number
          tax_cents?: number
          tip_cents?: number
          tip_paid_at?: string | null
          tip_stripe_checkout_session_id?: string | null
          tip_stripe_payment_intent_id?: string | null
          total_cents?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          customer_email?: string
          customer_fee_cents?: number
          customer_id?: string | null
          customer_name?: string
          customer_notes?: string | null
          customer_phone?: string | null
          customer_user_id?: string | null
          delivery_address?: string | null
          delivery_fee_cents?: number
          failure_reason?: string | null
          fee_breakdown?: Json | null
          fee_refunded_cents?: number
          fee_schedule_id?: string | null
          fee_volume_start_cents?: number | null
          fulfilment?: Database["public"]["Enums"]["fulfilment_type"]
          id?: string
          livemode?: boolean
          merchant_fee_cents?: number
          merchant_id?: string
          merchant_promotion_id?: string | null
          paid_at?: string | null
          platform_fee_bps?: number
          platform_fee_cents?: number
          promo_waived_cents?: number
          public_token?: string
          reference?: string | null
          service_fee_cents?: number
          status?: Database["public"]["Enums"]["order_status"]
          storefront_id?: string
          stripe_account_id?: string | null
          stripe_checkout_session_id?: string | null
          stripe_fee_cents?: number | null
          stripe_payment_intent_id?: string | null
          subtotal_cents?: number
          tax_cents?: number
          tip_cents?: number
          tip_paid_at?: string | null
          tip_stripe_checkout_session_id?: string | null
          tip_stripe_payment_intent_id?: string | null
          total_cents?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "merchant_customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_merchant_promotion_id_fkey"
            columns: ["merchant_promotion_id"]
            isOneToOne: false
            referencedRelation: "merchant_promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_storefront_id_fkey"
            columns: ["storefront_id"]
            isOneToOne: false
            referencedRelation: "merchant_storefronts"
            referencedColumns: ["id"]
          },
        ]
      }
      orders_fee_reservations: {
        Row: {
          cents: number
          created_at: string
          id: string
          merchant_id: string
        }
        ComputedFields: never
        Insert: {
          cents: number
          created_at?: string
          id?: string
          merchant_id: string
        }
        Update: {
          cents?: number
          created_at?: string
          id?: string
          merchant_id?: string
        }
        Relationships: []
      }
      orders_fee_schedules: {
        Row: {
          activated_at: string | null
          activated_by: string | null
          created_at: string
          created_by: string | null
          effective_at: string | null
          id: string
          notes: string | null
          status: string
          tiers: NonNullable<Json>
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          activated_by?: string | null
          created_at?: string
          created_by?: string | null
          effective_at?: string | null
          id?: string
          notes?: string | null
          status?: string
          tiers: NonNullable<Json>
          updated_at?: string
          version?: number
        }
        Update: {
          activated_at?: string | null
          activated_by?: string | null
          created_at?: string
          created_by?: string | null
          effective_at?: string | null
          id?: string
          notes?: string | null
          status?: string
          tiers?: NonNullable<Json>
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      orders_industries: {
        Row: {
          created_at: string
          default_purchase_models: string[]
          description: string | null
          display_order: number
          group_label: string
          icon: string
          id: string
          is_active: boolean
          is_food: boolean
          modules: NonNullable<Json>
          name: string
          slug: string
          terminology: NonNullable<Json>
          updated_at: string
          workflow: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_purchase_models?: string[]
          description?: string | null
          display_order?: number
          group_label?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_food?: boolean
          modules?: NonNullable<Json>
          name: string
          slug: string
          terminology?: NonNullable<Json>
          updated_at?: string
          workflow?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          default_purchase_models?: string[]
          description?: string | null
          display_order?: number
          group_label?: string
          icon?: string
          id?: string
          is_active?: boolean
          is_food?: boolean
          modules?: NonNullable<Json>
          name?: string
          slug?: string
          terminology?: NonNullable<Json>
          updated_at?: string
          workflow?: NonNullable<Json>
        }
        Relationships: []
      }
      orders_plan_fee_changes: {
        Row: {
          created_at: string
          created_by: string | null
          effective_from: string
          id: string
          new_fee_bps: number
          old_fee_bps: number | null
          plan_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          new_fee_bps: number
          old_fee_bps?: number | null
          plan_id: string
          reason?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          new_fee_bps?: number
          old_fee_bps?: number | null
          plan_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_plan_fee_changes_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "orders_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      orders_plans: {
        Row: {
          annual_billing_active: boolean
          annual_note: string | null
          annual_price_cents: number | null
          badge: string | null
          created_at: string
          cta_href: string | null
          cta_label: string
          cta_secondary_href: string | null
          cta_secondary_label: string | null
          description: string
          display_order: number
          effective_from: string
          entitlements: NonNullable<Json>
          features: string[]
          fee_label: string | null
          id: string
          is_active: boolean
          is_public: boolean
          monthly_price_cents: number | null
          name: string
          platform_fee_bps: number | null
          positioning: string
          price_label: string | null
          requires_subscription: boolean
          slug: string
          stripe_price_annual_id: string | null
          stripe_price_monthly_id: string | null
          stripe_product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          annual_billing_active?: boolean
          annual_note?: string | null
          annual_price_cents?: number | null
          badge?: string | null
          created_at?: string
          cta_href?: string | null
          cta_label?: string
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          description?: string
          display_order?: number
          effective_from?: string
          entitlements?: NonNullable<Json>
          features?: string[]
          fee_label?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          monthly_price_cents?: number | null
          name: string
          platform_fee_bps?: number | null
          positioning?: string
          price_label?: string | null
          requires_subscription?: boolean
          slug: string
          stripe_price_annual_id?: string | null
          stripe_price_monthly_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string
        }
        Update: {
          annual_billing_active?: boolean
          annual_note?: string | null
          annual_price_cents?: number | null
          badge?: string | null
          created_at?: string
          cta_href?: string | null
          cta_label?: string
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          description?: string
          display_order?: number
          effective_from?: string
          entitlements?: NonNullable<Json>
          features?: string[]
          fee_label?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          monthly_price_cents?: number | null
          name?: string
          platform_fee_bps?: number | null
          positioning?: string
          price_label?: string | null
          requires_subscription?: boolean
          slug?: string
          stripe_price_annual_id?: string | null
          stripe_price_monthly_id?: string | null
          stripe_product_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      orders_promotions: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          duration_days: number
          eligibility: string
          fee_bps: number
          id: string
          message: string
          name: string
          selected_merchant_ids: string[]
          show_builder: boolean
          show_homepage: boolean
          show_onboarding: boolean
          signup_deadline: string | null
          start_trigger: string
          starts_at: string
          status: string
          terms: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          duration_days?: number
          eligibility?: string
          fee_bps?: number
          id?: string
          message?: string
          name: string
          selected_merchant_ids?: string[]
          show_builder?: boolean
          show_homepage?: boolean
          show_onboarding?: boolean
          signup_deadline?: string | null
          start_trigger?: string
          starts_at?: string
          status?: string
          terms?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          duration_days?: number
          eligibility?: string
          fee_bps?: number
          id?: string
          message?: string
          name?: string
          selected_merchant_ids?: string[]
          show_builder?: boolean
          show_homepage?: boolean
          show_onboarding?: boolean
          signup_deadline?: string | null
          start_trigger?: string
          starts_at?: string
          status?: string
          terms?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          id: string
          key: string
          request_count: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          request_count?: number
          window_start?: string
        }
        Update: {
          id?: string
          key?: string
          request_count?: number
          window_start?: string
        }
        Relationships: []
      }
      security_scans: {
        Row: {
          created_at: string
          domain: string
          id: string
          merchant_id: string
          results: NonNullable<Json>
          score: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          domain: string
          id?: string
          merchant_id: string
          results: NonNullable<Json>
          score: number
        }
        Update: {
          created_at?: string
          domain?: string
          id?: string
          merchant_id?: string
          results?: NonNullable<Json>
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "security_scans_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_audit: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          ok: boolean
          op: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          ok: boolean
          op: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          ok?: boolean
          op?: string
        }
        Relationships: []
      }
      senti_collections: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      senti_corrections: {
        Row: {
          action: string
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          relation_id: string | null
          session_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          relation_id?: string | null
          session_id: string
        }
        Update: {
          action?: string
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          relation_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_corrections_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "senti_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_dataset_versions: {
        Row: {
          created_at: string
          created_by: string | null
          dataset_id: string
          id: string
          notes: string
          record_count: number
          records: NonNullable<Json>
          schema: NonNullable<Json>
          splits: NonNullable<Json>
          version: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          dataset_id: string
          id?: string
          notes?: string
          record_count?: number
          records?: NonNullable<Json>
          schema?: NonNullable<Json>
          splits?: NonNullable<Json>
          version: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dataset_id?: string
          id?: string
          notes?: string
          record_count?: number
          records?: NonNullable<Json>
          schema?: NonNullable<Json>
          splits?: NonNullable<Json>
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_dataset_versions_dataset_id_fkey"
            columns: ["dataset_id"]
            isOneToOne: false
            referencedRelation: "senti_datasets"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_datasets: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          id: string
          name: string
          origin: string
          permissions: string
          synthetic: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name: string
          origin?: string
          permissions?: string
          synthetic?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          name?: string
          origin?: string
          permissions?: string
          synthetic?: boolean
        }
        Relationships: []
      }
      senti_engine_versions: {
        Row: {
          created_at: string
          description: string
          id: string
          kind: string
          public: boolean
          released_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id: string
          kind: string
          public?: boolean
          released_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          kind?: string
          public?: boolean
          released_at?: string | null
          status?: string
        }
        Relationships: []
      }
      senti_entities: {
        Row: {
          attributes: NonNullable<Json>
          id: string
          key: string
          kind: string
          label: string
          mentions: number
          session_id: string
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          id?: string
          key: string
          kind?: string
          label: string
          mentions?: number
          session_id: string
        }
        Update: {
          attributes?: NonNullable<Json>
          id?: string
          key?: string
          kind?: string
          label?: string
          mentions?: number
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_entities_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "senti_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_eval_results: {
        Row: {
          baseline: string
          category: string
          created_at: string
          dataset_version_id: string | null
          engine_version: string
          id: string
          metric: string
          n: number
          published: boolean
          run_id: string
          status: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          baseline: string
          category: string
          created_at?: string
          dataset_version_id?: string | null
          engine_version: string
          id?: string
          metric: string
          n?: number
          published?: boolean
          run_id: string
          status?: string
          value?: number | null
        }
        Update: {
          baseline?: string
          category?: string
          created_at?: string
          dataset_version_id?: string | null
          engine_version?: string
          id?: string
          metric?: string
          n?: number
          published?: boolean
          run_id?: string
          status?: string
          value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "senti_eval_results_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "senti_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_event_links: {
        Row: {
          after_creation: boolean
          created_at: string
          created_by: string | null
          decision: string
          evidence: string[]
          exploration_id: string
          id: string
          link_type: string
          note: string | null
          owner_id: string
          reasons: string[]
          source_id: string
          superseded_by: string | null
          version: number
          world_event_id: string
        }
        ComputedFields: never
        Insert: {
          after_creation?: boolean
          created_at?: string
          created_by?: string | null
          decision: string
          evidence?: string[]
          exploration_id: string
          id?: string
          link_type: string
          note?: string | null
          owner_id: string
          reasons?: string[]
          source_id: string
          superseded_by?: string | null
          version?: number
          world_event_id: string
        }
        Update: {
          after_creation?: boolean
          created_at?: string
          created_by?: string | null
          decision?: string
          evidence?: string[]
          exploration_id?: string
          id?: string
          link_type?: string
          note?: string | null
          owner_id?: string
          reasons?: string[]
          source_id?: string
          superseded_by?: string | null
          version?: number
          world_event_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_event_links_exploration_id_fkey"
            columns: ["exploration_id"]
            isOneToOne: false
            referencedRelation: "senti_explorations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_event_links_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "senti_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_event_links_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "senti_event_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_event_links_world_event_id_fkey"
            columns: ["world_event_id"]
            isOneToOne: false
            referencedRelation: "senti_world_events"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_events: {
        Row: {
          action: string | null
          actor_key: string | null
          attributes: NonNullable<Json>
          created_at: string
          event_type: string
          id: string
          occurred_at: string | null
          outcome: string | null
          passage_index: number | null
          polarity: number
          seq: number
          session_id: string
          source: string
          source_id: string | null
          target_key: string | null
          text: string
          time_hint: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          actor_key?: string | null
          attributes?: NonNullable<Json>
          created_at?: string
          event_type?: string
          id?: string
          occurred_at?: string | null
          outcome?: string | null
          passage_index?: number | null
          polarity?: number
          seq: number
          session_id: string
          source?: string
          source_id?: string | null
          target_key?: string | null
          text: string
          time_hint?: string | null
        }
        Update: {
          action?: string | null
          actor_key?: string | null
          attributes?: NonNullable<Json>
          created_at?: string
          event_type?: string
          id?: string
          occurred_at?: string | null
          outcome?: string | null
          passage_index?: number | null
          polarity?: number
          seq?: number
          session_id?: string
          source?: string
          source_id?: string | null
          target_key?: string | null
          text?: string
          time_hint?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "senti_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "senti_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_events_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "senti_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_experiments: {
        Row: {
          category: string
          config: NonNullable<Json>
          created_at: string
          created_by: string | null
          criteria: string
          dataset_version_id: string | null
          description: string
          engine_version: string | null
          hypothesis: string
          id: string
          name: string
          notes: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          criteria?: string
          dataset_version_id?: string | null
          description?: string
          engine_version?: string | null
          hypothesis?: string
          id?: string
          name: string
          notes?: string
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          criteria?: string
          dataset_version_id?: string | null
          description?: string
          engine_version?: string | null
          hypothesis?: string
          id?: string
          name?: string
          notes?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_experiments_dataset_version_id_fkey"
            columns: ["dataset_version_id"]
            isOneToOne: false
            referencedRelation: "senti_dataset_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_experiments_engine_version_fkey"
            columns: ["engine_version"]
            isOneToOne: false
            referencedRelation: "senti_engine_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_explorations: {
        Row: {
          collection_id: string | null
          created_at: string
          id: string
          owner_id: string
          session_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collection_id?: string | null
          created_at?: string
          id?: string
          owner_id: string
          session_id: string
          title: string
          updated_at?: string
        }
        Update: {
          collection_id?: string | null
          created_at?: string
          id?: string
          owner_id?: string
          session_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_explorations_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "senti_collections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_explorations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "senti_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_feedback: {
        Row: {
          created_at: string
          created_by: string
          evidence: NonNullable<Json>
          id: string
          kind: string
          rationale: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          evidence?: NonNullable<Json>
          id?: string
          kind: string
          rationale: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          created_by?: string
          evidence?: NonNullable<Json>
          id?: string
          kind?: string
          rationale?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      senti_hypotheses: {
        Row: {
          alternatives: NonNullable<Json>
          created_at: string
          created_by: string | null
          exploration_id: string | null
          id: string
          method: string
          missing_evidence: string | null
          rationale: string
          source_ids: string[]
          statement: string
          status: string
          supporting: NonNullable<Json>
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          alternatives?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          exploration_id?: string | null
          id?: string
          method?: string
          missing_evidence?: string | null
          rationale: string
          source_ids?: string[]
          statement: string
          status?: string
          supporting?: NonNullable<Json>
          updated_at?: string
          version?: number
        }
        Update: {
          alternatives?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          exploration_id?: string | null
          id?: string
          method?: string
          missing_evidence?: string | null
          rationale?: string
          source_ids?: string[]
          statement?: string
          status?: string
          supporting?: NonNullable<Json>
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      senti_hypothesis_versions: {
        Row: {
          created_at: string
          decided_by: string | null
          decision: string
          hypothesis_id: string
          id: string
          note: string | null
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_by?: string | null
          decision: string
          hypothesis_id: string
          id?: string
          note?: string | null
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          created_at?: string
          decided_by?: string | null
          decision?: string
          hypothesis_id?: string
          id?: string
          note?: string | null
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "senti_hypothesis_versions_hypothesis_id_fkey"
            columns: ["hypothesis_id"]
            isOneToOne: false
            referencedRelation: "senti_hypotheses"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_journal: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          experiment_id: string | null
          id: string
          kind: string
          published_update_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string
          created_at?: string
          experiment_id?: string | null
          id?: string
          kind?: string
          published_update_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          experiment_id?: string | null
          id?: string
          kind?: string
          published_update_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_journal_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "senti_experiments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_journal_published_update_id_fkey"
            columns: ["published_update_id"]
            isOneToOne: false
            referencedRelation: "senti_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_journal_revisions: {
        Row: {
          body: string
          created_at: string
          edited_by: string | null
          entry_id: string
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          edited_by?: string | null
          entry_id: string
          id?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          edited_by?: string | null
          entry_id?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_journal_revisions_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "senti_journal"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_milestones: {
        Row: {
          created_at: string
          description: string
          done_at: string | null
          id: string
          public: boolean
          sort: number
          status: string
          target: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          done_at?: string | null
          id?: string
          public?: boolean
          sort?: number
          status?: string
          target?: string | null
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          done_at?: string | null
          id?: string
          public?: boolean
          sort?: number
          status?: string
          target?: string | null
          title?: string
        }
        Relationships: []
      }
      senti_model_versions: {
        Row: {
          algorithm: string
          created_at: string
          created_by: string | null
          engine_version: string
          example_ids: NonNullable<Json>
          features: string[]
          id: string
          limitations: string | null
          metrics: NonNullable<Json>
          size_bytes: number | null
          status: string
          train_ms: number | null
          training_config: NonNullable<Json>
          version: number
          weights: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          algorithm: string
          created_at?: string
          created_by?: string | null
          engine_version: string
          example_ids: NonNullable<Json>
          features: string[]
          id?: string
          limitations?: string | null
          metrics?: NonNullable<Json>
          size_bytes?: number | null
          status?: string
          train_ms?: number | null
          training_config?: NonNullable<Json>
          version: number
          weights: NonNullable<Json>
        }
        Update: {
          algorithm?: string
          created_at?: string
          created_by?: string | null
          engine_version?: string
          example_ids?: NonNullable<Json>
          features?: string[]
          id?: string
          limitations?: string | null
          metrics?: NonNullable<Json>
          size_bytes?: number | null
          status?: string
          train_ms?: number | null
          training_config?: NonNullable<Json>
          version?: number
          weights?: NonNullable<Json>
        }
        Relationships: []
      }
      senti_models: {
        Row: {
          checkpoint: string | null
          created_at: string
          created_by: string | null
          dataset_version_id: string | null
          engine_version: string | null
          id: string
          name: string
          notes: string
          status: string
          training_config: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checkpoint?: string | null
          created_at?: string
          created_by?: string | null
          dataset_version_id?: string | null
          engine_version?: string | null
          id?: string
          name: string
          notes?: string
          status?: string
          training_config?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          checkpoint?: string | null
          created_at?: string
          created_by?: string | null
          dataset_version_id?: string | null
          engine_version?: string | null
          id?: string
          name?: string
          notes?: string
          status?: string
          training_config?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_models_engine_version_fkey"
            columns: ["engine_version"]
            isOneToOne: false
            referencedRelation: "senti_engine_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_pair_examples: {
        Row: {
          a_ref: NonNullable<Json>
          a_text: string
          b_ref: NonNullable<Json>
          b_text: string
          created_at: string
          created_by: string | null
          evidence: string | null
          feedback_id: string | null
          id: string
          label: string | null
          origin: string
          reviewed_at: string | null
          reviewed_by: string | null
          split: string | null
        }
        ComputedFields: never
        Insert: {
          a_ref?: NonNullable<Json>
          a_text: string
          b_ref?: NonNullable<Json>
          b_text: string
          created_at?: string
          created_by?: string | null
          evidence?: string | null
          feedback_id?: string | null
          id?: string
          label?: string | null
          origin?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          split?: string | null
        }
        Update: {
          a_ref?: NonNullable<Json>
          a_text?: string
          b_ref?: NonNullable<Json>
          b_text?: string
          created_at?: string
          created_by?: string | null
          evidence?: string | null
          feedback_id?: string | null
          id?: string
          label?: string | null
          origin?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          split?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "senti_pair_examples_feedback_id_fkey"
            columns: ["feedback_id"]
            isOneToOne: false
            referencedRelation: "senti_feedback"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_predictions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          input: NonNullable<Json>
          method: string
          model_version_id: string | null
          ms: number | null
          output: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          input: NonNullable<Json>
          method: string
          model_version_id?: string | null
          ms?: number | null
          output: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          input?: NonNullable<Json>
          method?: string
          model_version_id?: string | null
          ms?: number | null
          output?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "senti_predictions_model_version_id_fkey"
            columns: ["model_version_id"]
            isOneToOne: false
            referencedRelation: "senti_model_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_relation_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          reason: string
          relation_id: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          reason: string
          relation_id: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string
          relation_id?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "senti_relation_versions_relation_id_fkey"
            columns: ["relation_id"]
            isOneToOne: false
            referencedRelation: "senti_relations"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_relations: {
        Row: {
          contradict: number
          cross_source: boolean
          evidence: string[]
          id: string
          kind: string
          link_type: string | null
          predicate: string
          revised_from: string | null
          session_id: string
          source_key: string
          status: string
          superseded_by: string | null
          support: number
          target_key: string
          temporal_scope: Json | null
          updated_at: string
          valid_at: string | null
          version: number
          weight: number
          world_kind: string
        }
        ComputedFields: never
        Insert: {
          contradict?: number
          cross_source?: boolean
          evidence?: string[]
          id?: string
          kind?: string
          link_type?: string | null
          predicate: string
          revised_from?: string | null
          session_id: string
          source_key: string
          status?: string
          superseded_by?: string | null
          support?: number
          target_key: string
          temporal_scope?: Json | null
          updated_at?: string
          valid_at?: string | null
          version?: number
          weight?: number
          world_kind?: string
        }
        Update: {
          contradict?: number
          cross_source?: boolean
          evidence?: string[]
          id?: string
          kind?: string
          link_type?: string | null
          predicate?: string
          revised_from?: string | null
          session_id?: string
          source_key?: string
          status?: string
          superseded_by?: string | null
          support?: number
          target_key?: string
          temporal_scope?: Json | null
          updated_at?: string
          valid_at?: string | null
          version?: number
          weight?: number
          world_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_relations_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "senti_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_researchers: {
        Row: {
          created_at: string
          granted_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      senti_runs: {
        Row: {
          config: NonNullable<Json>
          created_by: string | null
          dataset_version_id: string | null
          engine_version: string
          error: string | null
          experiment_id: string
          finished_at: string | null
          id: string
          metrics: NonNullable<Json>
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_by?: string | null
          dataset_version_id?: string | null
          engine_version: string
          error?: string | null
          experiment_id: string
          finished_at?: string | null
          id?: string
          metrics?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Update: {
          config?: NonNullable<Json>
          created_by?: string | null
          dataset_version_id?: string | null
          engine_version?: string
          error?: string | null
          experiment_id?: string
          finished_at?: string | null
          id?: string
          metrics?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_runs_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "senti_experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          last_active_at: string
          owner_id: string | null
          scope: string
          title: string | null
          token_hash: string | null
          training_consent: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          last_active_at?: string
          owner_id?: string | null
          scope?: string
          title?: string | null
          token_hash?: string | null
          training_consent?: boolean
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          last_active_at?: string
          owner_id?: string | null
          scope?: string
          title?: string | null
          token_hash?: string | null
          training_consent?: boolean
        }
        Relationships: []
      }
      senti_settings: {
        Row: {
          demo_enabled: boolean
          id: number
          live_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          demo_enabled?: boolean
          id?: number
          live_enabled?: boolean
          updated_at?: string
        }
        Update: {
          demo_enabled?: boolean
          id?: number
          live_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      senti_source_dates: {
        Row: {
          created_at: string
          created_by: string | null
          earliest: string | null
          id: string
          kind: string
          latest: string | null
          note: string | null
          original_text: string
          owner_id: string
          precision: string
          provenance: string
          source_id: string
          superseded_by: string | null
          verification: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          earliest?: string | null
          id?: string
          kind: string
          latest?: string | null
          note?: string | null
          original_text?: string
          owner_id: string
          precision: string
          provenance?: string
          source_id: string
          superseded_by?: string | null
          verification?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          earliest?: string | null
          id?: string
          kind?: string
          latest?: string | null
          note?: string | null
          original_text?: string
          owner_id?: string
          precision?: string
          provenance?: string
          source_id?: string
          superseded_by?: string | null
          verification?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "senti_source_dates_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "senti_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_source_dates_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "senti_source_dates"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_sources: {
        Row: {
          bytes: number | null
          created_at: string
          duration_ms: number | null
          engine_version: string
          exploration_id: string
          file_path: string | null
          id: string
          kind: string
          media_type: string
          metadata: NonNullable<Json>
          mime: string | null
          original_text: string
          owner_id: string
          passages: number
          perspective_note: string | null
          processing_status: string
          research_consent: boolean
          sha256: string | null
          text: string
          title: string
        }
        ComputedFields: never
        Insert: {
          bytes?: number | null
          created_at?: string
          duration_ms?: number | null
          engine_version: string
          exploration_id: string
          file_path?: string | null
          id?: string
          kind: string
          media_type?: string
          metadata?: NonNullable<Json>
          mime?: string | null
          original_text: string
          owner_id: string
          passages?: number
          perspective_note?: string | null
          processing_status?: string
          research_consent?: boolean
          sha256?: string | null
          text: string
          title: string
        }
        Update: {
          bytes?: number | null
          created_at?: string
          duration_ms?: number | null
          engine_version?: string
          exploration_id?: string
          file_path?: string | null
          id?: string
          kind?: string
          media_type?: string
          metadata?: NonNullable<Json>
          mime?: string | null
          original_text?: string
          owner_id?: string
          passages?: number
          perspective_note?: string | null
          processing_status?: string
          research_consent?: boolean
          sha256?: string | null
          text?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "senti_sources_exploration_id_fkey"
            columns: ["exploration_id"]
            isOneToOne: false
            referencedRelation: "senti_explorations"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_transcript_segments: {
        Row: {
          created_at: string
          end_ms: number | null
          event_id: string | null
          id: string
          idx: number
          language: string | null
          method: string
          owner_id: string
          source_id: string
          speaker: string | null
          start_ms: number | null
          text: string
          transcript_version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_ms?: number | null
          event_id?: string | null
          id?: string
          idx: number
          language?: string | null
          method?: string
          owner_id: string
          source_id: string
          speaker?: string | null
          start_ms?: number | null
          text: string
          transcript_version?: number
        }
        Update: {
          created_at?: string
          end_ms?: number | null
          event_id?: string | null
          id?: string
          idx?: number
          language?: string | null
          method?: string
          owner_id?: string
          source_id?: string
          speaker?: string | null
          start_ms?: number | null
          text?: string
          transcript_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "senti_transcript_segments_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "senti_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "senti_transcript_segments_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "senti_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_updates: {
        Row: {
          body: string
          created_at: string
          id: string
          kind: string
          published: boolean
          published_at: string | null
          title: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          published?: boolean
          published_at?: string | null
          title: string
          version?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          kind?: string
          published?: boolean
          published_at?: string | null
          title?: string
          version?: string | null
        }
        Relationships: []
      }
      senti_world_event_refs: {
        Row: {
          created_at: string
          event_id: string
          id: string
          institution: string | null
          rights: string | null
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          institution?: string | null
          rights?: string | null
          title: string
          url?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          institution?: string | null
          rights?: string | null
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "senti_world_event_refs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "senti_world_events"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_world_event_versions: {
        Row: {
          created_at: string
          created_by: string | null
          event_id: string
          id: string
          reason: string
          snapshot: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_id: string
          id?: string
          reason?: string
          snapshot: NonNullable<Json>
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_id?: string
          id?: string
          reason?: string
          snapshot?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "senti_world_event_versions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "senti_world_events"
            referencedColumns: ["id"]
          },
        ]
      }
      senti_world_events: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          categories: string[]
          claim_type: string
          created_at: string
          created_by: string | null
          date_text: string
          description: string
          earliest: string | null
          entities: string[]
          id: string
          latest: string | null
          place: string | null
          precision: string
          scope: string
          title: string
          updated_at: string
          verification: string
          version: number
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          categories?: string[]
          claim_type?: string
          created_at?: string
          created_by?: string | null
          date_text?: string
          description?: string
          earliest?: string | null
          entities?: string[]
          id?: string
          latest?: string | null
          place?: string | null
          precision?: string
          scope?: string
          title: string
          updated_at?: string
          verification?: string
          version?: number
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          categories?: string[]
          claim_type?: string
          created_at?: string
          created_by?: string | null
          date_text?: string
          description?: string
          earliest?: string | null
          entities?: string[]
          id?: string
          latest?: string | null
          place?: string | null
          precision?: string
          scope?: string
          title?: string
          updated_at?: string
          verification?: string
          version?: number
        }
        Relationships: []
      }
      site_page_views: {
        Row: {
          created_at: string
          device: string
          id: number
          path: string
          referrer_source: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string
          id?: number
          path: string
          referrer_source?: string
          session_id: string
        }
        Update: {
          created_at?: string
          device?: string
          id?: number
          path?: string
          referrer_source?: string
          session_id?: string
        }
        Relationships: []
      }
      sites_experiment_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          detail: NonNullable<Json>
          experiment_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          experiment_id: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          experiment_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_experiment_actions_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "sites_experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      sites_experiment_assignments: {
        Row: {
          assigned_at: string
          browser: string | null
          campaign: string | null
          country: string | null
          device: string
          experiment_id: string
          id: string
          is_returning: boolean
          linked_at: string | null
          source: string | null
          user_id: string | null
          variant: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          browser?: string | null
          campaign?: string | null
          country?: string | null
          device?: string
          experiment_id: string
          id?: string
          is_returning?: boolean
          linked_at?: string | null
          source?: string | null
          user_id?: string | null
          variant: string
          visitor_id: string
        }
        Update: {
          assigned_at?: string
          browser?: string | null
          campaign?: string | null
          country?: string | null
          device?: string
          experiment_id?: string
          id?: string
          is_returning?: boolean
          linked_at?: string | null
          source?: string | null
          user_id?: string | null
          variant?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_experiment_assignments_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "sites_experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      sites_experiment_events: {
        Row: {
          created_at: string
          detail: string | null
          event: string
          experiment_id: string
          id: number
          value: number | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: string | null
          event: string
          experiment_id: string
          id?: never
          value?: number | null
          visitor_id: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          event?: string
          experiment_id?: string
          id?: never
          value?: number | null
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_experiment_events_experiment_id_fkey"
            columns: ["experiment_id"]
            isOneToOne: false
            referencedRelation: "sites_experiments"
            referencedColumns: ["id"]
          },
        ]
      }
      sites_experiments: {
        Row: {
          allocation_b: number
          applied_variant: string | null
          baseline_rate: number | null
          created_at: string
          default_variant: string
          ended_at: string | null
          id: string
          key: string
          mde_relative: number
          min_days: number
          name: string
          run: number
          started_at: string | null
          status: string
          target_per_variant: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allocation_b?: number
          applied_variant?: string | null
          baseline_rate?: number | null
          created_at?: string
          default_variant?: string
          ended_at?: string | null
          id?: string
          key: string
          mde_relative?: number
          min_days?: number
          name: string
          run?: number
          started_at?: string | null
          status?: string
          target_per_variant?: number | null
          updated_at?: string
        }
        Update: {
          allocation_b?: number
          applied_variant?: string | null
          baseline_rate?: number | null
          created_at?: string
          default_variant?: string
          ended_at?: string | null
          id?: string
          key?: string
          mde_relative?: number
          min_days?: number
          name?: string
          run?: number
          started_at?: string | null
          status?: string
          target_per_variant?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      sites_module_catalog: {
        Row: {
          module_key: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          module_key: string
          status?: string
          updated_at?: string
        }
        Update: {
          module_key?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      sites_module_events: {
        Row: {
          action: string
          actor_id: string | null
          by_staff: boolean
          created_at: string
          id: string
          merchant_id: string | null
          module_key: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          by_staff?: boolean
          created_at?: string
          id?: string
          merchant_id?: string | null
          module_key: string
          reason?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          by_staff?: boolean
          created_at?: string
          id?: string
          merchant_id?: string | null
          module_key?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sites_module_events_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      sites_plan_payments: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          id: string
          kind: string
          livemode: boolean
          merchant_id: string
          paid_at: string
          stripe_invoice_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          livemode?: boolean
          merchant_id: string
          paid_at?: string
          stripe_invoice_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          livemode?: boolean
          merchant_id?: string
          paid_at?: string
          stripe_invoice_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_plan_payments_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      sites_trials: {
        Row: {
          created_at: string
          ended_at: string | null
          ends_at: string
          extended_by: string | null
          extension_reason: string | null
          id: string
          merchant_id: string
          owner_id: string
          plan_slug: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          ends_at: string
          extended_by?: string | null
          extension_reason?: string | null
          id?: string
          merchant_id: string
          owner_id: string
          plan_slug: string
          started_at?: string
          status?: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          ends_at?: string
          extended_by?: string | null
          extension_reason?: string | null
          id?: string
          merchant_id?: string
          owner_id?: string
          plan_slug?: string
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sites_trials_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_abuse_reports: {
        Row: {
          app_id: string
          created_at: string
          id: string
          reason: string
          reporter_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          status?: string
        }
        Update: {
          app_id?: string
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_abuse_reports_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_activity: {
        Row: {
          actor_id: string | null
          app_id: string | null
          created_at: string
          detail: NonNullable<Json>
          id: string
          kind: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          app_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind: string
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          app_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_activity_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_app_access: {
        Row: {
          app_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          app_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_app_access_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_app_config: {
        Row: {
          app_id: string
          description: string
          environment: string
          name: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          description?: string
          environment: string
          name: string
          updated_at?: string
          value: string
        }
        Update: {
          app_id?: string
          description?: string
          environment?: string
          name?: string
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_app_config_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_app_transfers: {
        Row: {
          app_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          from_workspace_id: string
          id: string
          requested_by: string
          status: string
          to_workspace_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          from_workspace_id: string
          id?: string
          requested_by: string
          status?: string
          to_workspace_id: string
        }
        Update: {
          app_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          from_workspace_id?: string
          id?: string
          requested_by?: string
          status?: string
          to_workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_app_transfers_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_app_transfers_from_workspace_id_fkey"
            columns: ["from_workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_app_transfers_to_workspace_id_fkey"
            columns: ["to_workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_apps: {
        Row: {
          access_epoch: number
          built_with: string
          created_at: string
          created_by: string
          current_version_id: string | null
          description: string | null
          documentation: string
          edge_checked_at: string | null
          edge_error: string | null
          edge_status: string
          edge_version_id: string | null
          folder: string | null
          icon_url: string | null
          id: string
          name: string
          purge_after: string | null
          retired_at: string | null
          risk_level: number
          sharing_scope: string
          slug: string
          status: string
          tags: string[]
          updated_at: string
          visibility: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          access_epoch?: number
          built_with?: string
          created_at?: string
          created_by: string
          current_version_id?: string | null
          description?: string | null
          documentation?: string
          edge_checked_at?: string | null
          edge_error?: string | null
          edge_status?: string
          edge_version_id?: string | null
          folder?: string | null
          icon_url?: string | null
          id?: string
          name: string
          purge_after?: string | null
          retired_at?: string | null
          risk_level?: number
          sharing_scope?: string
          slug: string
          status?: string
          tags?: string[]
          updated_at?: string
          visibility?: string
          workspace_id: string
        }
        Update: {
          access_epoch?: number
          built_with?: string
          created_at?: string
          created_by?: string
          current_version_id?: string | null
          description?: string | null
          documentation?: string
          edge_checked_at?: string | null
          edge_error?: string | null
          edge_status?: string
          edge_version_id?: string | null
          folder?: string | null
          icon_url?: string | null
          id?: string
          name?: string
          purge_after?: string | null
          retired_at?: string | null
          risk_level?: number
          sharing_scope?: string
          slug?: string
          status?: string
          tags?: string[]
          updated_at?: string
          visibility?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_apps_current_fk"
            columns: ["current_version_id"]
            isOneToOne: false
            referencedRelation: "spaces_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_apps_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_build_events: {
        Row: {
          actor_id: string | null
          build_id: string
          created_at: string
          id: string
          note: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          build_id: string
          created_at?: string
          id?: string
          note?: string | null
          status: string
        }
        Update: {
          actor_id?: string | null
          build_id?: string
          created_at?: string
          id?: string
          note?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_build_events_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "spaces_builds"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_builds: {
        Row: {
          app_id: string
          artifact_bytes: number | null
          branch: string | null
          commit_sha: string | null
          created_at: string
          duration_ms: number | null
          extracted_bytes: number | null
          failure: string | null
          finished_at: string | null
          id: string
          log: string[]
          provider: string
          repo: string | null
          requested_by: string | null
          result_version_id: string | null
          root_dir: string | null
          settings: NonNullable<Json>
          source_bytes: number | null
          source_kind: string
          source_version_id: string | null
          started_at: string | null
          status: string
          updated_at: string
          usage: NonNullable<Json>
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          artifact_bytes?: number | null
          branch?: string | null
          commit_sha?: string | null
          created_at?: string
          duration_ms?: number | null
          extracted_bytes?: number | null
          failure?: string | null
          finished_at?: string | null
          id?: string
          log?: string[]
          provider?: string
          repo?: string | null
          requested_by?: string | null
          result_version_id?: string | null
          root_dir?: string | null
          settings?: NonNullable<Json>
          source_bytes?: number | null
          source_kind?: string
          source_version_id?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          usage?: NonNullable<Json>
          workspace_id: string
        }
        Update: {
          app_id?: string
          artifact_bytes?: number | null
          branch?: string | null
          commit_sha?: string | null
          created_at?: string
          duration_ms?: number | null
          extracted_bytes?: number | null
          failure?: string | null
          finished_at?: string | null
          id?: string
          log?: string[]
          provider?: string
          repo?: string | null
          requested_by?: string | null
          result_version_id?: string | null
          root_dir?: string | null
          settings?: NonNullable<Json>
          source_bytes?: number | null
          source_kind?: string
          source_version_id?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          usage?: NonNullable<Json>
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_builds_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_builds_result_version_id_fkey"
            columns: ["result_version_id"]
            isOneToOne: false
            referencedRelation: "spaces_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_builds_source_version_id_fkey"
            columns: ["source_version_id"]
            isOneToOne: false
            referencedRelation: "spaces_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_builds_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_config_events: {
        Row: {
          actor_id: string | null
          app_id: string
          created_at: string
          environment: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          app_id: string
          created_at?: string
          environment: string
          id?: string
          name: string
        }
        Update: {
          actor_id?: string | null
          app_id?: string
          created_at?: string
          environment?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_config_events_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_custom_domains: {
        Row: {
          app_id: string
          created_at: string
          created_by: string
          hostname: string
          id: string
          status: string
          verification_token: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          created_by?: string
          hostname: string
          id?: string
          status?: string
          verification_token?: string
        }
        Update: {
          app_id?: string
          created_at?: string
          created_by?: string
          hostname?: string
          id?: string
          status?: string
          verification_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_custom_domains_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_designation_events: {
        Row: {
          action: string
          actor_id: string
          app_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          app_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          note?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          app_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          note?: string | null
        }
        Relationships: []
      }
      spaces_favorites: {
        Row: {
          app_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          app_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_favorites_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_github_connections: {
        Row: {
          account_login: string | null
          connected_by: string | null
          created_at: string
          id: string
          installation_id: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          account_login?: string | null
          connected_by?: string | null
          created_at?: string
          id?: string
          installation_id: number
          workspace_id: string
        }
        Update: {
          account_login?: string | null
          connected_by?: string | null
          created_at?: string
          id?: string
          installation_id?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_github_connections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_invites: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          role: string
          token_hash: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          role: string
          token_hash: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          role?: string
          token_hash?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_invites_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_library_listings: {
        Row: {
          allow_clone: boolean
          app_id: string
          category: string
          published_at: string
          published_by: string
          tier: string
        }
        ComputedFields: never
        Insert: {
          allow_clone?: boolean
          app_id: string
          category?: string
          published_at?: string
          published_by: string
          tier: string
        }
        Update: {
          allow_clone?: boolean
          app_id?: string
          category?: string
          published_at?: string
          published_by?: string
          tier?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_library_listings_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: true
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_members: {
        Row: {
          created_at: string
          email: string | null
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          role: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_notification_preferences: {
        Row: {
          enabled: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          user_id: string
        }
        Update: {
          enabled?: boolean
          user_id?: string
        }
        Relationships: []
      }
      spaces_notifications: {
        Row: {
          app_id: string | null
          created_at: string
          id: string
          kind: string
          message: string
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id?: string | null
          created_at?: string
          id?: string
          kind: string
          message: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          app_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_notifications_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_official_designations: {
        Row: {
          app_id: string
          note: string | null
          ownership_ref: string
          product_name: string
          responsible: string
          revoked_at: string | null
          revoked_by: string | null
          verified_at: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          note?: string | null
          ownership_ref: string
          product_name: string
          responsible: string
          revoked_at?: string | null
          revoked_by?: string | null
          verified_at?: string
          verified_by: string
        }
        Update: {
          app_id?: string
          note?: string | null
          ownership_ref?: string
          product_name?: string
          responsible?: string
          revoked_at?: string | null
          revoked_by?: string | null
          verified_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_official_designations_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: true
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_passport_events: {
        Row: {
          actor_id: string | null
          app_id: string
          created_at: string
          detail: NonNullable<Json>
          id: string
          kind: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          app_id: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind: string
          workspace_id: string
        }
        Update: {
          actor_id?: string | null
          app_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          kind?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_passport_events_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_platform_limits: {
        Row: {
          key: string
          value: number
        }
        ComputedFields: never
        Insert: {
          key: string
          value: number
        }
        Update: {
          key?: string
          value?: number
        }
        Relationships: []
      }
      spaces_reserved_name_approvals: {
        Row: {
          approved_by: string
          created_at: string
          slug: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          approved_by: string
          created_at?: string
          slug: string
          workspace_id: string
        }
        Update: {
          approved_by?: string
          created_at?: string
          slug?: string
          workspace_id?: string
        }
        Relationships: []
      }
      spaces_suspensions: {
        Row: {
          app_id: string
          created_at: string
          reason: string
          suspended_by: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          reason: string
          suspended_by: string
        }
        Update: {
          app_id?: string
          created_at?: string
          reason?: string
          suspended_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_suspensions_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: true
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_usage_daily: {
        Row: {
          app_id: string
          bytes: number
          day: string
          requests: number
        }
        ComputedFields: never
        Insert: {
          app_id: string
          bytes?: number
          day: string
          requests?: number
        }
        Update: {
          app_id?: string
          bytes?: number
          day?: string
          requests?: number
        }
        Relationships: [
          {
            foreignKeyName: "spaces_usage_daily_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_verifier_grants: {
        Row: {
          created_at: string
          granted_by: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string
          user_id?: string
        }
        Relationships: []
      }
      spaces_versions: {
        Row: {
          app_id: string
          approval_decided_at: string | null
          approval_decided_by: string | null
          approval_status: string
          classification: Json | null
          created_at: string
          created_by: string | null
          deps: Json | null
          file_count: number
          file_manifest: Json | null
          has_compiled: boolean
          id: string
          kind: string
          manifest: Json | null
          notes: string | null
          number: number
          retired_at: string | null
          source_path: string | null
          status: string
          total_bytes: number
          validation: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          app_id: string
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_status?: string
          classification?: Json | null
          created_at?: string
          created_by?: string | null
          deps?: Json | null
          file_count?: number
          file_manifest?: Json | null
          has_compiled?: boolean
          id?: string
          kind?: string
          manifest?: Json | null
          notes?: string | null
          number: number
          retired_at?: string | null
          source_path?: string | null
          status: string
          total_bytes?: number
          validation?: NonNullable<Json>
        }
        Update: {
          app_id?: string
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_status?: string
          classification?: Json | null
          created_at?: string
          created_by?: string | null
          deps?: Json | null
          file_count?: number
          file_manifest?: Json | null
          has_compiled?: boolean
          id?: string
          kind?: string
          manifest?: Json | null
          notes?: string | null
          number?: number
          retired_at?: string | null
          source_path?: string | null
          status?: string
          total_bytes?: number
          validation?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "spaces_versions_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "spaces_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      spaces_workspaces: {
        Row: {
          allow_public: boolean
          archived_at: string | null
          created_at: string
          id: string
          kind: string
          name: string
          owner_id: string
          parent_id: string | null
          require_approval: boolean
        }
        ComputedFields: never
        Insert: {
          allow_public?: boolean
          archived_at?: string | null
          created_at?: string
          id?: string
          kind?: string
          name: string
          owner_id: string
          parent_id?: string | null
          require_approval?: boolean
        }
        Update: {
          allow_public?: boolean
          archived_at?: string | null
          created_at?: string
          id?: string
          kind?: string
          name?: string
          owner_id?: string
          parent_id?: string | null
          require_approval?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "spaces_workspaces_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "spaces_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_design_versions: {
        Row: {
          created_at: string
          design: NonNullable<Json>
          id: string
          published_by: string | null
          storefront_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          design: NonNullable<Json>
          id?: string
          published_by?: string | null
          storefront_id: string
          version: number
        }
        Update: {
          created_at?: string
          design?: NonNullable<Json>
          id?: string
          published_by?: string | null
          storefront_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "storefront_design_versions_storefront_id_fkey"
            columns: ["storefront_id"]
            isOneToOne: false
            referencedRelation: "storefront_designs"
            referencedColumns: ["storefront_id"]
          },
        ]
      }
      storefront_designs: {
        Row: {
          created_at: string
          draft: NonNullable<Json>
          merchant_id: string
          published: Json | null
          published_at: string | null
          published_version: number
          schema_version: number
          storefront_id: string
          template_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          draft?: NonNullable<Json>
          merchant_id: string
          published?: Json | null
          published_at?: string | null
          published_version?: number
          schema_version?: number
          storefront_id: string
          template_key?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          draft?: NonNullable<Json>
          merchant_id?: string
          published?: Json | null
          published_at?: string | null
          published_version?: number
          schema_version?: number
          storefront_id?: string
          template_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "storefront_designs_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storefront_designs_storefront_id_fkey"
            columns: ["storefront_id"]
            isOneToOne: true
            referencedRelation: "merchant_storefronts"
            referencedColumns: ["id"]
          },
        ]
      }
      stripe_webhook_events: {
        Row: {
          account_id: string | null
          attempts: number
          created_at: string
          error: string | null
          id: string
          lease_token: string | null
          lease_until: string | null
          livemode: boolean
          payload: Json | null
          processed_at: string | null
          stripe_event_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          livemode?: boolean
          payload?: Json | null
          processed_at?: string | null
          stripe_event_id: string
          type: string
        }
        Update: {
          account_id?: string | null
          attempts?: number
          created_at?: string
          error?: string | null
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          livemode?: boolean
          payload?: Json | null
          processed_at?: string | null
          stripe_event_id?: string
          type?: string
        }
        Relationships: []
      }
      studio_assessment_counters: {
        Row: {
          last_number: number
          year: number
        }
        ComputedFields: never
        Insert: {
          last_number?: number
          year: number
        }
        Update: {
          last_number?: number
          year?: number
        }
        Relationships: []
      }
      studio_assessment_events: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          assessment_id: string
          created_at: string
          detail: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          assessment_id: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          assessment_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_assessment_events_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "studio_assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_assessments: {
        Row: {
          answers: NonNullable<Json>
          archived_at: string | null
          assigned_to: string | null
          attribution: NonNullable<Json>
          budget_range: string | null
          business: string | null
          confirm_attempts: number
          confirm_status: string
          contact_method: string
          content_hash: string
          created_at: string
          email: string
          email_last_error: string | null
          estimated_value_cents: number | null
          final_value_cents: number | null
          follow_up_at: string | null
          id: string
          industry: string | null
          internal_notes: string | null
          marketing_consent: boolean
          name: string
          notify_attempts: number
          notify_status: string
          org_size: string | null
          phone: string | null
          privacy_ack_at: string
          reference: string
          schema_version: number
          services: string[]
          status: Database["public"]["Enums"]["studio_assessment_status"]
          submission_key: string
          timeline: string | null
          updated_at: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          answers?: NonNullable<Json>
          archived_at?: string | null
          assigned_to?: string | null
          attribution?: NonNullable<Json>
          budget_range?: string | null
          business?: string | null
          confirm_attempts?: number
          confirm_status?: string
          contact_method?: string
          content_hash: string
          created_at?: string
          email: string
          email_last_error?: string | null
          estimated_value_cents?: number | null
          final_value_cents?: number | null
          follow_up_at?: string | null
          id?: string
          industry?: string | null
          internal_notes?: string | null
          marketing_consent?: boolean
          name: string
          notify_attempts?: number
          notify_status?: string
          org_size?: string | null
          phone?: string | null
          privacy_ack_at?: string
          reference: string
          schema_version?: number
          services?: string[]
          status?: Database["public"]["Enums"]["studio_assessment_status"]
          submission_key: string
          timeline?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          answers?: NonNullable<Json>
          archived_at?: string | null
          assigned_to?: string | null
          attribution?: NonNullable<Json>
          budget_range?: string | null
          business?: string | null
          confirm_attempts?: number
          confirm_status?: string
          contact_method?: string
          content_hash?: string
          created_at?: string
          email?: string
          email_last_error?: string | null
          estimated_value_cents?: number | null
          final_value_cents?: number | null
          follow_up_at?: string | null
          id?: string
          industry?: string | null
          internal_notes?: string | null
          marketing_consent?: boolean
          name?: string
          notify_attempts?: number
          notify_status?: string
          org_size?: string | null
          phone?: string | null
          privacy_ack_at?: string
          reference?: string
          schema_version?: number
          services?: string[]
          status?: Database["public"]["Enums"]["studio_assessment_status"]
          submission_key?: string
          timeline?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      studio_settings: {
        Row: {
          id: boolean
          response_time_text: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          response_time_text?: string | null
          updated_at?: string
        }
        Update: {
          id?: boolean
          response_time_text?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      support_access_grants: {
        Row: {
          created_at: string
          expires_at: string | null
          granted_by: string | null
          id: string
          merchant_id: string
          requested_by: string | null
          revoked_at: string | null
          revoked_by: string | null
          scopes: string[]
          status: string
          ticket_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          merchant_id: string
          requested_by?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          scopes: string[]
          status?: string
          ticket_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          merchant_id?: string
          requested_by?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          scopes?: string[]
          status?: string
          ticket_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_access_grants_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_access_grants_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_staff: {
        Row: {
          added_by: string | null
          created_at: string
          email: string
          level: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          email: string
          level: string
          user_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          email?: string
          level?: string
          user_id?: string
        }
        Relationships: []
      }
      support_ticket_messages: {
        Row: {
          author_id: string
          author_kind: string
          body: string
          created_at: string
          id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          author_kind: string
          body: string
          created_at?: string
          id?: string
          ticket_id: string
        }
        Update: {
          author_id?: string
          author_kind?: string
          body?: string
          created_at?: string
          id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assignee_id: string | null
          created_at: string
          id: string
          merchant_id: string
          opened_by: string
          status: string
          subject: string
          topic: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          created_at?: string
          id?: string
          merchant_id: string
          opened_by: string
          status?: string
          subject: string
          topic: string
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          id?: string
          merchant_id?: string
          opened_by?: string
          status?: string
          subject?: string
          topic?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      zip_centroids: {
        Row: {
          lat: number
          lng: number
          zip: string
        }
        ComputedFields: never
        Insert: {
          lat: number
          lng: number
          zip: string
        }
        Update: {
          lat?: number
          lng?: number
          zip?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      active_fee_schedule: {
        Args: Record<PropertyKey, never>
        Returns: {
          activated_at: string | null
          activated_by: string | null
          created_at: string
          created_by: string | null
          effective_at: string | null
          id: string
          notes: string | null
          status: string
          tiers: NonNullable<Json>
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "orders_fee_schedules"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_fee_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_mail_file_mutable: { Args: { _path: string }; Returns: boolean }
      admin_merchant_directory: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_sites_experiment_action: {
        Args: { _action: string; _id: string; _payload?: Json }
        Returns: string
      }
      admin_sites_experiment_baseline: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_sites_experiment_report: {
        Args: {
          _browser?: string
          _campaign?: string
          _country?: string
          _experiment: string
          _from?: string
          _is_returning?: boolean
          _source?: string
          _to?: string
        }
        Returns: Json
      }
      admin_sites_funnels: {
        Args: { _device?: string; _from: string; _source?: string; _to: string }
        Returns: Json
      }
      appointments_book: {
        Args: {
          _email: string
          _name: string
          _notes: string
          _phone: string
          _slug: string
          _starts: string
          _type: string
        }
        Returns: Json
      }
      appointments_open_slots: {
        Args: { _day: string; _slug: string; _type: string }
        Returns: {
          starts_at: string
        }[]
      }
      appointments_public_info: { Args: { _slug: string }; Returns: Json }
      automation_fire: {
        Args: {
          _customer: string
          _event: string
          _merchant: string
          _ref: string
        }
        Returns: undefined
      }
      caller_may_check_user: { Args: { _uid: string }; Returns: boolean }
      check_and_increment_rate_limit: {
        Args: { _key: string; _max_count: number; _window_seconds: number }
        Returns: boolean
      }
      claim_stripe_event: {
        Args: {
          _account: string
          _event: string
          _lease: string
          _live: boolean
          _payload: Json
          _type: string
        }
        Returns: string
      }
      cleanup_old_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      create_custom_project_upload_slot: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      crm_customer_timeline: {
        Args: { _customer: string }
        Returns: {
          amount_cents: number
          kind: string
          label: string
          occurred_at: string
          ref_id: string
          status: string
        }[]
      }
      crm_duplicate_candidates: {
        Args: { _merchant: string }
        Returns: {
          a_id: string
          b_id: string
          reason: string
        }[]
      }
      crm_import_customers: {
        Args: { _merchant: string; _rows: Json }
        Returns: Json
      }
      crm_merge_customers: {
        Args: { _keep: string; _merge: string }
        Returns: undefined
      }
      crm_norm_email: { Args: { _e: string }; Returns: string }
      crm_norm_phone: { Args: { _p: string }; Returns: string }
      crm_refresh_stats: { Args: { _c: string }; Returns: undefined }
      crm_upsert_customer: {
        Args: {
          _address: string
          _email: string
          _merchant: string
          _name: string
          _phone: string
          _source: string
        }
        Returns: string
      }
      decide_local_claim: {
        Args: { _approve: boolean; _claim_id: string; _notes?: string }
        Returns: undefined
      }
      decide_local_request: {
        Args: { _approve: boolean; _notes?: string; _request_id: string }
        Returns: undefined
      }
      dot_issue_delivery: {
        Args: Record<PropertyKey, never>
        Returns: {
          emailed_at: string
          emailed_count: number
          id: string
        }[]
      }
      dot_presentation_valid: { Args: { p: Json }; Returns: boolean }
      email_setup_status: { Args: { _token: string }; Returns: Json }
      ensure_order_conversation: {
        Args: { _order_id: string }
        Returns: string
      }
      expire_merchant_promotions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fee_period_start: { Args: { _at?: string }; Returns: string }
      finish_stripe_event: {
        Args: { _error?: string; _event: string; _lease: string }
        Returns: boolean
      }
      get_active_promotion: { Args: { _surface: string }; Returns: Json }
      get_email_provider_prices: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_fee_schedule: { Args: Record<PropertyKey, never>; Returns: Json }
      get_inquiry_by_token: { Args: { _token: string }; Returns: Json }
      get_invoice_by_token: { Args: { _token: string }; Returns: Json }
      get_local_business: {
        Args: { _slug: string }
        Returns: {
          accepting: boolean
          area: string
          category: string
          cuisines: string[]
          delivery: boolean
          description: string
          gallery_urls: string[]
          hours_text: string
          image_url: string
          last_checked_at: string
          logo_url: string
          name: string
          ownership_status: string
          pickup: boolean
          public_email: string
          public_phone: string
          slug: string
          social_links: Json
          store_slug: string
          website_url: string
        }[]
      }
      get_order_by_token: { Args: { _token: string }; Returns: Json }
      get_order_conversation: { Args: { _token: string }; Returns: Json }
      get_order_tip_context: { Args: { _token: string }; Returns: Json }
      get_public_store_context: {
        Args: { _storefront_id: string }
        Returns: Json
      }
      get_public_storefront_design: { Args: { _slug: string }; Returns: Json }
      get_quote_by_token: { Args: { _token: string }; Returns: Json }
      has_admin_role: {
        Args: {
          _role: Database["public"]["Enums"]["admin_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      inquiry_analytics: {
        Args: { _days?: number; _merchant: string }
        Returns: Json
      }
      is_finance_admin: { Args: { _user_id: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin: { Args: { _uid: string }; Returns: boolean }
      is_valid_custom_project_upload_path: {
        Args: { object_name: string }
        Returns: boolean
      }
      kc_increment_view: {
        Args: { _slug: string; _viewer_hash: string }
        Returns: undefined
      }
      kc_media_public: { Args: { _path: string }; Returns: boolean }
      kc_section_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          published_count: number
          section_slug: string
        }[]
      }
      legal_accept: {
        Args: {
          _hash: string
          _method: string
          _version: string
          _workspace?: string
        }
        Returns: string
      }
      legal_admin_overview: { Args: { _slug: string }; Returns: Json }
      legal_create_draft: {
        Args: {
          _content: string
          _reaccept: boolean
          _slug: string
          _version: string
        }
        Returns: string
      }
      legal_current_version: {
        Args: { _slug: string }
        Returns: {
          content: string
          content_hash: string
          document_id: string
          effective_date: string
          id: string
          published_at: string
          title: string
          version: string
        }[]
      }
      legal_my_acceptances: {
        Args: { _slug: string }
        Returns: {
          accepted_at: string
          content: string
          content_hash: string
          effective_date: string
          method: string
          version: string
          version_id: string
        }[]
      }
      legal_needs_acceptance: {
        Args: { _slug: string; _uid?: string }
        Returns: boolean
      }
      legal_publish_version: {
        Args: {
          _effective: string
          _hash: string
          _note: string
          _version: string
        }
        Returns: undefined
      }
      legal_update_draft: {
        Args: { _content: string; _reaccept: boolean; _version: string }
        Returns: undefined
      }
      local_name_key: {
        Args: { _city: string; _name: string }
        Returns: string
      }
      local_norm_domain: { Args: { _url: string }; Returns: string }
      local_norm_phone: { Args: { _p: string }; Returns: string }
      marketing_subscribe: {
        Args: {
          _consent: boolean
          _email: string
          _name: string
          _slug: string
        }
        Returns: Json
      }
      marketing_unsubscribe: { Args: { _token: string }; Returns: boolean }
      merchant_decide_access: {
        Args: { _approve: boolean; _grant: string; _hours: number }
        Returns: undefined
      }
      merchant_fee_paid_volume: {
        Args: { _from: string; _merchant_id: string }
        Returns: number
      }
      merchant_fee_progress: { Args: Record<PropertyKey, never>; Returns: Json }
      merchant_hides_branding: {
        Args: { _merchant_id: string }
        Returns: boolean
      }
      merchant_mark_conversation_read: {
        Args: { _conversation_id: string }
        Returns: undefined
      }
      merchant_messaging_enabled: {
        Args: { _merchant_id: string }
        Returns: boolean
      }
      merchant_open_ticket: {
        Args: {
          _body: string
          _grant_hours: number
          _subject: string
          _topic: string
        }
        Returns: string
      }
      merchant_send_order_message: {
        Args: { _body: string; _order_id: string }
        Returns: Json
      }
      merchant_support_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          action: string
          by_merchant: boolean
          created_at: string
          new_value: Json
          old_value: Json
          reason: string
        }[]
      }
      newsletter_set_interests:
        | { Args: { _email: string; _interests: string[] }; Returns: boolean }
        | {
            Args: { _email: string; _interests: string[]; _token: string }
            Returns: boolean
          }
      newsletter_subscribe: {
        Args: { _email: string; _source: string }
        Returns: Json
      }
      newsletter_unsubscribe: { Args: { _token: string }; Returns: boolean }
      ops_acquire_job_lease: {
        Args: { _job: string; _lease_seconds?: number }
        Returns: string
      }
      order_conversation_lock_at: {
        Args: {
          _order: Omit<
            Database["public"]["Tables"]["orders"]["Row"],
            Database["public"]["Tables"]["orders"]["ComputedFields"]
          >
        }
        Returns: string
      }
      order_hides_branding: { Args: { _token: string }; Returns: boolean }
      owns_merchant_media_path: {
        Args: { object_name: string }
        Returns: boolean
      }
      owns_storefront: { Args: { _storefront: string }; Returns: boolean }
      promo_qualify: {
        Args: { _event: string; _merchant_id: string }
        Returns: undefined
      }
      publish_local_candidate: {
        Args: { _id: string; _notes?: string }
        Returns: string
      }
      publish_storefront_design: {
        Args: { _storefront: string }
        Returns: number
      }
      record_inquiry_form_open: {
        Args: { _product_id: string; _storefront_id: string }
        Returns: undefined
      }
      record_page_view: {
        Args: {
          _device: string
          _path: string
          _referrer: string
          _session: string
        }
        Returns: undefined
      }
      reserve_fee_volume: {
        Args: { _cents: number; _merchant_id: string }
        Returns: Json
      }
      reserve_invoice_checkout: {
        Args: { _invoice: string; _params: Json }
        Returns: Json
      }
      resolve_customer_slug: { Args: { _slug: string }; Returns: string }
      respond_to_quote: {
        Args: { _approve: boolean; _token: string }
        Returns: Json
      }
      restore_storefront_design: {
        Args: { _storefront: string; _version: number }
        Returns: number
      }
      revoke_support_access: { Args: { _grant: string }; Returns: undefined }
      search_local_businesses: {
        Args: {
          _accepting?: boolean
          _category?: string
          _delivery?: boolean
          _featured_only?: boolean
          _limit?: number
          _pickup?: boolean
          _place?: string
          _q?: string
          _radius_miles?: number
        }
        Returns: {
          accepting: boolean
          area: string
          category: string
          cuisines: string[]
          delivery: boolean
          description: string
          distance_miles: number
          image_url: string
          is_featured: boolean
          logo_url: string
          name: string
          ownership_status: string
          pickup: boolean
          slug: string
          store_slug: string
        }[]
      }
      send_order_message: {
        Args: { _body: string; _token: string }
        Returns: Json
      }
      senti_is_researcher: { Args: { _uid: string }; Returns: boolean }
      senti_public_status: { Args: Record<PropertyKey, never>; Returns: Json }
      senti_researcher_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          user_id: string
        }[]
      }
      senti_set_researcher: {
        Args: { _email: string; _grant: boolean }
        Returns: boolean
      }
      sites_admin_module_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          enabled_count: number
          module_key: string
          status: string
        }[]
      }
      sites_admin_set_catalog: {
        Args: { _module: string; _status: string }
        Returns: undefined
      }
      sites_admin_set_module: {
        Args: {
          _enabled: boolean
          _merchant: string
          _module: string
          _reason: string
        }
        Returns: undefined
      }
      sites_experiment_assign: {
        Args: {
          _browser: string
          _campaign: string
          _country: string
          _device: string
          _is_returning: boolean
          _key: string
          _source: string
          _visitor: string
        }
        Returns: Json
      }
      sites_experiment_config: { Args: { _key: string }; Returns: Json }
      sites_experiment_event: {
        Args: {
          _detail?: string
          _event: string
          _experiment: string
          _value?: number
          _visitor: string
        }
        Returns: undefined
      }
      sites_experiment_link: { Args: { _visitor: string }; Returns: undefined }
      sites_expire_addons: { Args: Record<PropertyKey, never>; Returns: number }
      sites_expire_trials: { Args: Record<PropertyKey, never>; Returns: number }
      sites_extend_trial: {
        Args: { _days: number; _reason: string; _trial: string }
        Returns: undefined
      }
      sites_media_begin_delete: {
        Args: { _asset: string; _merchant: string }
        Returns: Json
      }
      sites_media_contains: {
        Args: { _path: string; _value: string }
        Returns: boolean
      }
      sites_media_public: { Args: { _path: string }; Returns: boolean }
      sites_media_references: { Args: { _path: string }; Returns: string[] }
      sites_media_unreferenced: { Args: { _path: string }; Returns: boolean }
      sites_media_usage: { Args: { _merchant: string }; Returns: number }
      sites_module_entitled: {
        Args: { _merchant: string; _module: string }
        Returns: boolean
      }
      sites_module_entitled_raw: {
        Args: { _merchant: string; _module: string }
        Returns: boolean
      }
      sites_module_is_paid: { Args: { _module: string }; Returns: boolean }
      sites_my_module_history: {
        Args: { _merchant: string }
        Returns: {
          action: string
          by_staff: boolean
          created_at: string
          module_key: string
          reason: string
        }[]
      }
      sites_purge_old_inquiries: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      sites_safe_personalization_image: {
        Args: { _url: string }
        Returns: boolean
      }
      sites_set_module: {
        Args: { _enabled: boolean; _merchant: string; _module: string }
        Returns: undefined
      }
      sites_trial_report: { Args: Record<PropertyKey, never>; Returns: Json }
      spaces_accept_invite: { Args: { _token: string }; Returns: string }
      spaces_admin_projects: {
        Args: Record<PropertyKey, never>
        Returns: {
          app_id: string
          created_at: string
          name: string
          official: boolean
          owner_email: string
          ownership_ref: string
          product_name: string
          reserved_name_ok: boolean
          responsible: string
          revoked_at: string
          slug: string
          verified_at: string
          workspace_name: string
        }[]
      }
      spaces_app_designation: {
        Args: { _app_id: string }
        Returns: {
          official: boolean
          product_name: string
          verified_at: string
        }[]
      }
      spaces_approve_reserved_name: {
        Args: { _app_id: string; _slug: string }
        Returns: undefined
      }
      spaces_can_manage_app: {
        Args: { _app: string; _uid: string }
        Returns: boolean
      }
      spaces_can_manage_app_raw: {
        Args: { _app: string; _uid: string }
        Returns: boolean
      }
      spaces_can_verify: { Args: { _uid: string }; Returns: boolean }
      spaces_can_view_app: {
        Args: { _app: string; _uid: string }
        Returns: boolean
      }
      spaces_can_view_app_raw: {
        Args: { _app: string; _uid: string }
        Returns: boolean
      }
      spaces_create_invite: {
        Args: { _email: string; _role: string; _ws: string }
        Returns: string
      }
      spaces_create_workspace:
        | { Args: { _name: string }; Returns: string }
        | { Args: { _kind: string; _name: string }; Returns: string }
      spaces_decide_transfer: {
        Args: { _accept: boolean; _transfer: string }
        Returns: undefined
      }
      spaces_expire_unavailable_builds: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      spaces_grant_official: {
        Args: {
          _app_id: string
          _note: string
          _ownership_ref: string
          _product: string
          _responsible: string
        }
        Returns: undefined
      }
      spaces_is_super: { Args: { _uid: string }; Returns: boolean }
      spaces_library_search: {
        Args: { _query?: string; _tier?: string }
        Returns: {
          allow_clone: boolean
          app_id: string
          category: string
          description: string
          documentation: string
          icon_url: string
          name: string
          published_at: string
          slug: string
          tags: string[]
          version_id: string
        }[]
      }
      spaces_library_visible: {
        Args: { _app: string; _uid: string }
        Returns: boolean
      }
      spaces_list_verifiers: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          user_id: string
        }[]
      }
      spaces_offboard: { Args: { _org: string; _user: string }; Returns: Json }
      spaces_org_overview: { Args: { _org: string }; Returns: Json }
      spaces_rank: { Args: { _role: string }; Returns: number }
      spaces_release_retired: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      spaces_request_transfer: {
        Args: { _app: string; _to: string }
        Returns: string
      }
      spaces_revoke_official: {
        Args: { _app_id: string; _note: string }
        Returns: undefined
      }
      spaces_role_rank: { Args: { _uid: string; _ws: string }; Returns: number }
      spaces_role_rank_raw: {
        Args: { _uid: string; _ws: string }
        Returns: number
      }
      spaces_set_verifier: {
        Args: { _allow: boolean; _user_email: string }
        Returns: undefined
      }
      spaces_workspace_archive: {
        Args: { _archive: boolean; _ws: string }
        Returns: undefined
      }
      storefront_can_publish: {
        Args: { _storefront_id: string }
        Returns: boolean
      }
      studio_assessment_metrics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      studio_staff_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          label: string
          user_id: string
        }[]
      }
      submit_local_claim: {
        Args: {
          _contact_name: string
          _evidence: string
          _role: string
          _slug: string
        }
        Returns: string
      }
      submit_local_listing: {
        Args: {
          _affiliation: string
          _affiliation_note: string
          _business_name: string
          _category: string
          _city: string
          _cuisines: string[]
          _description: string
          _offers_delivery: boolean
          _offers_pickup: boolean
          _postal_code: string
          _public_email: string
          _public_phone: string
          _region: string
          _service_area: string
          _social_links: Json
          _submitter_email: string
          _submitter_name: string
          _trap: string
          _website_url: string
        }
        Returns: undefined
      }
      submit_local_request: {
        Args: {
          _email: string
          _kind: string
          _message: string
          _name: string
          _slug: string
        }
        Returns: undefined
      }
      support_apply_change: {
        Args: {
          _merchant: string
          _patch: Json
          _reason: string
          _scope: string
          _target: string
        }
        Returns: undefined
      }
      support_audit: {
        Args: {
          _action: string
          _merchant: string
          _meta: Json
          _new: Json
          _old: Json
          _reason: string
        }
        Returns: undefined
      }
      support_level: { Args: { _uid: string }; Returns: number }
      support_merchant_overview: {
        Args: { _merchant: string; _view_as?: boolean }
        Returns: Json
      }
      support_reply: {
        Args: { _body: string; _ticket: string }
        Returns: undefined
      }
      support_request_access: {
        Args: { _merchant: string; _scopes: string[]; _ticket: string }
        Returns: string
      }
      support_set_staff: {
        Args: { _email: string; _level: string }
        Returns: undefined
      }
      support_ticket_set_status: {
        Args: { _assign_self: boolean; _status: string; _ticket: string }
        Returns: undefined
      }
      suppress_local_profile: {
        Args: { _profile_id: string; _reason?: string }
        Returns: undefined
      }
      validate_sites_personalization: { Args: { _d: Json }; Returns: undefined }
      validate_storefront_design:
        | { Args: { _d: Json }; Returns: undefined }
        | { Args: { _d: Json; _sells: boolean }; Returns: undefined }
    }
    Enums: {
      admin_role:
        | "super_admin"
        | "finance_admin"
        | "merchant_support"
        | "operations"
        | "analyst"
      app_role: "admin" | "moderator" | "user"
      custom_lead_status:
        | "new"
        | "contacted"
        | "discovery"
        | "proposal"
        | "approved"
        | "in_development"
        | "completed"
        | "declined"
        | "under_review"
        | "requirements"
        | "awaiting_approval"
        | "closed"
      fulfilment_type: "pickup" | "delivery"
      invoice_status: "draft" | "sent" | "paid" | "void"
      job_status:
        | "request"
        | "estimate"
        | "approved"
        | "deposit"
        | "scheduled"
        | "in_progress"
        | "invoiced"
        | "completed"
        | "cancelled"
      kc_article_status: "draft" | "published" | "archived"
      ops_alert_severity: "critical" | "important" | "review" | "normal"
      ops_delivery_status:
        | "generated"
        | "queued"
        | "sent"
        | "failed"
        | "retrying"
      order_status:
        | "pending"
        | "paid"
        | "failed"
        | "cancelled"
        | "preparing"
        | "ready"
        | "out_for_delivery"
        | "completed"
        | "refunded"
      payout_status:
        | "not_started"
        | "onboarding"
        | "pending_verification"
        | "restricted"
        | "payout_enabled"
        | "disabled"
      quote_status: "draft" | "sent" | "approved" | "declined" | "expired"
      storefront_status:
        | "setup"
        | "ready"
        | "published"
        | "paused"
        | "restricted"
      studio_assessment_status:
        | "new"
        | "under_review"
        | "contacted"
        | "consultation_scheduled"
        | "proposal_pending"
        | "proposal_sent"
        | "negotiating"
        | "converted"
        | "on_hold"
        | "closed_lost"
      submission_status: "new" | "read" | "responded" | "archived"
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
      admin_role: [
        "super_admin",
        "finance_admin",
        "merchant_support",
        "operations",
        "analyst",
      ],
      app_role: ["admin", "moderator", "user"],
      custom_lead_status: [
        "new",
        "contacted",
        "discovery",
        "proposal",
        "approved",
        "in_development",
        "completed",
        "declined",
        "under_review",
        "requirements",
        "awaiting_approval",
        "closed",
      ],
      fulfilment_type: ["pickup", "delivery"],
      invoice_status: ["draft", "sent", "paid", "void"],
      job_status: [
        "request",
        "estimate",
        "approved",
        "deposit",
        "scheduled",
        "in_progress",
        "invoiced",
        "completed",
        "cancelled",
      ],
      kc_article_status: ["draft", "published", "archived"],
      ops_alert_severity: ["critical", "important", "review", "normal"],
      ops_delivery_status: [
        "generated",
        "queued",
        "sent",
        "failed",
        "retrying",
      ],
      order_status: [
        "pending",
        "paid",
        "failed",
        "cancelled",
        "preparing",
        "ready",
        "out_for_delivery",
        "completed",
        "refunded",
      ],
      payout_status: [
        "not_started",
        "onboarding",
        "pending_verification",
        "restricted",
        "payout_enabled",
        "disabled",
      ],
      quote_status: ["draft", "sent", "approved", "declined", "expired"],
      storefront_status: [
        "setup",
        "ready",
        "published",
        "paused",
        "restricted",
      ],
      studio_assessment_status: [
        "new",
        "under_review",
        "contacted",
        "consultation_scheduled",
        "proposal_pending",
        "proposal_sent",
        "negotiating",
        "converted",
        "on_hold",
        "closed_lost",
      ],
      submission_status: ["new", "read", "responded", "archived"],
    },
  },
} as const
