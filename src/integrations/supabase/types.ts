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
      api_usage: {
        Row: {
          ai_calls: number
          ai_cost_usd: number
          ai_tokens_used: number
          conversations_auto_resolved: number
          conversations_handled: number
          created_at: string
          estimated_minutes_saved: number
          id: string
          updated_at: string
          usage_date: string
          whatsapp_cost_usd: number
          whatsapp_messages_received: number
          whatsapp_messages_sent: number
          workshop_id: string | null
        }
        ComputedFields: never
        Insert: {
          ai_calls?: number
          ai_cost_usd?: number
          ai_tokens_used?: number
          conversations_auto_resolved?: number
          conversations_handled?: number
          created_at?: string
          estimated_minutes_saved?: number
          id?: string
          updated_at?: string
          usage_date?: string
          whatsapp_cost_usd?: number
          whatsapp_messages_received?: number
          whatsapp_messages_sent?: number
          workshop_id?: string | null
        }
        Update: {
          ai_calls?: number
          ai_cost_usd?: number
          ai_tokens_used?: number
          conversations_auto_resolved?: number
          conversations_handled?: number
          created_at?: string
          estimated_minutes_saved?: number
          id?: string
          updated_at?: string
          usage_date?: string
          whatsapp_cost_usd?: number
          whatsapp_messages_received?: number
          whatsapp_messages_sent?: number
          workshop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "api_usage_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_usage_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_usage_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_actions: {
        Row: {
          action_source: string
          action_token: string | null
          action_type: string
          appointment_id: string
          created_at: string
          id: string
          ip_address: string | null
          user_agent: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          action_source: string
          action_token?: string | null
          action_type: string
          appointment_id: string
          created_at?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          workshop_id: string
        }
        Update: {
          action_source?: string
          action_token?: string | null
          action_type?: string
          appointment_id?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          user_agent?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_actions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_actions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_actions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_actions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          assigned_to_user_id: string | null
          cancel_token: string | null
          confirmed_at: string | null
          confirmed_via: string | null
          contact_id: string
          created_at: string
          end_datetime: string
          id: string
          notes: string | null
          original_appointment_id: string | null
          reminder_24h_sent_at: string | null
          reminder_2h_sent_at: string | null
          service_type: string
          start_datetime: string
          status: Database["public"]["Enums"]["appointment_status"]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_to_user_id?: string | null
          cancel_token?: string | null
          confirmed_at?: string | null
          confirmed_via?: string | null
          contact_id: string
          created_at?: string
          end_datetime: string
          id?: string
          notes?: string | null
          original_appointment_id?: string | null
          reminder_24h_sent_at?: string | null
          reminder_2h_sent_at?: string | null
          service_type: string
          start_datetime: string
          status?: Database["public"]["Enums"]["appointment_status"]
          workshop_id: string
        }
        Update: {
          assigned_to_user_id?: string | null
          cancel_token?: string | null
          confirmed_at?: string | null
          confirmed_via?: string | null
          contact_id?: string
          created_at?: string
          end_datetime?: string
          id?: string
          notes?: string | null
          original_appointment_id?: string | null
          reminder_24h_sent_at?: string | null
          reminder_2h_sent_at?: string | null
          service_type?: string
          start_datetime?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_original_appointment_id_fkey"
            columns: ["original_appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      automations_settings: {
        Row: {
          confirm_24h: boolean
          followup_no_booking: boolean
          reengagement_6_months: boolean
          remind_3h: boolean
          reminder_24h_body: string | null
          reminder_24h_subject: string | null
          reminder_3h_body: string | null
          reminder_3h_subject: string | null
          updated_at: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          confirm_24h?: boolean
          followup_no_booking?: boolean
          reengagement_6_months?: boolean
          remind_3h?: boolean
          reminder_24h_body?: string | null
          reminder_24h_subject?: string | null
          reminder_3h_body?: string | null
          reminder_3h_subject?: string | null
          updated_at?: string
          workshop_id: string
        }
        Update: {
          confirm_24h?: boolean
          followup_no_booking?: boolean
          reengagement_6_months?: boolean
          remind_3h?: boolean
          reminder_24h_body?: string | null
          reminder_24h_subject?: string | null
          reminder_3h_body?: string | null
          reminder_3h_subject?: string | null
          updated_at?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automations_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automations_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automations_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_events: {
        Row: {
          amount_clp: number | null
          amount_usd: number | null
          created_at: string
          description: string | null
          event_type: string
          id: string
          metadata: Json | null
          stripe_event_id: string | null
          subscription_id: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          amount_clp?: number | null
          amount_usd?: number | null
          created_at?: string
          description?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          stripe_event_id?: string | null
          subscription_id?: string | null
          workshop_id: string
        }
        Update: {
          amount_clp?: number | null
          amount_usd?: number | null
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          stripe_event_id?: string | null
          subscription_id?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_events_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_numbers: {
        Row: {
          created_at: string
          id: string
          phone_number: string
          reason: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          phone_number: string
          reason?: string | null
          workshop_id: string
        }
        Update: {
          created_at?: string
          id?: string
          phone_number?: string
          reason?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_numbers_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_numbers_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_numbers_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_documents: {
        Row: {
          chunk_count: number | null
          created_at: string | null
          error_message: string | null
          file_name: string
          file_size: number | null
          file_type: string | null
          id: string
          processed_pages: number | null
          processing_progress: number | null
          status: string | null
          storage_path: string | null
          total_pages: number | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          chunk_count?: number | null
          created_at?: string | null
          error_message?: string | null
          file_name: string
          file_size?: number | null
          file_type?: string | null
          id?: string
          processed_pages?: number | null
          processing_progress?: number | null
          status?: string | null
          storage_path?: string | null
          total_pages?: number | null
          workshop_id: string
        }
        Update: {
          chunk_count?: number | null
          created_at?: string | null
          error_message?: string | null
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          id?: string
          processed_pages?: number | null
          processing_progress?: number | null
          status?: string | null
          storage_path?: string | null
          total_pages?: number | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_documents_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_documents_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_documents_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_knowledge: {
        Row: {
          chunk_index: number
          content: string
          created_at: string | null
          document_id: string
          embedding: string | null
          file_name: string
          id: string
          metadata: Json | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          chunk_index: number
          content: string
          created_at?: string | null
          document_id: string
          embedding?: string | null
          file_name: string
          id?: string
          metadata?: Json | null
          workshop_id: string
        }
        Update: {
          chunk_index?: number
          content?: string
          created_at?: string | null
          document_id?: string
          embedding?: string | null
          file_name?: string
          id?: string
          metadata?: Json | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_knowledge_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "bot_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_knowledge_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_knowledge_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_knowledge_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_prompt_history: {
        Row: {
          created_at: string
          id: string
          note: string
          system_prompt: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          note: string
          system_prompt?: string | null
          workshop_id: string
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          system_prompt?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_prompt_history_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_prompt_history_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_prompt_history_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_settings: {
        Row: {
          business_description: string | null
          faq_json: Json | null
          handoff_rules_json: Json | null
          send_pdf_datasheets: boolean
          services_json: Json | null
          system_prompt: string | null
          tone: string | null
          updated_at: string
          urgency_rules_json: Json | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          business_description?: string | null
          faq_json?: Json | null
          handoff_rules_json?: Json | null
          send_pdf_datasheets?: boolean
          services_json?: Json | null
          system_prompt?: string | null
          tone?: string | null
          updated_at?: string
          urgency_rules_json?: Json | null
          workshop_id: string
        }
        Update: {
          business_description?: string | null
          faq_json?: Json | null
          handoff_rules_json?: Json | null
          send_pdf_datasheets?: boolean
          services_json?: Json | null
          system_prompt?: string | null
          tone?: string | null
          updated_at?: string
          urgency_rules_json?: Json | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          appointment_id: string | null
          contact_id: string | null
          created_at: string | null
          description: string | null
          end_time: string
          event_type: string
          google_event_id: string | null
          id: string
          is_all_day: boolean | null
          start_time: string
          synced_at: string | null
          title: string
          updated_at: string | null
          user_id: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          description?: string | null
          end_time: string
          event_type?: string
          google_event_id?: string | null
          id?: string
          is_all_day?: boolean | null
          start_time: string
          synced_at?: string | null
          title: string
          updated_at?: string | null
          user_id?: string | null
          workshop_id: string
        }
        Update: {
          appointment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          description?: string | null
          end_time?: string
          event_type?: string
          google_event_id?: string | null
          id?: string
          is_all_day?: boolean | null
          start_time?: string
          synced_at?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_alert_log: {
        Row: {
          alert_key: string
          created_at: string
          user_id: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          alert_key: string
          created_at?: string
          user_id: string
          workshop_id: string
        }
        Update: {
          alert_key?: string
          created_at?: string
          user_id?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_alert_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_alert_log_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_alert_log_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_alert_log_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_settings: {
        Row: {
          address: string | null
          business_closes_at: string
          business_days: number[]
          business_opens_at: string
          created_at: string
          default_delivery_terms: string
          default_payment_terms: string
          discount_approval_threshold: number
          email: string | null
          gross_margin_pct: number | null
          legal_footer: string
          legal_name: string | null
          logo_path: string | null
          lost_reasons: string[]
          next_quote_number: number
          phones: string[]
          primary_color: string
          quote_number_includes_year: boolean
          quote_number_padding: number
          quote_prefix: string
          quote_validity_days: number
          secondary_color: string
          tax_id: string | null
          timezone: string
          unquoted_lead_alert_hours: number
          updated_at: string
          urgent_attention_hours: number
          vat_rate: number
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          business_closes_at?: string
          business_days?: number[]
          business_opens_at?: string
          created_at?: string
          default_delivery_terms?: string
          default_payment_terms?: string
          discount_approval_threshold?: number
          email?: string | null
          gross_margin_pct?: number | null
          legal_footer?: string
          legal_name?: string | null
          logo_path?: string | null
          lost_reasons?: string[]
          next_quote_number?: number
          phones?: string[]
          primary_color?: string
          quote_number_includes_year?: boolean
          quote_number_padding?: number
          quote_prefix?: string
          quote_validity_days?: number
          secondary_color?: string
          tax_id?: string | null
          timezone?: string
          unquoted_lead_alert_hours?: number
          updated_at?: string
          urgent_attention_hours?: number
          vat_rate?: number
          workshop_id: string
        }
        Update: {
          address?: string | null
          business_closes_at?: string
          business_days?: number[]
          business_opens_at?: string
          created_at?: string
          default_delivery_terms?: string
          default_payment_terms?: string
          discount_approval_threshold?: number
          email?: string | null
          gross_margin_pct?: number | null
          legal_footer?: string
          legal_name?: string | null
          logo_path?: string | null
          lost_reasons?: string[]
          next_quote_number?: number
          phones?: string[]
          primary_color?: string
          quote_number_includes_year?: boolean
          quote_number_padding?: number
          quote_prefix?: string
          quote_validity_days?: number
          secondary_color?: string
          tax_id?: string | null
          timezone?: string
          unquoted_lead_alert_hours?: number
          updated_at?: string
          urgent_attention_hours?: number
          vat_rate?: number
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commercial_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commercial_settings_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_emails: {
        Row: {
          attachments: NonNullable<Json>
          body_text: string
          cc_addresses: string[]
          contact_id: string
          conversation_id: string | null
          created_at: string
          direction: string
          from_address: string
          from_name: string | null
          id: string
          internet_message_id: string | null
          kind: string | null
          mailbox_email: string
          mailbox_user_id: string | null
          provider_message_id: string
          quote_id: string | null
          read_at: string | null
          read_by: string | null
          sent_at: string
          sent_from_panel: boolean
          service_request_id: string | null
          subject: string | null
          to_addresses: string[]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body_text?: string
          cc_addresses?: string[]
          contact_id: string
          conversation_id?: string | null
          created_at?: string
          direction: string
          from_address: string
          from_name?: string | null
          id?: string
          internet_message_id?: string | null
          kind?: string | null
          mailbox_email: string
          mailbox_user_id?: string | null
          provider_message_id: string
          quote_id?: string | null
          read_at?: string | null
          read_by?: string | null
          sent_at: string
          sent_from_panel?: boolean
          service_request_id?: string | null
          subject?: string | null
          to_addresses?: string[]
          workshop_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body_text?: string
          cc_addresses?: string[]
          contact_id?: string
          conversation_id?: string | null
          created_at?: string
          direction?: string
          from_address?: string
          from_name?: string | null
          id?: string
          internet_message_id?: string | null
          kind?: string | null
          mailbox_email?: string
          mailbox_user_id?: string | null
          provider_message_id?: string
          quote_id?: string | null
          read_at?: string | null
          read_by?: string | null
          sent_at?: string
          sent_from_panel?: boolean
          service_request_id?: string | null
          subject?: string | null
          to_addresses?: string[]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_emails_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_mailbox_user_id_fkey"
            columns: ["mailbox_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_read_by_fkey"
            columns: ["read_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_emails_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          archived: boolean | null
          closed_at: string | null
          company_name: string | null
          created_at: string
          detected_intent: string | null
          did_schedule: boolean | null
          email: string | null
          field_sources: NonNullable<Json>
          id: string
          instagram_id: string | null
          intent_confidence: number | null
          last_analyzed_at: string | null
          lead_score: number | null
          lead_score_reasoning: string | null
          name: string
          notes: string | null
          phone: string | null
          quote_sent: boolean | null
          quote_sent_at: string | null
          recontact_at: string | null
          recontact_reason: string | null
          schedule_confidence: number | null
          should_recontact: boolean | null
          tags: string[] | null
          tax_id: string | null
          vehicle_brand: string | null
          vehicle_model: string | null
          vehicle_year: number | null
          web_session_id: string | null
          whatsapp_id: string | null
          workshop_id: string
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          archived?: boolean | null
          closed_at?: string | null
          company_name?: string | null
          created_at?: string
          detected_intent?: string | null
          did_schedule?: boolean | null
          email?: string | null
          field_sources?: NonNullable<Json>
          id?: string
          instagram_id?: string | null
          intent_confidence?: number | null
          last_analyzed_at?: string | null
          lead_score?: number | null
          lead_score_reasoning?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          quote_sent?: boolean | null
          quote_sent_at?: string | null
          recontact_at?: string | null
          recontact_reason?: string | null
          schedule_confidence?: number | null
          should_recontact?: boolean | null
          tags?: string[] | null
          tax_id?: string | null
          vehicle_brand?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
          web_session_id?: string | null
          whatsapp_id?: string | null
          workshop_id: string
          zone?: string | null
        }
        Update: {
          archived?: boolean | null
          closed_at?: string | null
          company_name?: string | null
          created_at?: string
          detected_intent?: string | null
          did_schedule?: boolean | null
          email?: string | null
          field_sources?: NonNullable<Json>
          id?: string
          instagram_id?: string | null
          intent_confidence?: number | null
          last_analyzed_at?: string | null
          lead_score?: number | null
          lead_score_reasoning?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          quote_sent?: boolean | null
          quote_sent_at?: string | null
          recontact_at?: string | null
          recontact_reason?: string | null
          schedule_confidence?: number | null
          should_recontact?: boolean | null
          tags?: string[] | null
          tax_id?: string | null
          vehicle_brand?: string | null
          vehicle_model?: string | null
          vehicle_year?: number | null
          web_session_id?: string | null
          whatsapp_id?: string | null
          workshop_id?: string
          zone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_product_events: {
        Row: {
          contact_id: string
          conversation_id: string
          created_at: string
          detail: NonNullable<Json>
          event_type: string
          id: string
          sku_normalized: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          conversation_id: string
          created_at?: string
          detail?: NonNullable<Json>
          event_type: string
          id?: string
          sku_normalized?: string | null
          workshop_id: string
        }
        Update: {
          contact_id?: string
          conversation_id?: string
          created_at?: string
          detail?: NonNullable<Json>
          event_type?: string
          id?: string
          sku_normalized?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_product_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_product_events_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_product_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_product_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_product_events_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          ai_summary: string | null
          assigned_to_user_id: string | null
          bot_paused: boolean | null
          bot_state: NonNullable<Json>
          contact_id: string
          created_at: string
          id: string
          last_message_at: string | null
          last_message_text: string | null
          sentiment: string | null
          status: Database["public"]["Enums"]["conversation_status"]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          ai_summary?: string | null
          assigned_to_user_id?: string | null
          bot_paused?: boolean | null
          bot_state?: NonNullable<Json>
          contact_id: string
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_text?: string | null
          sentiment?: string | null
          status?: Database["public"]["Enums"]["conversation_status"]
          workshop_id: string
        }
        Update: {
          ai_summary?: string | null
          assigned_to_user_id?: string | null
          bot_paused?: boolean | null
          bot_state?: NonNullable<Json>
          contact_id?: string
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_message_text?: string | null
          sentiment?: string | null
          status?: Database["public"]["Enums"]["conversation_status"]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_assigned_to_user_id_fkey"
            columns: ["assigned_to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      email_reminder_logs: {
        Row: {
          appointment_id: string
          email_to: string
          error_message: string | null
          id: string
          reminder_type: string
          sent_at: string
          status: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          email_to: string
          error_message?: string | null
          id?: string
          reminder_type: string
          sent_at?: string
          status?: string | null
          workshop_id: string
        }
        Update: {
          appointment_id?: string
          email_to?: string
          error_message?: string | null
          id?: string
          reminder_type?: string
          sent_at?: string
          status?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_reminder_logs_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reminder_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reminder_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reminder_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      email_reviews: {
        Row: {
          answered: string | null
          contact_email_id: string
          contact_id: string
          created_at: string
          improve: string | null
          model: string | null
          next_step: boolean | null
          next_step_text: string | null
          risks: string[]
          seller_id: string | null
          status: string
          strengths: string[]
          summary: string | null
          tone: number | null
          tone_label: string | null
          unanswered: string[]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          answered?: string | null
          contact_email_id: string
          contact_id: string
          created_at?: string
          improve?: string | null
          model?: string | null
          next_step?: boolean | null
          next_step_text?: string | null
          risks?: string[]
          seller_id?: string | null
          status?: string
          strengths?: string[]
          summary?: string | null
          tone?: number | null
          tone_label?: string | null
          unanswered?: string[]
          workshop_id: string
        }
        Update: {
          answered?: string | null
          contact_email_id?: string
          contact_id?: string
          created_at?: string
          improve?: string | null
          model?: string | null
          next_step?: boolean | null
          next_step_text?: string | null
          risks?: string[]
          seller_id?: string | null
          status?: string
          strengths?: string[]
          summary?: string | null
          tone?: number | null
          tone_label?: string | null
          unanswered?: string[]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_reviews_contact_email_id_fkey"
            columns: ["contact_email_id"]
            isOneToOne: true
            referencedRelation: "contact_emails"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reviews_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reviews_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reviews_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reviews_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_reviews_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      health_logs: {
        Row: {
          category: string
          created_at: string
          event_type: string
          id: string
          message: string
          metadata: Json | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_by: string | null
          workshop_id: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          event_type: string
          id?: string
          message: string
          metadata?: Json | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          workshop_id?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          event_type?: string
          id?: string
          message?: string
          metadata?: Json | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_by?: string | null
          workshop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "health_logs_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "health_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          last_checked_at: string | null
          metadata: Json | null
          provider: string
          status: string
          updated_at: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          last_checked_at?: string | null
          metadata?: Json | null
          provider: string
          status?: string
          updated_at?: string
          workshop_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          last_checked_at?: string | null
          metadata?: Json | null
          provider?: string
          status?: string
          updated_at?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrations_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrations_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrations_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_notification_logs: {
        Row: {
          appointment_id: string | null
          contact_id: string | null
          conversation_id: string | null
          created_at: string
          email_subject: string
          email_to: string
          error_message: string | null
          id: string
          notification_type: string
          service_request_id: string | null
          status: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          contact_id?: string | null
          conversation_id?: string | null
          created_at?: string
          email_subject: string
          email_to: string
          error_message?: string | null
          id?: string
          notification_type: string
          service_request_id?: string | null
          status?: string | null
          workshop_id: string
        }
        Update: {
          appointment_id?: string | null
          contact_id?: string | null
          conversation_id?: string | null
          created_at?: string
          email_subject?: string
          email_to?: string
          error_message?: string | null
          id?: string
          notification_type?: string
          service_request_id?: string | null
          status?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "internal_notification_logs_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_notification_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_notification_logs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_notification_logs_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_notification_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_notification_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "internal_notification_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["invite_status"]
          token: string
          workshop_id: string
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["invite_status"]
          token?: string
          workshop_id: string
          zone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["invite_status"]
          token?: string
          workshop_id?: string
          zone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_config: {
        Row: {
          buffer_minutes: number | null
          business_name: string | null
          cancellation_policy: string | null
          confirmation_message: string | null
          created_at: string | null
          default_schedule: Json | null
          id: string
          is_published: boolean | null
          logo_url: string | null
          lunch_break_end: string | null
          lunch_break_start: string | null
          primary_color: string | null
          published_at: string | null
          require_email: boolean | null
          require_name: boolean | null
          require_phone: boolean | null
          require_reason: boolean | null
          updated_at: string | null
          welcome_message: string | null
          wizard_completed: boolean | null
          wizard_current_step: number | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          buffer_minutes?: number | null
          business_name?: string | null
          cancellation_policy?: string | null
          confirmation_message?: string | null
          created_at?: string | null
          default_schedule?: Json | null
          id?: string
          is_published?: boolean | null
          logo_url?: string | null
          lunch_break_end?: string | null
          lunch_break_start?: string | null
          primary_color?: string | null
          published_at?: string | null
          require_email?: boolean | null
          require_name?: boolean | null
          require_phone?: boolean | null
          require_reason?: boolean | null
          updated_at?: string | null
          welcome_message?: string | null
          wizard_completed?: boolean | null
          wizard_current_step?: number | null
          workshop_id: string
        }
        Update: {
          buffer_minutes?: number | null
          business_name?: string | null
          cancellation_policy?: string | null
          confirmation_message?: string | null
          created_at?: string | null
          default_schedule?: Json | null
          id?: string
          is_published?: boolean | null
          logo_url?: string | null
          lunch_break_end?: string | null
          lunch_break_start?: string | null
          primary_color?: string | null
          published_at?: string | null
          require_email?: boolean | null
          require_name?: boolean | null
          require_phone?: boolean | null
          require_reason?: boolean | null
          updated_at?: string | null
          welcome_message?: string | null
          wizard_completed?: boolean | null
          wizard_current_step?: number | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "landing_config_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_config_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_config_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_services: {
        Row: {
          created_at: string | null
          description: string | null
          duration_minutes: number
          id: string
          is_active: boolean | null
          name: string
          price: number | null
          sort_order: number | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean | null
          name: string
          price?: number | null
          sort_order?: number | null
          workshop_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean | null
          name?: string
          price?: number | null
          sort_order?: number | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "landing_services_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_services_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_services_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_team: {
        Row: {
          created_at: string | null
          id: string
          name: string
          photo_url: string | null
          profile_id: string | null
          role: string | null
          show_on_landing: boolean | null
          sort_order: number | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          photo_url?: string | null
          profile_id?: string | null
          role?: string | null
          show_on_landing?: boolean | null
          sort_order?: number | null
          workshop_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          photo_url?: string | null
          profile_id?: string | null
          role?: string | null
          show_on_landing?: boolean | null
          sort_order?: number | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "landing_team_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_team_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_team_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_team_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_call_guide_feedback: {
        Row: {
          comment: string | null
          created_at: string
          guide_id: string
          id: string
          updated_at: string
          useful: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          guide_id: string
          id?: string
          updated_at?: string
          useful: boolean
          user_id?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          guide_id?: string
          id?: string
          updated_at?: string
          useful?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_call_guide_feedback_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "lead_call_guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_call_guide_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_call_guides: {
        Row: {
          contact_id: string
          content: NonNullable<Json>
          generated_at: string
          generated_by: string | null
          id: string
          last_message_at: string | null
          model: string | null
          service_request_id: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          content: NonNullable<Json>
          generated_at?: string
          generated_by?: string | null
          id?: string
          last_message_at?: string | null
          model?: string | null
          service_request_id: string
          workshop_id: string
        }
        Update: {
          contact_id?: string
          content?: NonNullable<Json>
          generated_at?: string
          generated_by?: string | null
          id?: string
          last_message_at?: string | null
          model?: string | null
          service_request_id?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_call_guides_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_call_guides_generated_by_fkey"
            columns: ["generated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_call_guides_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: true
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_call_guides_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_call_guides_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_call_guides_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_next_actions: {
        Row: {
          action: string
          action_type: string
          active: boolean
          argument: string | null
          basis_at: string
          contact_id: string
          created_at: string
          done_at: string | null
          done_by: string | null
          done_note: string | null
          due_date: string
          evidence: string | null
          id: string
          model: string | null
          reason: string | null
          service_request_id: string
          staff_id: string | null
          superseded_at: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          action_type: string
          active?: boolean
          argument?: string | null
          basis_at: string
          contact_id: string
          created_at?: string
          done_at?: string | null
          done_by?: string | null
          done_note?: string | null
          due_date: string
          evidence?: string | null
          id?: string
          model?: string | null
          reason?: string | null
          service_request_id: string
          staff_id?: string | null
          superseded_at?: string | null
          workshop_id: string
        }
        Update: {
          action?: string
          action_type?: string
          active?: boolean
          argument?: string | null
          basis_at?: string
          contact_id?: string
          created_at?: string
          done_at?: string | null
          done_by?: string | null
          done_note?: string | null
          due_date?: string
          evidence?: string | null
          id?: string
          model?: string | null
          reason?: string | null
          service_request_id?: string
          staff_id?: string | null
          superseded_at?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_next_actions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_next_actions_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_next_actions_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_next_actions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_next_actions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_next_actions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_next_actions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_leads: {
        Row: {
          company: string | null
          created_at: string
          email: string
          id: string
          industry: string | null
          message: string | null
          metadata: Json | null
          name: string
          owner: string | null
          phone: string | null
          source: string | null
          status: string
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          id?: string
          industry?: string | null
          message?: string | null
          metadata?: Json | null
          name: string
          owner?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          id?: string
          industry?: string | null
          message?: string | null
          metadata?: Json | null
          name?: string
          owner?: string | null
          phone?: string | null
          source?: string | null
          status?: string
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_leads_owner_fkey"
            columns: ["owner"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_batches: {
        Row: {
          batch_started_at: string
          conversation_id: string
          created_at: string
          id: string
          is_completed: boolean
          is_processing: boolean
          last_message_at: string
          message_count: number
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          batch_started_at?: string
          conversation_id: string
          created_at?: string
          id?: string
          is_completed?: boolean
          is_processing?: boolean
          last_message_at?: string
          message_count?: number
          workshop_id: string
        }
        Update: {
          batch_started_at?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_completed?: boolean
          is_processing?: boolean
          last_message_at?: string
          message_count?: number
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_batches_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_batches_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_batches_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_batches_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          channel: string
          conversation_id: string
          created_at: string
          direction: Database["public"]["Enums"]["message_direction"]
          id: string
          metadata: Json | null
          text: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          conversation_id: string
          created_at?: string
          direction: Database["public"]["Enums"]["message_direction"]
          id?: string
          metadata?: Json | null
          text: string
          workshop_id: string
        }
        Update: {
          channel?: string
          conversation_id?: string
          created_at?: string
          direction?: Database["public"]["Enums"]["message_direction"]
          id?: string
          metadata?: Json | null
          text?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_reports: {
        Row: {
          appointments_count: number | null
          avg_response_time_minutes: number | null
          conversations_count: number | null
          conversion_rate: number | null
          emailed_at: string | null
          generated_at: string
          handoffs_count: number | null
          hot_leads_count: number | null
          id: string
          report_month: string
          top_intents: Json | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          appointments_count?: number | null
          avg_response_time_minutes?: number | null
          conversations_count?: number | null
          conversion_rate?: number | null
          emailed_at?: string | null
          generated_at?: string
          handoffs_count?: number | null
          hot_leads_count?: number | null
          id?: string
          report_month: string
          top_intents?: Json | null
          workshop_id: string
        }
        Update: {
          appointments_count?: number | null
          avg_response_time_minutes?: number | null
          conversations_count?: number | null
          conversion_rate?: number | null
          emailed_at?: string | null
          generated_at?: string
          handoffs_count?: number | null
          hot_leads_count?: number | null
          id?: string
          report_month?: string
          top_intents?: Json | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_reports_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_reports_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "monthly_reports_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          appointment_id: string | null
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string | null
          notes: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string | null
          notes?: string | null
          read_at?: string | null
          title: string
          type?: string
          user_id?: string | null
          workshop_id: string
        }
        Update: {
          appointment_id?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string | null
          notes?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      parts_catalog: {
        Row: {
          brand: string | null
          code: string
          code_normalized: string
          connections: string | null
          created_at: string
          datasheet_blocked: boolean
          datasheet_file: string | null
          equivalent_codes: string[]
          family: string
          flow_lmin: number | null
          id: string
          internal_description: string | null
          kind: string
          manufacturer_code: string | null
          model: string | null
          name: string | null
          nozzle_size: string | null
          part_type: string | null
          phase: number | null
          pressure_bar: number | null
          publishable: boolean
          publishable_note: string | null
          source_file: string | null
          specs: NonNullable<Json>
          temp_max: number | null
          updated_at: string
          used_in: string[]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          code: string
          code_normalized: string
          connections?: string | null
          created_at?: string
          datasheet_blocked?: boolean
          datasheet_file?: string | null
          equivalent_codes?: string[]
          family: string
          flow_lmin?: number | null
          id?: string
          internal_description?: string | null
          kind: string
          manufacturer_code?: string | null
          model?: string | null
          name?: string | null
          nozzle_size?: string | null
          part_type?: string | null
          phase?: number | null
          pressure_bar?: number | null
          publishable?: boolean
          publishable_note?: string | null
          source_file?: string | null
          specs?: NonNullable<Json>
          temp_max?: number | null
          updated_at?: string
          used_in?: string[]
          workshop_id: string
        }
        Update: {
          brand?: string | null
          code?: string
          code_normalized?: string
          connections?: string | null
          created_at?: string
          datasheet_blocked?: boolean
          datasheet_file?: string | null
          equivalent_codes?: string[]
          family?: string
          flow_lmin?: number | null
          id?: string
          internal_description?: string | null
          kind?: string
          manufacturer_code?: string | null
          model?: string | null
          name?: string | null
          nozzle_size?: string | null
          part_type?: string | null
          phase?: number | null
          pressure_bar?: number | null
          publishable?: boolean
          publishable_note?: string | null
          source_file?: string | null
          specs?: NonNullable<Json>
          temp_max?: number | null
          updated_at?: string
          used_in?: string[]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parts_catalog_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parts_catalog_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parts_catalog_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_records: {
        Row: {
          amount_clp: number
          created_at: string | null
          id: string
          notes: string | null
          payment_date: string
          payment_method: string | null
          payment_type: string
          period_end: string | null
          period_start: string | null
          receipt_number: string | null
          recorded_by: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          amount_clp: number
          created_at?: string | null
          id?: string
          notes?: string | null
          payment_date: string
          payment_method?: string | null
          payment_type: string
          period_end?: string | null
          period_start?: string | null
          receipt_number?: string | null
          recorded_by?: string | null
          workshop_id: string
        }
        Update: {
          amount_clp?: number
          created_at?: string | null
          id?: string
          notes?: string | null
          payment_date?: string
          payment_method?: string | null
          payment_type?: string
          period_end?: string | null
          period_start?: string | null
          receipt_number?: string | null
          recorded_by?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_records_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_records_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_records_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_records_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          created_at: string
          id: string
          max_users: number | null
          name: string
          price_clp: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_users?: number | null
          name: string
          price_clp?: number
        }
        Update: {
          created_at?: string
          id?: string
          max_users?: number | null
          name?: string
          price_clp?: number
        }
        Relationships: []
      }
      platform_stats: {
        Row: {
          active_workshops: number
          created_at: string
          id: string
          stat_date: string
          total_ai_cost_usd: number
          total_auto_resolved: number
          total_conversations: number
          total_messages: number
          total_minutes_saved: number
          total_whatsapp_cost_usd: number
          total_workshops: number
        }
        ComputedFields: never
        Insert: {
          active_workshops?: number
          created_at?: string
          id?: string
          stat_date?: string
          total_ai_cost_usd?: number
          total_auto_resolved?: number
          total_conversations?: number
          total_messages?: number
          total_minutes_saved?: number
          total_whatsapp_cost_usd?: number
          total_workshops?: number
        }
        Update: {
          active_workshops?: number
          created_at?: string
          id?: string
          stat_date?: string
          total_ai_cost_usd?: number
          total_auto_resolved?: number
          total_conversations?: number
          total_messages?: number
          total_minutes_saved?: number
          total_whatsapp_cost_usd?: number
          total_workshops?: number
        }
        Relationships: []
      }
      product_catalog: {
        Row: {
          created_at: string
          datasheet_file: string | null
          datasheet_number: number | null
          flow_lmin: string | null
          id: string
          is_active: boolean
          motor_type: string | null
          nozzle_size: string | null
          outlet_connection: string | null
          pressure_bar: string | null
          price_max: number | null
          price_min: number | null
          replaced_by: string | null
          sku: string
          sku_normalized: string
          source_file: string | null
          temp_max: string | null
          updated_at: string
          water_type: string | null
          workshop_id: string
          catalog_line_description: string | null
        }
        ComputedFields: "catalog_line_description"
        Insert: {
          created_at?: string
          datasheet_file?: string | null
          datasheet_number?: number | null
          flow_lmin?: string | null
          id?: string
          is_active?: boolean
          motor_type?: string | null
          nozzle_size?: string | null
          outlet_connection?: string | null
          pressure_bar?: string | null
          price_max?: number | null
          price_min?: number | null
          replaced_by?: string | null
          sku: string
          sku_normalized: string
          source_file?: string | null
          temp_max?: string | null
          updated_at?: string
          water_type?: string | null
          workshop_id: string
        }
        Update: {
          created_at?: string
          datasheet_file?: string | null
          datasheet_number?: number | null
          flow_lmin?: string | null
          id?: string
          is_active?: boolean
          motor_type?: string | null
          nozzle_size?: string | null
          outlet_connection?: string | null
          pressure_bar?: string | null
          price_max?: number | null
          price_min?: number | null
          replaced_by?: string | null
          sku?: string
          sku_normalized?: string
          source_file?: string | null
          temp_max?: string | null
          updated_at?: string
          water_type?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_catalog_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_catalog_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_catalog_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          google_calendar_connected: boolean | null
          google_calendar_email: string | null
          google_calendar_id: string | null
          google_connected_at: string | null
          google_refresh_token: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["user_status"]
          workshop_id: string | null
          zone: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          google_calendar_connected?: boolean | null
          google_calendar_email?: string | null
          google_calendar_id?: string | null
          google_connected_at?: string | null
          google_refresh_token?: string | null
          id: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["user_status"]
          workshop_id?: string | null
          zone?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          google_calendar_connected?: boolean | null
          google_calendar_email?: string | null
          google_calendar_id?: string | null
          google_connected_at?: string | null
          google_refresh_token?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["user_status"]
          workshop_id?: string | null
          zone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_items: {
        Row: {
          address: string | null
          confidence: number | null
          contact_id: string
          conversation_id: string | null
          created_at: string | null
          currency: string | null
          duration: string | null
          extracted_at: string | null
          id: string
          location: string | null
          product_name: string
          quantity: number | null
          specifications: Json | null
          status: string | null
          total_price: number | null
          unit: string | null
          unit_price: number | null
          use_type: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          confidence?: number | null
          contact_id: string
          conversation_id?: string | null
          created_at?: string | null
          currency?: string | null
          duration?: string | null
          extracted_at?: string | null
          id?: string
          location?: string | null
          product_name: string
          quantity?: number | null
          specifications?: Json | null
          status?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          use_type?: string | null
          workshop_id: string
        }
        Update: {
          address?: string | null
          confidence?: number | null
          contact_id?: string
          conversation_id?: string | null
          created_at?: string | null
          currency?: string | null
          duration?: string | null
          extracted_at?: string | null
          id?: string
          location?: string | null
          product_name?: string
          quantity?: number | null
          specifications?: Json | null
          status?: string | null
          total_price?: number | null
          unit?: string | null
          unit_price?: number | null
          use_type?: string | null
          workshop_id?: string
        }
        Relationships: []
      }
      quote_lines: {
        Row: {
          created_at: string
          description: string
          discount_pct: number
          gross_amount: number | null
          id: string
          line_total: number | null
          position: number
          price_max: number | null
          price_min: number | null
          quantity: number
          quote_id: string
          sku: string | null
          sku_normalized: string | null
          source: string
          unit_price: number
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          discount_pct?: number
          gross_amount?: never
          id?: string
          line_total?: never
          position?: number
          price_max?: number | null
          price_min?: number | null
          quantity?: number
          quote_id: string
          sku?: string | null
          sku_normalized?: string | null
          source?: string
          unit_price?: number
          workshop_id: string
        }
        Update: {
          created_at?: string
          description?: string
          discount_pct?: number
          gross_amount?: never
          id?: string
          line_total?: never
          position?: number
          price_max?: number | null
          price_min?: number | null
          quantity?: number
          quote_id?: string
          sku?: string | null
          sku_normalized?: string | null
          source?: string
          unit_price?: number
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_lines_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_lines_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_lines_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_lines_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          client_address: string | null
          client_company: string | null
          client_email: string | null
          client_name: string
          client_phone: string | null
          client_tax_id: string | null
          closed_at: string | null
          contact_id: string
          conversation_id: string | null
          created_at: string
          created_by: string | null
          delivery_terms: string
          discount_over_threshold: boolean
          discount_total: number
          global_discount_pct: number
          gross_subtotal: number
          id: string
          issued_at: string | null
          issued_by: string | null
          legal_footer: string
          lost_reason: string | null
          max_discount_pct: number
          net_total: number
          notes: string | null
          payment_terms: string
          pdf_path: string | null
          quote_number: string | null
          revision_of: string | null
          sent_at: string | null
          sent_by: string | null
          sent_via: string | null
          service_request_id: string | null
          status: string
          total: number
          updated_at: string
          validity_days: number
          vat_rate: number
          vat_total: number
          void_reason: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          client_address?: string | null
          client_company?: string | null
          client_email?: string | null
          client_name: string
          client_phone?: string | null
          client_tax_id?: string | null
          closed_at?: string | null
          contact_id: string
          conversation_id?: string | null
          created_at?: string
          created_by?: string | null
          delivery_terms: string
          discount_over_threshold?: boolean
          discount_total?: number
          global_discount_pct?: number
          gross_subtotal?: number
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          legal_footer: string
          lost_reason?: string | null
          max_discount_pct?: number
          net_total?: number
          notes?: string | null
          payment_terms: string
          pdf_path?: string | null
          quote_number?: string | null
          revision_of?: string | null
          sent_at?: string | null
          sent_by?: string | null
          sent_via?: string | null
          service_request_id?: string | null
          status?: string
          total?: number
          updated_at?: string
          validity_days: number
          vat_rate: number
          vat_total?: number
          void_reason?: string | null
          workshop_id: string
        }
        Update: {
          client_address?: string | null
          client_company?: string | null
          client_email?: string | null
          client_name?: string
          client_phone?: string | null
          client_tax_id?: string | null
          closed_at?: string | null
          contact_id?: string
          conversation_id?: string | null
          created_at?: string
          created_by?: string | null
          delivery_terms?: string
          discount_over_threshold?: boolean
          discount_total?: number
          global_discount_pct?: number
          gross_subtotal?: number
          id?: string
          issued_at?: string | null
          issued_by?: string | null
          legal_footer?: string
          lost_reason?: string | null
          max_discount_pct?: number
          net_total?: number
          notes?: string | null
          payment_terms?: string
          pdf_path?: string | null
          quote_number?: string | null
          revision_of?: string | null
          sent_at?: string | null
          sent_by?: string | null
          sent_via?: string | null
          service_request_id?: string | null
          status?: string
          total?: number
          updated_at?: string
          validity_days?: number
          vat_rate?: number
          vat_total?: number
          void_reason?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_revision_of_fkey"
            columns: ["revision_of"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_service_request_id_fkey"
            columns: ["service_request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_logs: {
        Row: {
          appointment_id: string | null
          contact_id: string | null
          created_at: string | null
          error_message: string | null
          id: string
          message_sent: string | null
          message_type: string
          provider_message_id: string | null
          reminder_type: string
          status: string | null
          template_name: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          appointment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          message_sent?: string | null
          message_type: string
          provider_message_id?: string | null
          reminder_type: string
          status?: string | null
          template_name?: string | null
          workshop_id: string
        }
        Update: {
          appointment_id?: string | null
          contact_id?: string | null
          created_at?: string | null
          error_message?: string | null
          id?: string
          message_sent?: string | null
          message_type?: string
          provider_message_id?: string | null
          reminder_type?: string
          status?: string | null
          template_name?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_logs_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_playbook_docs: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          is_active: boolean
          title: string
          updated_at: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
          workshop_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_playbook_docs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_playbook_docs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_playbook_docs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          address: string | null
          assigned_at: string | null
          assigned_staff_id: string | null
          auto_created: boolean
          closed_at: string | null
          comuna: string | null
          contact_id: string
          conversation_id: string | null
          created_at: string
          description: string | null
          estimated_value: number | null
          first_contact_at: string | null
          id: string
          lost_reason: string | null
          notes: string | null
          preferred_time_window: string | null
          qualification: Json | null
          quote_amount: number | null
          quote_file_url: string | null
          quoted_at: string | null
          quoted_by: string | null
          service_category: string
          source: Database["public"]["Enums"]["request_source"]
          status: Database["public"]["Enums"]["service_request_status"]
          updated_at: string
          urgency: Database["public"]["Enums"]["request_urgency"]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          assigned_at?: string | null
          assigned_staff_id?: string | null
          auto_created?: boolean
          closed_at?: string | null
          comuna?: string | null
          contact_id: string
          conversation_id?: string | null
          created_at?: string
          description?: string | null
          estimated_value?: number | null
          first_contact_at?: string | null
          id?: string
          lost_reason?: string | null
          notes?: string | null
          preferred_time_window?: string | null
          qualification?: Json | null
          quote_amount?: number | null
          quote_file_url?: string | null
          quoted_at?: string | null
          quoted_by?: string | null
          service_category: string
          source?: Database["public"]["Enums"]["request_source"]
          status?: Database["public"]["Enums"]["service_request_status"]
          updated_at?: string
          urgency?: Database["public"]["Enums"]["request_urgency"]
          workshop_id: string
        }
        Update: {
          address?: string | null
          assigned_at?: string | null
          assigned_staff_id?: string | null
          auto_created?: boolean
          closed_at?: string | null
          comuna?: string | null
          contact_id?: string
          conversation_id?: string | null
          created_at?: string
          description?: string | null
          estimated_value?: number | null
          first_contact_at?: string | null
          id?: string
          lost_reason?: string | null
          notes?: string | null
          preferred_time_window?: string | null
          qualification?: Json | null
          quote_amount?: number | null
          quote_file_url?: string | null
          quoted_at?: string | null
          quoted_by?: string | null
          service_category?: string
          source?: Database["public"]["Enums"]["request_source"]
          status?: Database["public"]["Enums"]["service_request_status"]
          updated_at?: string
          urgency?: Database["public"]["Enums"]["request_urgency"]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_assigned_staff_id_fkey"
            columns: ["assigned_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_quoted_by_fkey"
            columns: ["quoted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_mailboxes: {
        Row: {
          access_token: string | null
          connected_at: string
          display_name: string | null
          email: string
          inbox_synced_until: string | null
          last_error: string | null
          last_sync_at: string | null
          provider: string
          refresh_token: string
          sent_synced_until: string | null
          status: string
          token_expires_at: string | null
          updated_at: string
          user_id: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          connected_at?: string
          display_name?: string | null
          email: string
          inbox_synced_until?: string | null
          last_error?: string | null
          last_sync_at?: string | null
          provider?: string
          refresh_token: string
          sent_synced_until?: string | null
          status?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
          workshop_id: string
        }
        Update: {
          access_token?: string | null
          connected_at?: string
          display_name?: string | null
          email?: string
          inbox_synced_until?: string | null
          last_error?: string | null
          last_sync_at?: string | null
          provider?: string
          refresh_token?: string
          sent_synced_until?: string | null
          status?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_mailboxes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_mailboxes_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_mailboxes_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_mailboxes_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          max_users: number | null
          plan_id: string
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          max_users?: number | null
          plan_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          workshop_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          max_users?: number | null
          plan_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      system_alerts: {
        Row: {
          created_at: string
          id: string
          message: string | null
          resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          title: string
          type: string
          workshop_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          severity: string
          title: string
          type: string
          workshop_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          title?: string
          type?: string
          workshop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "system_alerts_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_alerts_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_alerts_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "system_alerts_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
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
        ComputedFields: never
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
      web_chat_logs: {
        Row: {
          bot_reply_preview: string | null
          created_at: string
          event_type: string
          id: string
          message_preview: string | null
          metadata: Json | null
          origin: string | null
          session_id: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          bot_reply_preview?: string | null
          created_at?: string
          event_type: string
          id?: string
          message_preview?: string | null
          metadata?: Json | null
          origin?: string | null
          session_id: string
          workshop_id: string
        }
        Update: {
          bot_reply_preview?: string | null
          created_at?: string
          event_type?: string
          id?: string
          message_preview?: string | null
          metadata?: Json | null
          origin?: string | null
          session_id?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "web_chat_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "web_chat_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "web_chat_logs_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      workshop_billing: {
        Row: {
          billing_contact_email: string | null
          billing_contact_name: string | null
          billing_contact_phone: string | null
          billing_day: number | null
          created_at: string | null
          discount_ends_at: string | null
          discount_percent: number | null
          id: string
          internal_notes: string | null
          last_payment_amount: number | null
          last_payment_date: string | null
          monthly_fee_clp: number | null
          next_billing_date: string | null
          payment_method: string | null
          payment_status: string | null
          razon_social: string | null
          rut: string | null
          setup_fee_clp: number | null
          setup_fee_paid: boolean | null
          setup_notes: string | null
          setup_paid_at: string | null
          updated_at: string | null
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          billing_contact_email?: string | null
          billing_contact_name?: string | null
          billing_contact_phone?: string | null
          billing_day?: number | null
          created_at?: string | null
          discount_ends_at?: string | null
          discount_percent?: number | null
          id?: string
          internal_notes?: string | null
          last_payment_amount?: number | null
          last_payment_date?: string | null
          monthly_fee_clp?: number | null
          next_billing_date?: string | null
          payment_method?: string | null
          payment_status?: string | null
          razon_social?: string | null
          rut?: string | null
          setup_fee_clp?: number | null
          setup_fee_paid?: boolean | null
          setup_notes?: string | null
          setup_paid_at?: string | null
          updated_at?: string | null
          workshop_id: string
        }
        Update: {
          billing_contact_email?: string | null
          billing_contact_name?: string | null
          billing_contact_phone?: string | null
          billing_day?: number | null
          created_at?: string | null
          discount_ends_at?: string | null
          discount_percent?: number | null
          id?: string
          internal_notes?: string | null
          last_payment_amount?: number | null
          last_payment_date?: string | null
          monthly_fee_clp?: number | null
          next_billing_date?: string | null
          payment_method?: string | null
          payment_status?: string | null
          razon_social?: string | null
          rut?: string | null
          setup_fee_clp?: number | null
          setup_fee_paid?: boolean | null
          setup_notes?: string | null
          setup_paid_at?: string | null
          updated_at?: string | null
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workshop_billing_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_billing_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_billing_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      workshop_gmail_tokens: {
        Row: {
          access_token: string | null
          connected_at: string
          created_at: string
          gmail_email: string
          id: string
          last_used_at: string | null
          refresh_token: string
          token_expires_at: string | null
          updated_at: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          connected_at?: string
          created_at?: string
          gmail_email: string
          id?: string
          last_used_at?: string | null
          refresh_token: string
          token_expires_at?: string | null
          updated_at?: string
          workshop_id: string
        }
        Update: {
          access_token?: string | null
          connected_at?: string
          created_at?: string
          gmail_email?: string
          id?: string
          last_used_at?: string | null
          refresh_token?: string
          token_expires_at?: string | null
          updated_at?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workshop_gmail_tokens_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_gmail_tokens_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_gmail_tokens_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: true
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      workshop_zones: {
        Row: {
          aliases: string[]
          color: string
          created_at: string
          id: string
          is_active: boolean
          key: string
          label: string
          notification_email: string | null
          sort_order: number
          updated_at: string
          workshop_id: string
        }
        ComputedFields: never
        Insert: {
          aliases?: string[]
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          key: string
          label: string
          notification_email?: string | null
          sort_order?: number
          updated_at?: string
          workshop_id: string
        }
        Update: {
          aliases?: string[]
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          key?: string
          label?: string
          notification_email?: string | null
          sort_order?: number
          updated_at?: string
          workshop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workshop_zones_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "superadmin_workshops_view"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_zones_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workshop_zones_workshop_id_fkey"
            columns: ["workshop_id"]
            isOneToOne: false
            referencedRelation: "workshops_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      workshops: {
        Row: {
          address: string | null
          admin_notification_email: string | null
          booking_mode: string
          booking_url: string | null
          bot_enabled: boolean | null
          category: string | null
          city: string | null
          created_at: string
          email_button_color: string | null
          email_logo_url: string | null
          email_monthly_report: boolean | null
          email_notifications_appointment: boolean | null
          email_notifications_handoff: boolean | null
          email_notifications_hot_lead: boolean | null
          email_notifications_quotation: boolean | null
          email_primary_color: string | null
          email_reminders_enabled: boolean | null
          email_sender_name: string | null
          email_use_branding: boolean | null
          features: NonNullable<Json>
          gmail_connected: boolean | null
          gmail_connected_at: string | null
          gmail_email: string | null
          id: string
          instagram_access_token: string | null
          instagram_connected: boolean | null
          instagram_connected_at: string | null
          instagram_page_id: string | null
          is_active: boolean
          max_storage_bytes: number
          name: string
          phone: string | null
          slug: string | null
          twilio_phone_number: string | null
          twilio_phone_sid: string | null
          web_chat_allowed_domains: string[] | null
          web_chat_enabled: boolean | null
          web_chat_position: string | null
          web_chat_primary_color: string | null
          web_chat_title: string | null
          web_chat_welcome_message: string | null
          web_chat_z_index: string | null
          whatsapp_access_token: string | null
          whatsapp_business_account_id: string | null
          whatsapp_connected: boolean | null
          whatsapp_connected_at: string | null
          whatsapp_phone_number_id: string | null
          whatsapp_provider: string
          whatsapp_verify_token: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          admin_notification_email?: string | null
          booking_mode?: string
          booking_url?: string | null
          bot_enabled?: boolean | null
          category?: string | null
          city?: string | null
          created_at?: string
          email_button_color?: string | null
          email_logo_url?: string | null
          email_monthly_report?: boolean | null
          email_notifications_appointment?: boolean | null
          email_notifications_handoff?: boolean | null
          email_notifications_hot_lead?: boolean | null
          email_notifications_quotation?: boolean | null
          email_primary_color?: string | null
          email_reminders_enabled?: boolean | null
          email_sender_name?: string | null
          email_use_branding?: boolean | null
          features?: NonNullable<Json>
          gmail_connected?: boolean | null
          gmail_connected_at?: string | null
          gmail_email?: string | null
          id?: string
          instagram_access_token?: string | null
          instagram_connected?: boolean | null
          instagram_connected_at?: string | null
          instagram_page_id?: string | null
          is_active?: boolean
          max_storage_bytes?: number
          name: string
          phone?: string | null
          slug?: string | null
          twilio_phone_number?: string | null
          twilio_phone_sid?: string | null
          web_chat_allowed_domains?: string[] | null
          web_chat_enabled?: boolean | null
          web_chat_position?: string | null
          web_chat_primary_color?: string | null
          web_chat_title?: string | null
          web_chat_welcome_message?: string | null
          web_chat_z_index?: string | null
          whatsapp_access_token?: string | null
          whatsapp_business_account_id?: string | null
          whatsapp_connected?: boolean | null
          whatsapp_connected_at?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_provider?: string
          whatsapp_verify_token?: string | null
        }
        Update: {
          address?: string | null
          admin_notification_email?: string | null
          booking_mode?: string
          booking_url?: string | null
          bot_enabled?: boolean | null
          category?: string | null
          city?: string | null
          created_at?: string
          email_button_color?: string | null
          email_logo_url?: string | null
          email_monthly_report?: boolean | null
          email_notifications_appointment?: boolean | null
          email_notifications_handoff?: boolean | null
          email_notifications_hot_lead?: boolean | null
          email_notifications_quotation?: boolean | null
          email_primary_color?: string | null
          email_reminders_enabled?: boolean | null
          email_sender_name?: string | null
          email_use_branding?: boolean | null
          features?: NonNullable<Json>
          gmail_connected?: boolean | null
          gmail_connected_at?: string | null
          gmail_email?: string | null
          id?: string
          instagram_access_token?: string | null
          instagram_connected?: boolean | null
          instagram_connected_at?: string | null
          instagram_page_id?: string | null
          is_active?: boolean
          max_storage_bytes?: number
          name?: string
          phone?: string | null
          slug?: string | null
          twilio_phone_number?: string | null
          twilio_phone_sid?: string | null
          web_chat_allowed_domains?: string[] | null
          web_chat_enabled?: boolean | null
          web_chat_position?: string | null
          web_chat_primary_color?: string | null
          web_chat_title?: string | null
          web_chat_welcome_message?: string | null
          web_chat_z_index?: string | null
          whatsapp_access_token?: string | null
          whatsapp_business_account_id?: string | null
          whatsapp_connected?: boolean | null
          whatsapp_connected_at?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_provider?: string
          whatsapp_verify_token?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      superadmin_workshops_view: {
        Row: {
          appointments_30d: number | null
          churn_risk: string | null
          conversations_7d: number | null
          created_at: string | null
          id: string | null
          is_active: boolean | null
          last_activity: string | null
          name: string | null
          plan_name: string | null
          plan_price: number | null
          slug: string | null
          staff_count: number | null
          subscription_ends: string | null
          subscription_started: string | null
          subscription_status:
            | Database["public"]["Enums"]["subscription_status"]
            | null
          whatsapp_connected: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      workshops_safe: {
        Row: {
          address: string | null
          admin_notification_email: string | null
          booking_mode: string | null
          booking_url: string | null
          bot_enabled: boolean | null
          category: string | null
          city: string | null
          created_at: string | null
          email_button_color: string | null
          email_logo_url: string | null
          email_monthly_report: boolean | null
          email_notifications_appointment: boolean | null
          email_notifications_handoff: boolean | null
          email_notifications_hot_lead: boolean | null
          email_notifications_quotation: boolean | null
          email_primary_color: string | null
          email_reminders_enabled: boolean | null
          email_sender_name: string | null
          email_use_branding: boolean | null
          features: Json | null
          gmail_connected: boolean | null
          gmail_connected_at: string | null
          gmail_email: string | null
          id: string | null
          instagram_connected: boolean | null
          instagram_connected_at: string | null
          instagram_page_id: string | null
          is_active: boolean | null
          max_storage_bytes: number | null
          name: string | null
          phone: string | null
          slug: string | null
          twilio_phone_number: string | null
          twilio_phone_sid: string | null
          web_chat_allowed_domains: string[] | null
          web_chat_enabled: boolean | null
          web_chat_position: string | null
          web_chat_primary_color: string | null
          web_chat_title: string | null
          web_chat_welcome_message: string | null
          web_chat_z_index: string | null
          whatsapp_business_account_id: string | null
          whatsapp_connected: boolean | null
          whatsapp_connected_at: string | null
          whatsapp_phone_number_id: string | null
          whatsapp_provider: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          admin_notification_email?: string | null
          booking_mode?: string | null
          booking_url?: string | null
          bot_enabled?: boolean | null
          category?: string | null
          city?: string | null
          created_at?: string | null
          email_button_color?: string | null
          email_logo_url?: string | null
          email_monthly_report?: boolean | null
          email_notifications_appointment?: boolean | null
          email_notifications_handoff?: boolean | null
          email_notifications_hot_lead?: boolean | null
          email_notifications_quotation?: boolean | null
          email_primary_color?: string | null
          email_reminders_enabled?: boolean | null
          email_sender_name?: string | null
          email_use_branding?: boolean | null
          features?: Json | null
          gmail_connected?: boolean | null
          gmail_connected_at?: string | null
          gmail_email?: string | null
          id?: string | null
          instagram_connected?: boolean | null
          instagram_connected_at?: string | null
          instagram_page_id?: string | null
          is_active?: boolean | null
          max_storage_bytes?: number | null
          name?: string | null
          phone?: string | null
          slug?: string | null
          twilio_phone_number?: string | null
          twilio_phone_sid?: string | null
          web_chat_allowed_domains?: string[] | null
          web_chat_enabled?: boolean | null
          web_chat_position?: string | null
          web_chat_primary_color?: string | null
          web_chat_title?: string | null
          web_chat_welcome_message?: string | null
          web_chat_z_index?: string | null
          whatsapp_business_account_id?: string | null
          whatsapp_connected?: boolean | null
          whatsapp_connected_at?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_provider?: string | null
        }
        Update: {
          address?: string | null
          admin_notification_email?: string | null
          booking_mode?: string | null
          booking_url?: string | null
          bot_enabled?: boolean | null
          category?: string | null
          city?: string | null
          created_at?: string | null
          email_button_color?: string | null
          email_logo_url?: string | null
          email_monthly_report?: boolean | null
          email_notifications_appointment?: boolean | null
          email_notifications_handoff?: boolean | null
          email_notifications_hot_lead?: boolean | null
          email_notifications_quotation?: boolean | null
          email_primary_color?: string | null
          email_reminders_enabled?: boolean | null
          email_sender_name?: string | null
          email_use_branding?: boolean | null
          features?: Json | null
          gmail_connected?: boolean | null
          gmail_connected_at?: string | null
          gmail_email?: string | null
          id?: string | null
          instagram_connected?: boolean | null
          instagram_connected_at?: string | null
          instagram_page_id?: string | null
          is_active?: boolean | null
          max_storage_bytes?: number | null
          name?: string | null
          phone?: string | null
          slug?: string | null
          twilio_phone_number?: string | null
          twilio_phone_sid?: string | null
          web_chat_allowed_domains?: string[] | null
          web_chat_enabled?: boolean | null
          web_chat_position?: string | null
          web_chat_primary_color?: string | null
          web_chat_title?: string | null
          web_chat_welcome_message?: string | null
          web_chat_z_index?: string | null
          whatsapp_business_account_id?: string | null
          whatsapp_connected?: boolean | null
          whatsapp_connected_at?: string | null
          whatsapp_phone_number_id?: string | null
          whatsapp_provider?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_invite: { Args: { invite_token: string }; Returns: Json }
      apply_safe_column_grants: { Args: { _table: string }; Returns: string[] }
      business_hours_between: {
        Args: { _from: string; _to: string; _workshop: string }
        Returns: number
      }
      can_work_quote: {
        Args: { _contact_id: string; _workshop_id: string }
        Returns: boolean
      }
      catalog_line_description: {
        Args: {
          _row: Omit<
            Database["public"]["Tables"]["product_catalog"]["Row"],
            Database["public"]["Tables"]["product_catalog"]["ComputedFields"]
          >
        }
        Returns: string
      }
      close_quote: {
        Args: {
          _close_request?: boolean
          _lost_reason?: string
          _outcome: string
          _quote_id: string
        }
        Returns: Json
      }
      clp_text: { Args: { _value: number }; Returns: string }
      commercial_email_threads: {
        Args: { _days?: number; _staff?: string }
        Returns: Json
      }
      commercial_facts: { Args: { _scope?: string }; Returns: Json }
      commercial_interested: { Args: Record<PropertyKey, never>; Returns: Json }
      commercial_lead_inbox: {
        Args: { _days?: number; _scope?: string; _staff?: string }
        Returns: Json
      }
      commercial_metrics: {
        Args: { _from: string; _to: string }
        Returns: Json
      }
      commercial_open_work: {
        Args: { _workshop: string }
        Returns: {
          amount: number
          amount_is_estimate: boolean
          assigned_at: string
          client: string
          created_at: string
          quote_id: string
          quote_number: string
          quote_status: string
          quoted_at: string
          request_id: string
          sent_at: string
          staff_id: string
          staff_name: string
          status: string
          zone_label: string
        }[]
      }
      commercial_team_activity: { Args: { _days?: number }; Returns: Json }
      complete_next_action: {
        Args: { _id: string; _note?: string }
        Returns: boolean
      }
      create_hot_lead_request: {
        Args: {
          _contact_id: string
          _conversation_id: string
          _description: string
          _reasons: Json
        }
        Returns: Json
      }
      create_quote_draft: {
        Args: { _service_request_id: string }
        Returns: Json
      }
      current_staff_zone: { Args: Record<PropertyKey, never>; Returns: string }
      disconnect_my_mailbox: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      emit_commercial_notice: {
        Args: {
          _keys: string[]
          _link_many: string
          _link_one: string
          _message: string
          _title_many: string
          _title_one: string
          _type: string
          _user: string
          _workshop: string
        }
        Returns: number
      }
      ensure_commercial_settings: {
        Args: { _workshop_id: string }
        Returns: {
          address: string | null
          business_closes_at: string
          business_days: number[]
          business_opens_at: string
          created_at: string
          default_delivery_terms: string
          default_payment_terms: string
          discount_approval_threshold: number
          email: string | null
          gross_margin_pct: number | null
          legal_footer: string
          legal_name: string | null
          logo_path: string | null
          lost_reasons: string[]
          next_quote_number: number
          phones: string[]
          primary_color: string
          quote_number_includes_year: boolean
          quote_number_padding: number
          quote_prefix: string
          quote_validity_days: number
          secondary_color: string
          tax_id: string | null
          timezone: string
          unquoted_lead_alert_hours: number
          updated_at: string
          urgent_attention_hours: number
          vat_rate: number
          workshop_id: string
        }
        SetofOptions: {
          from: "*"
          to: "commercial_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      format_rut: { Args: { _rut: string }; Returns: string }
      get_churn_risk: { Args: { p_workshop_id: string }; Returns: string }
      get_conversation_messages: {
        Args: { _conversation_id: string }
        Returns: {
          channel: string
          conversation_id: string
          created_at: string
          direction: string
          id: string
          metadata: Json
          text: string
          workshop_id: string
        }[]
      }
      get_invite_by_token: {
        Args: { invite_token: string }
        Returns: {
          email: string
          expires_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["invite_status"]
          workshop_id: string
          workshop_name: string
          zone: string
        }[]
      }
      get_public_bot_config: {
        Args: { _workshop_id: string }
        Returns: {
          business_description: string
          tone: string
        }[]
      }
      get_public_bot_services: { Args: { _workshop_id: string }; Returns: Json }
      get_public_calendar_events: {
        Args: {
          _end: string
          _start: string
          _user_id: string
          _workshop_id: string
        }
        Returns: {
          end_time: string
          start_time: string
          user_id: string
        }[]
      }
      get_public_workshop_by_slug: {
        Args: { _slug: string }
        Returns: {
          address: string
          booking_mode: string
          category: string
          city: string
          id: string
          is_active: boolean
          name: string
          slug: string
        }[]
      }
      get_superadmin_kpis: { Args: Record<PropertyKey, never>; Returns: Json }
      get_user_workshop_id: { Args: { _user_id: string }; Returns: string }
      get_workshop_credential_status: {
        Args: { _workshop_id: string }
        Returns: {
          instagram_token_configured: boolean
          whatsapp_token_configured: boolean
        }[]
      }
      get_workshop_health_status: {
        Args: { p_workshop_id: string }
        Returns: Json
      }
      get_workshop_profiles: {
        Args: { _workshop_id: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          google_calendar_connected: boolean
          google_calendar_email: string
          google_connected_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["user_status"]
          workshop_id: string
          zone: string
        }[]
      }
      get_workshop_seats: {
        Args: { _workshop_id: string }
        Returns: {
          max_seats: number
          used_seats: number
        }[]
      }
      get_workshop_staff_public: {
        Args: { _workshop_id: string }
        Returns: {
          full_name: string
          id: string
        }[]
      }
      get_workshop_stats: { Args: { p_workshop_id: string }; Returns: Json }
      has_feature: {
        Args: { _feature: string; _workshop_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hours_text: { Args: { _value: number }; Returns: string }
      invoke_scheduled_task: { Args: { _task: string }; Returns: number }
      is_credential_column: { Args: { _column_name: string }; Returns: boolean }
      is_number_blocked: {
        Args: { _phone: string; _workshop_id: string }
        Returns: boolean
      }
      is_superadmin: { Args: { _user_id: string }; Returns: boolean }
      is_valid_rut: { Args: { _rut: string }; Returns: boolean }
      is_workshop_active: { Args: { _workshop_id: string }; Returns: boolean }
      issue_quote: { Args: { _quote_id: string }; Returns: Json }
      lead_last_activity: { Args: { _request_id: string }; Returns: string }
      lead_priority: { Args: { _request_id: string }; Returns: Json }
      leads_needing_next_action: {
        Args: { _limit?: number }
        Returns: {
          basis_at: string
          request_id: string
        }[]
      }
      mark_contact_emails_read: {
        Args: { _contact_id: string }
        Returns: number
      }
      mark_quote_sent: {
        Args: { _quote_id: string; _sent_via?: string }
        Returns: Json
      }
      match_bot_knowledge: {
        Args: {
          match_count?: number
          match_threshold?: number
          p_workshop_id: string
          query_embedding: string
        }
        Returns: {
          content: string
          file_name: string
          id: string
          similarity: number
        }[]
      }
      names_phrase: {
        Args: { _max?: number; _names: string[] }
        Returns: string
      }
      next_action_followed: {
        Args: {
          _a: Omit<
            Database["public"]["Tables"]["lead_next_actions"]["Row"],
            Database["public"]["Tables"]["lead_next_actions"]["ComputedFields"]
          >
          _tz: string
        }
        Returns: boolean
      }
      pending_email_reviews: {
        Args: { _limit?: number }
        Returns: {
          id: string
        }[]
      }
      rebuild_workshops_safe_view: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      revise_quote: { Args: { _quote_id: string }; Returns: Json }
      run_commercial_alerts: { Args: { _now?: string }; Returns: Json }
      save_next_action: {
        Args: {
          _action: string
          _action_type: string
          _argument: string
          _basis_at: string
          _due: string
          _evidence: string
          _model: string
          _reason: string
          _request_id: string
        }
        Returns: string
      }
      seller_attention_stats: {
        Args: { _from: string; _staff: string; _workshop: string }
        Returns: Json
      }
      seller_email_stats: {
        Args: { _from: string; _staff: string; _workshop: string }
        Returns: Json
      }
      seller_next_action_stats: {
        Args: { _from: string; _staff: string; _workshop: string }
        Returns: Json
      }
      seller_review_stats: {
        Args: { _from: string; _staff: string; _workshop: string }
        Returns: Json
      }
      set_contact_fields: {
        Args: { _contact_id: string; _fields: Json; _source: string }
        Returns: Json
      }
      set_contact_zone: {
        Args: { _contact_id: string; _zone: string }
        Returns: undefined
      }
      set_quote_pdf: {
        Args: { _path: string; _quote_id: string }
        Returns: string
      }
      take_interested_lead: { Args: { _contact_id: string }; Returns: string }
      verify_cron_secret: { Args: { _token: string }; Returns: boolean }
      void_quote: {
        Args: { _quote_id: string; _reason: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "SUPERADMIN" | "ADMIN" | "STAFF"
      appointment_status:
        | "scheduled"
        | "confirmed"
        | "completed"
        | "no_show"
        | "canceled"
      conversation_status: "new" | "in_progress" | "booked" | "closed" | "lost"
      invite_status: "pending" | "accepted" | "expired"
      message_direction: "inbound" | "outbound"
      request_source: "whatsapp" | "manual" | "web"
      request_urgency: "low" | "medium" | "high"
      service_request_status:
        | "new"
        | "contacting"
        | "waiting_customer"
        | "scheduled_visit"
        | "quoted"
        | "approved"
        | "in_progress"
        | "done"
        | "lost"
      subscription_status: "active" | "trial" | "past_due" | "canceled"
      user_status: "active" | "invited" | "disabled"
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
      app_role: ["SUPERADMIN", "ADMIN", "STAFF"],
      appointment_status: [
        "scheduled",
        "confirmed",
        "completed",
        "no_show",
        "canceled",
      ],
      conversation_status: ["new", "in_progress", "booked", "closed", "lost"],
      invite_status: ["pending", "accepted", "expired"],
      message_direction: ["inbound", "outbound"],
      request_source: ["whatsapp", "manual", "web"],
      request_urgency: ["low", "medium", "high"],
      service_request_status: [
        "new",
        "contacting",
        "waiting_customer",
        "scheduled_visit",
        "quoted",
        "approved",
        "in_progress",
        "done",
        "lost",
      ],
      subscription_status: ["active", "trial", "past_due", "canceled"],
      user_status: ["active", "invited", "disabled"],
    },
  },
} as const
