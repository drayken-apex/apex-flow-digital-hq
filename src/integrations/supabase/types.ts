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
      capabilities: {
        Row: {
          build_relationship_available: boolean
          build_transfer_available: boolean
          category: Database["public"]["Enums"]["capability_category"]
          created_at: string
          created_by: string | null
          display_order: number
          full_description: string | null
          id: string
          is_active: boolean
          is_public_preview: boolean
          name: string
          recommended_pillar_min:
            | Database["public"]["Enums"]["flow_pillar"]
            | null
          short_description: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          build_relationship_available?: boolean
          build_transfer_available?: boolean
          category?: Database["public"]["Enums"]["capability_category"]
          created_at?: string
          created_by?: string | null
          display_order?: number
          full_description?: string | null
          id?: string
          is_active?: boolean
          is_public_preview?: boolean
          name: string
          recommended_pillar_min?:
            | Database["public"]["Enums"]["flow_pillar"]
            | null
          short_description?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          build_relationship_available?: boolean
          build_transfer_available?: boolean
          category?: Database["public"]["Enums"]["capability_category"]
          created_at?: string
          created_by?: string | null
          display_order?: number
          full_description?: string | null
          id?: string
          is_active?: boolean
          is_public_preview?: boolean
          name?: string
          recommended_pillar_min?:
            | Database["public"]["Enums"]["flow_pillar"]
            | null
          short_description?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      capability_pricing: {
        Row: {
          build_relationship_available: boolean
          build_transfer_available: boolean
          capability_id: string
          created_at: string
          custom_required: boolean
          id: string
          internal_notes: string | null
          monthly_price: number | null
          notes: string | null
          pricing_type: Database["public"]["Enums"]["pricing_type"]
          setup_price: number | null
          starting_price: number | null
          updated_at: string
        }
        Insert: {
          build_relationship_available?: boolean
          build_transfer_available?: boolean
          capability_id: string
          created_at?: string
          custom_required?: boolean
          id?: string
          internal_notes?: string | null
          monthly_price?: number | null
          notes?: string | null
          pricing_type?: Database["public"]["Enums"]["pricing_type"]
          setup_price?: number | null
          starting_price?: number | null
          updated_at?: string
        }
        Update: {
          build_relationship_available?: boolean
          build_transfer_available?: boolean
          capability_id?: string
          created_at?: string
          custom_required?: boolean
          id?: string
          internal_notes?: string | null
          monthly_price?: number | null
          notes?: string | null
          pricing_type?: Database["public"]["Enums"]["pricing_type"]
          setup_price?: number | null
          starting_price?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "capability_pricing_capability_id_fkey"
            columns: ["capability_id"]
            isOneToOne: false
            referencedRelation: "capabilities"
            referencedColumns: ["id"]
          },
        ]
      }
      case_studies: {
        Row: {
          challenge: string | null
          client_name: string | null
          cover_image_url: string | null
          created_at: string
          id: string
          industry: string | null
          is_published: boolean
          metrics: Json
          published_at: string | null
          results: string | null
          service_category: string | null
          slug: string
          solution: string | null
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          challenge?: string | null
          client_name?: string | null
          cover_image_url?: string | null
          created_at?: string
          id?: string
          industry?: string | null
          is_published?: boolean
          metrics?: Json
          published_at?: string | null
          results?: string | null
          service_category?: string | null
          slug: string
          solution?: string | null
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          challenge?: string | null
          client_name?: string | null
          cover_image_url?: string | null
          created_at?: string
          id?: string
          industry?: string | null
          is_published?: boolean
          metrics?: Json
          published_at?: string | null
          results?: string | null
          service_category?: string | null
          slug?: string
          solution?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          last_read_at: string | null
          role: Database["public"]["Enums"]["participant_role"]
          user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          last_read_at?: string | null
          role?: Database["public"]["Enums"]["participant_role"]
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          last_read_at?: string | null
          role?: Database["public"]["Enums"]["participant_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          conversation_type: Database["public"]["Enums"]["conversation_type"]
          created_at: string
          created_by: string | null
          discovery_id: string | null
          id: string
          is_internal: boolean
          last_message_at: string | null
          lead_id: string | null
          organization_id: string | null
          pricing_request_id: string | null
          project_id: string | null
          roadmap_id: string | null
          subject: string | null
          updated_at: string
        }
        Insert: {
          conversation_type?: Database["public"]["Enums"]["conversation_type"]
          created_at?: string
          created_by?: string | null
          discovery_id?: string | null
          id?: string
          is_internal?: boolean
          last_message_at?: string | null
          lead_id?: string | null
          organization_id?: string | null
          pricing_request_id?: string | null
          project_id?: string | null
          roadmap_id?: string | null
          subject?: string | null
          updated_at?: string
        }
        Update: {
          conversation_type?: Database["public"]["Enums"]["conversation_type"]
          created_at?: string
          created_by?: string | null
          discovery_id?: string | null
          id?: string
          is_internal?: boolean
          last_message_at?: string | null
          lead_id?: string | null
          organization_id?: string | null
          pricing_request_id?: string | null
          project_id?: string | null
          roadmap_id?: string | null
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_discovery_id_fkey"
            columns: ["discovery_id"]
            isOneToOne: false
            referencedRelation: "discoveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_pricing_request_id_fkey"
            columns: ["pricing_request_id"]
            isOneToOne: false
            referencedRelation: "pricing_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      discoveries: {
        Row: {
          areas_of_improvement: string | null
          assigned_employee_id: string | null
          budget_range: Database["public"]["Enums"]["budget_range"] | null
          challenges: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          current_technology: string | null
          flow_pillar: Database["public"]["Enums"]["flow_pillar"] | null
          goals: string | null
          id: string
          internal_notes: string | null
          organization_id: string
          relationship_preference:
            | Database["public"]["Enums"]["relationship_preference"]
            | null
          scheduled_at: string | null
          status: Database["public"]["Enums"]["discovery_status"]
          summary: string | null
          timeline_preference:
            | Database["public"]["Enums"]["timeline_preference"]
            | null
          updated_at: string
        }
        Insert: {
          areas_of_improvement?: string | null
          assigned_employee_id?: string | null
          budget_range?: Database["public"]["Enums"]["budget_range"] | null
          challenges?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_technology?: string | null
          flow_pillar?: Database["public"]["Enums"]["flow_pillar"] | null
          goals?: string | null
          id?: string
          internal_notes?: string | null
          organization_id: string
          relationship_preference?:
            | Database["public"]["Enums"]["relationship_preference"]
            | null
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["discovery_status"]
          summary?: string | null
          timeline_preference?:
            | Database["public"]["Enums"]["timeline_preference"]
            | null
          updated_at?: string
        }
        Update: {
          areas_of_improvement?: string | null
          assigned_employee_id?: string | null
          budget_range?: Database["public"]["Enums"]["budget_range"] | null
          challenges?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_technology?: string | null
          flow_pillar?: Database["public"]["Enums"]["flow_pillar"] | null
          goals?: string | null
          id?: string
          internal_notes?: string | null
          organization_id?: string
          relationship_preference?:
            | Database["public"]["Enums"]["relationship_preference"]
            | null
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["discovery_status"]
          summary?: string | null
          timeline_preference?:
            | Database["public"]["Enums"]["timeline_preference"]
            | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discoveries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          admin_notes: string | null
          business_name: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          marketing_consent: boolean
          message: string | null
          metadata: Json
          organization_id: string | null
          phone: string | null
          referrer_path: string | null
          sms_consent: boolean
          source: Database["public"]["Enums"]["lead_source"]
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          business_name?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          marketing_consent?: boolean
          message?: string | null
          metadata?: Json
          organization_id?: string | null
          phone?: string | null
          referrer_path?: string | null
          sms_consent?: boolean
          source?: Database["public"]["Enums"]["lead_source"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          business_name?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          marketing_consent?: boolean
          message?: string | null
          metadata?: Json
          organization_id?: string | null
          phone?: string | null
          referrer_path?: string | null
          sms_consent?: boolean
          source?: Database["public"]["Enums"]["lead_source"]
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      message_attachments: {
        Row: {
          created_at: string
          id: string
          message_id: string
          mime_type: string | null
          name: string
          size_bytes: number | null
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          mime_type?: string | null
          name: string
          size_bytes?: number | null
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          mime_type?: string | null
          name?: string
          size_bytes?: number | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          edited_at: string | null
          id: string
          internal_only: boolean
          sender_id: string | null
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          edited_at?: string | null
          id?: string
          internal_only?: boolean
          sender_id?: string | null
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          internal_only?: boolean
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          discovery_updates: boolean
          email_enabled: boolean
          in_app_enabled: boolean
          message_updates: boolean
          pricing_updates: boolean
          project_updates: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          discovery_updates?: boolean
          email_enabled?: boolean
          in_app_enabled?: boolean
          message_updates?: boolean
          pricing_updates?: boolean
          project_updates?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          discovery_updates?: boolean
          email_enabled?: boolean
          in_app_enabled?: boolean
          message_updates?: boolean
          pricing_updates?: boolean
          project_updates?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          conversation_id: string | null
          created_at: string
          discovery_id: string | null
          document_id: string | null
          id: string
          lead_id: string | null
          message_id: string | null
          metadata: Json
          notification_type: Database["public"]["Enums"]["notification_type"]
          organization_id: string | null
          pricing_request_id: string | null
          project_id: string | null
          read_at: string | null
          roadmap_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          conversation_id?: string | null
          created_at?: string
          discovery_id?: string | null
          document_id?: string | null
          id?: string
          lead_id?: string | null
          message_id?: string | null
          metadata?: Json
          notification_type: Database["public"]["Enums"]["notification_type"]
          organization_id?: string | null
          pricing_request_id?: string | null
          project_id?: string | null
          read_at?: string | null
          roadmap_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          conversation_id?: string | null
          created_at?: string
          discovery_id?: string | null
          document_id?: string | null
          id?: string
          lead_id?: string | null
          message_id?: string | null
          metadata?: Json
          notification_type?: Database["public"]["Enums"]["notification_type"]
          organization_id?: string | null
          pricing_request_id?: string | null
          project_id?: string | null
          read_at?: string | null
          roadmap_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_discovery_id_fkey"
            columns: ["discovery_id"]
            isOneToOne: false
            referencedRelation: "discoveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_pricing_request_id_fkey"
            columns: ["pricing_request_id"]
            isOneToOne: false
            referencedRelation: "pricing_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_consultations: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          organization_id: string
          outcome: string | null
          scheduled_at: string | null
          summary: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          organization_id: string
          outcome?: string | null
          scheduled_at?: string | null
          summary?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          outcome?: string | null
          scheduled_at?: string | null
          summary?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_consultations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_contacts: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_primary: boolean
          notes: string | null
          organization_id: string
          phone: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          is_primary?: boolean
          notes?: string | null
          organization_id: string
          phone?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_primary?: boolean
          notes?: string | null
          organization_id?: string
          phone?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_documents: {
        Row: {
          created_at: string
          description: string | null
          file_type: string | null
          file_url: string | null
          id: string
          name: string
          organization_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          name: string
          organization_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          name?: string
          organization_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_employees: {
        Row: {
          created_at: string
          id: string
          organization_id: string
          role_label: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          organization_id: string
          role_label?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organization_id?: string
          role_label?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_employees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          id: string
          member_role: string
          organization_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_role?: string
          organization_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_role?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_notes: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          organization_id: string
        }
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          organization_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_pricing_access: {
        Row: {
          created_at: string
          enabled: boolean
          granted_at: string | null
          granted_by: string | null
          id: string
          notes: string | null
          organization_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_pricing_access_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_projects: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          flow_pillar: Database["public"]["Enums"]["flow_pillar"] | null
          id: string
          internal_notes: string | null
          name: string
          organization_id: string
          priority: Database["public"]["Enums"]["project_priority"]
          project_type: Database["public"]["Enums"]["project_type"]
          start_date: string | null
          status: Database["public"]["Enums"]["project_status"]
          target_date: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          flow_pillar?: Database["public"]["Enums"]["flow_pillar"] | null
          id?: string
          internal_notes?: string | null
          name: string
          organization_id: string
          priority?: Database["public"]["Enums"]["project_priority"]
          project_type?: Database["public"]["Enums"]["project_type"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          target_date?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          flow_pillar?: Database["public"]["Enums"]["flow_pillar"] | null
          id?: string
          internal_notes?: string | null
          name?: string
          organization_id?: string
          priority?: Database["public"]["Enums"]["project_priority"]
          project_type?: Database["public"]["Enums"]["project_type"]
          start_date?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          target_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_timeline: {
        Row: {
          actor_id: string | null
          created_at: string
          description: string
          event_type: Database["public"]["Enums"]["timeline_event_type"]
          id: string
          metadata: Json
          occurred_at: string
          organization_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          description: string
          event_type: Database["public"]["Enums"]["timeline_event_type"]
          id?: string
          metadata?: Json
          occurred_at?: string
          organization_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          description?: string
          event_type?: Database["public"]["Enums"]["timeline_event_type"]
          id?: string
          metadata?: Json
          occurred_at?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_timeline_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          areas_of_improvement: string | null
          city: string | null
          country: string | null
          created_at: string
          created_by: string | null
          current_technology: string | null
          email: string | null
          flow_pillar: Database["public"]["Enums"]["flow_pillar"] | null
          id: string
          industry: string | null
          legal_name: string | null
          name: string
          organization_type: Database["public"]["Enums"]["organization_type"]
          phone: string | null
          postal_code: string | null
          relationship_status: Database["public"]["Enums"]["relationship_status"]
          source_lead_id: string | null
          state: string | null
          summary: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          areas_of_improvement?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          current_technology?: string | null
          email?: string | null
          flow_pillar?: Database["public"]["Enums"]["flow_pillar"] | null
          id?: string
          industry?: string | null
          legal_name?: string | null
          name: string
          organization_type?: Database["public"]["Enums"]["organization_type"]
          phone?: string | null
          postal_code?: string | null
          relationship_status?: Database["public"]["Enums"]["relationship_status"]
          source_lead_id?: string | null
          state?: string | null
          summary?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          areas_of_improvement?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          current_technology?: string | null
          email?: string | null
          flow_pillar?: Database["public"]["Enums"]["flow_pillar"] | null
          id?: string
          industry?: string | null
          legal_name?: string | null
          name?: string
          organization_type?: Database["public"]["Enums"]["organization_type"]
          phone?: string | null
          postal_code?: string | null
          relationship_status?: Database["public"]["Enums"]["relationship_status"]
          source_lead_id?: string | null
          state?: string | null
          summary?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_source_lead_id_fkey"
            columns: ["source_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_requests: {
        Row: {
          capability_id: string
          converted_project_id: string | null
          created_at: string
          id: string
          internal_notes: string | null
          message: string | null
          organization_id: string
          requested_by: string | null
          status: Database["public"]["Enums"]["pricing_request_status"]
          updated_at: string
        }
        Insert: {
          capability_id: string
          converted_project_id?: string | null
          created_at?: string
          id?: string
          internal_notes?: string | null
          message?: string | null
          organization_id: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["pricing_request_status"]
          updated_at?: string
        }
        Update: {
          capability_id?: string
          converted_project_id?: string | null
          created_at?: string
          id?: string
          internal_notes?: string | null
          message?: string | null
          organization_id?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["pricing_request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pricing_requests_capability_id_fkey"
            columns: ["capability_id"]
            isOneToOne: false
            referencedRelation: "capabilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_requests_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          business_name: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          business_name?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          business_name?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      project_areas: {
        Row: {
          area: string
          created_at: string
          id: string
          project_id: string
        }
        Insert: {
          area: string
          created_at?: string
          id?: string
          project_id: string
        }
        Update: {
          area?: string
          created_at?: string
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_areas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_documents: {
        Row: {
          created_at: string
          description: string | null
          document_kind: string
          file_type: string | null
          file_url: string | null
          id: string
          name: string
          organization_id: string
          project_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          document_kind?: string
          file_type?: string | null
          file_url?: string | null
          id?: string
          name: string
          organization_id: string
          project_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          document_kind?: string
          file_type?: string | null
          file_url?: string | null
          id?: string
          name?: string
          organization_id?: string
          project_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_employees: {
        Row: {
          created_at: string
          id: string
          project_id: string
          role_label: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          role_label?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          role_label?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_employees_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_milestones: {
        Row: {
          assigned_employee_id: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          project_id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_employee_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          project_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_employee_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      project_timeline: {
        Row: {
          actor_id: string | null
          created_at: string
          description: string
          event_type: Database["public"]["Enums"]["timeline_event_type"]
          id: string
          metadata: Json
          occurred_at: string
          organization_id: string
          project_id: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          description: string
          event_type: Database["public"]["Enums"]["timeline_event_type"]
          id?: string
          metadata?: Json
          occurred_at?: string
          organization_id: string
          project_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          description?: string
          event_type?: Database["public"]["Enums"]["timeline_event_type"]
          id?: string
          metadata?: Json
          occurred_at?: string
          organization_id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_timeline_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_timeline_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      recommendations: {
        Row: {
          area_of_improvement: string | null
          converted_project_id: string | null
          created_at: string
          created_by: string | null
          discovery_id: string | null
          id: string
          internal_notes: string | null
          organization_id: string
          priority: Database["public"]["Enums"]["project_priority"]
          reason: string | null
          roadmap_id: string | null
          status: Database["public"]["Enums"]["recommendation_status"]
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          area_of_improvement?: string | null
          converted_project_id?: string | null
          created_at?: string
          created_by?: string | null
          discovery_id?: string | null
          id?: string
          internal_notes?: string | null
          organization_id: string
          priority?: Database["public"]["Enums"]["project_priority"]
          reason?: string | null
          roadmap_id?: string | null
          status?: Database["public"]["Enums"]["recommendation_status"]
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          area_of_improvement?: string | null
          converted_project_id?: string | null
          created_at?: string
          created_by?: string | null
          discovery_id?: string | null
          id?: string
          internal_notes?: string | null
          organization_id?: string
          priority?: Database["public"]["Enums"]["project_priority"]
          reason?: string | null
          roadmap_id?: string | null
          status?: Database["public"]["Enums"]["recommendation_status"]
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recommendations_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_discovery_id_fkey"
            columns: ["discovery_id"]
            isOneToOne: false
            referencedRelation: "discoveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      roadmap_items: {
        Row: {
          area_of_improvement: string | null
          converted_project_id: string | null
          created_at: string
          description: string | null
          estimated_investment: string | null
          estimated_timeline: string | null
          id: string
          organization_id: string
          position: number
          priority: Database["public"]["Enums"]["project_priority"]
          recommended_project_type:
            | Database["public"]["Enums"]["project_type"]
            | null
          roadmap_id: string
          status: Database["public"]["Enums"]["roadmap_item_status"]
          title: string
          updated_at: string
        }
        Insert: {
          area_of_improvement?: string | null
          converted_project_id?: string | null
          created_at?: string
          description?: string | null
          estimated_investment?: string | null
          estimated_timeline?: string | null
          id?: string
          organization_id: string
          position?: number
          priority?: Database["public"]["Enums"]["project_priority"]
          recommended_project_type?:
            | Database["public"]["Enums"]["project_type"]
            | null
          roadmap_id: string
          status?: Database["public"]["Enums"]["roadmap_item_status"]
          title: string
          updated_at?: string
        }
        Update: {
          area_of_improvement?: string | null
          converted_project_id?: string | null
          created_at?: string
          description?: string | null
          estimated_investment?: string | null
          estimated_timeline?: string | null
          id?: string
          organization_id?: string
          position?: number
          priority?: Database["public"]["Enums"]["project_priority"]
          recommended_project_type?:
            | Database["public"]["Enums"]["project_type"]
            | null
          roadmap_id?: string
          status?: Database["public"]["Enums"]["roadmap_item_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roadmap_items_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmap_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmap_items_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      roadmaps: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          created_by: string | null
          discovery_id: string | null
          id: string
          organization_id: string
          status: Database["public"]["Enums"]["roadmap_status"]
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          discovery_id?: string | null
          id?: string
          organization_id: string
          status?: Database["public"]["Enums"]["roadmap_status"]
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          discovery_id?: string | null
          id?: string
          organization_id?: string
          status?: Database["public"]["Enums"]["roadmap_status"]
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roadmaps_discovery_id_fkey"
            columns: ["discovery_id"]
            isOneToOne: false
            referencedRelation: "discoveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmaps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          author_name: string
          author_title: string | null
          avatar_url: string | null
          company: string | null
          created_at: string
          display_order: number
          id: string
          industry: string | null
          is_featured: boolean
          is_published: boolean
          quote: string
          rating: number | null
          updated_at: string
        }
        Insert: {
          author_name: string
          author_title?: string | null
          avatar_url?: string | null
          company?: string | null
          created_at?: string
          display_order?: number
          id?: string
          industry?: string | null
          is_featured?: boolean
          is_published?: boolean
          quote: string
          rating?: number | null
          updated_at?: string
        }
        Update: {
          author_name?: string
          author_title?: string | null
          avatar_url?: string | null
          company?: string | null
          created_at?: string
          display_order?: number
          id?: string
          industry?: string | null
          is_featured?: boolean
          is_published?: boolean
          quote?: string
          rating?: number | null
          updated_at?: string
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      convert_lead_to_organization: {
        Args: {
          _flow_pillar?: Database["public"]["Enums"]["flow_pillar"]
          _lead_id: string
          _organization_type?: Database["public"]["Enums"]["organization_type"]
          _relationship_status?: Database["public"]["Enums"]["relationship_status"]
        }
        Returns: string
      }
      convert_pricing_request_to_project: {
        Args: { _request_id: string }
        Returns: string
      }
      convert_recommendation_to_project: {
        Args: { _recommendation_id: string }
        Returns: string
      }
      convert_roadmap_item_to_project: {
        Args: { _item_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_assigned_employee: {
        Args: { _project_id: string; _user_id: string }
        Returns: boolean
      }
      is_conversation_participant: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      is_employee: { Args: { _user_id: string }; Returns: boolean }
      is_org_member: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      notify_admins: {
        Args: {
          _body: string
          _conversation_id?: string
          _discovery_id?: string
          _lead_id?: string
          _message_id?: string
          _metadata?: Json
          _organization_id?: string
          _pricing_request_id?: string
          _project_id?: string
          _roadmap_id?: string
          _title: string
          _type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: undefined
      }
      notify_org_members: {
        Args: {
          _body: string
          _conversation_id?: string
          _discovery_id?: string
          _lead_id?: string
          _message_id?: string
          _metadata?: Json
          _organization_id: string
          _pricing_request_id?: string
          _project_id?: string
          _roadmap_id?: string
          _title: string
          _type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: undefined
      }
      notify_project_employees: {
        Args: {
          _body: string
          _metadata?: Json
          _project_id: string
          _title: string
          _type: Database["public"]["Enums"]["notification_type"]
        }
        Returns: undefined
      }
      project_org: { Args: { _project_id: string }; Returns: string }
      seed_conversation_participants: {
        Args: {
          _conversation_id: string
          _organization_id: string
          _project_id?: string
        }
        Returns: undefined
      }
      user_has_pricing_access: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "customer" | "partner" | "referrer" | "employee"
      budget_range:
        | "under_5k"
        | "5k_15k"
        | "15k_50k"
        | "50k_150k"
        | "150k_plus"
        | "undisclosed"
      capability_category:
        | "business_presence"
        | "business_communications"
        | "business_operations"
        | "business_strategy"
        | "business_intelligence"
        | "custom_development"
        | "apex_core"
        | "other"
      conversation_type:
        | "general"
        | "lead"
        | "organization"
        | "discovery"
        | "roadmap"
        | "project"
        | "pricing_request"
        | "support"
        | "billing"
      discovery_status:
        | "requested"
        | "scheduled"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "follow_up_needed"
      flow_pillar:
        | "flow_foundation"
        | "flow_growth"
        | "flow_domination"
        | "flow_infinity"
        | "flow_international"
      lead_source:
        | "contact"
        | "demo"
        | "consultation"
        | "roi_calculator"
        | "build_wizard"
        | "newsletter"
        | "other"
      lead_status:
        | "new"
        | "contacted"
        | "qualified"
        | "converted"
        | "lost"
        | "consultation_scheduled"
      notification_type:
        | "new_lead"
        | "lead_converted"
        | "discovery_scheduled"
        | "discovery_completed"
        | "roadmap_created"
        | "recommendation_created"
        | "pricing_requested"
        | "pricing_request_approved"
        | "project_created"
        | "project_status_changed"
        | "milestone_completed"
        | "document_uploaded"
        | "new_message"
      organization_type:
        | "home_services"
        | "professional_services"
        | "retail"
        | "healthcare"
        | "hospitality"
        | "real_estate"
        | "trades"
        | "other"
      participant_role: "admin" | "employee" | "organization" | "system"
      pricing_request_status:
        | "requested"
        | "reviewing"
        | "approved"
        | "declined"
        | "converted"
      pricing_type:
        | "one_time"
        | "monthly"
        | "setup_plus_monthly"
        | "custom"
        | "consultation_based"
      project_priority: "low" | "medium" | "high" | "critical"
      project_status:
        | "planned"
        | "discovery"
        | "in_progress"
        | "waiting_on_organization"
        | "review"
        | "completed"
        | "on_hold"
        | "cancelled"
      project_type:
        | "website"
        | "ai_receptionist"
        | "communications"
        | "automation"
        | "crm"
        | "strategy"
        | "analytics"
        | "seo"
        | "custom_development"
        | "other"
      recommendation_status:
        | "draft"
        | "presented"
        | "approved"
        | "declined"
        | "deferred"
        | "converted"
      relationship_preference:
        | "project_based"
        | "ongoing_partnership"
        | "retainer"
        | "undecided"
      relationship_status:
        | "lead"
        | "discovery"
        | "planning"
        | "active"
        | "growing"
        | "optimizing"
        | "inactive"
        | "former"
      roadmap_item_status:
        | "recommended"
        | "approved"
        | "declined"
        | "deferred"
        | "converted"
      roadmap_status:
        | "draft"
        | "presented"
        | "approved"
        | "active"
        | "completed"
        | "archived"
      timeline_event_type:
        | "organization_created"
        | "lead_converted"
        | "discovery_scheduled"
        | "discovery_completed"
        | "flow_pillar_changed"
        | "status_changed"
        | "consultation_completed"
        | "project_created"
        | "document_uploaded"
        | "note_added"
        | "contact_added"
        | "employee_assigned"
        | "custom"
        | "project_status_changed"
        | "project_completed"
        | "project_assigned"
        | "milestone_added"
        | "milestone_completed"
        | "discovery_created"
        | "discovery_status_changed"
        | "roadmap_created"
        | "roadmap_approved"
        | "roadmap_item_added"
        | "roadmap_item_converted"
        | "recommendation_created"
        | "recommendation_converted"
        | "capability_requested"
        | "pricing_request_status_changed"
        | "pricing_request_converted"
        | "pricing_access_granted"
      timeline_preference:
        | "immediate"
        | "one_to_three_months"
        | "three_to_six_months"
        | "six_to_twelve_months"
        | "exploratory"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "customer", "partner", "referrer", "employee"],
      budget_range: [
        "under_5k",
        "5k_15k",
        "15k_50k",
        "50k_150k",
        "150k_plus",
        "undisclosed",
      ],
      capability_category: [
        "business_presence",
        "business_communications",
        "business_operations",
        "business_strategy",
        "business_intelligence",
        "custom_development",
        "apex_core",
        "other",
      ],
      conversation_type: [
        "general",
        "lead",
        "organization",
        "discovery",
        "roadmap",
        "project",
        "pricing_request",
        "support",
        "billing",
      ],
      discovery_status: [
        "requested",
        "scheduled",
        "in_progress",
        "completed",
        "cancelled",
        "follow_up_needed",
      ],
      flow_pillar: [
        "flow_foundation",
        "flow_growth",
        "flow_domination",
        "flow_infinity",
        "flow_international",
      ],
      lead_source: [
        "contact",
        "demo",
        "consultation",
        "roi_calculator",
        "build_wizard",
        "newsletter",
        "other",
      ],
      lead_status: [
        "new",
        "contacted",
        "qualified",
        "converted",
        "lost",
        "consultation_scheduled",
      ],
      notification_type: [
        "new_lead",
        "lead_converted",
        "discovery_scheduled",
        "discovery_completed",
        "roadmap_created",
        "recommendation_created",
        "pricing_requested",
        "pricing_request_approved",
        "project_created",
        "project_status_changed",
        "milestone_completed",
        "document_uploaded",
        "new_message",
      ],
      organization_type: [
        "home_services",
        "professional_services",
        "retail",
        "healthcare",
        "hospitality",
        "real_estate",
        "trades",
        "other",
      ],
      participant_role: ["admin", "employee", "organization", "system"],
      pricing_request_status: [
        "requested",
        "reviewing",
        "approved",
        "declined",
        "converted",
      ],
      pricing_type: [
        "one_time",
        "monthly",
        "setup_plus_monthly",
        "custom",
        "consultation_based",
      ],
      project_priority: ["low", "medium", "high", "critical"],
      project_status: [
        "planned",
        "discovery",
        "in_progress",
        "waiting_on_organization",
        "review",
        "completed",
        "on_hold",
        "cancelled",
      ],
      project_type: [
        "website",
        "ai_receptionist",
        "communications",
        "automation",
        "crm",
        "strategy",
        "analytics",
        "seo",
        "custom_development",
        "other",
      ],
      recommendation_status: [
        "draft",
        "presented",
        "approved",
        "declined",
        "deferred",
        "converted",
      ],
      relationship_preference: [
        "project_based",
        "ongoing_partnership",
        "retainer",
        "undecided",
      ],
      relationship_status: [
        "lead",
        "discovery",
        "planning",
        "active",
        "growing",
        "optimizing",
        "inactive",
        "former",
      ],
      roadmap_item_status: [
        "recommended",
        "approved",
        "declined",
        "deferred",
        "converted",
      ],
      roadmap_status: [
        "draft",
        "presented",
        "approved",
        "active",
        "completed",
        "archived",
      ],
      timeline_event_type: [
        "organization_created",
        "lead_converted",
        "discovery_scheduled",
        "discovery_completed",
        "flow_pillar_changed",
        "status_changed",
        "consultation_completed",
        "project_created",
        "document_uploaded",
        "note_added",
        "contact_added",
        "employee_assigned",
        "custom",
        "project_status_changed",
        "project_completed",
        "project_assigned",
        "milestone_added",
        "milestone_completed",
        "discovery_created",
        "discovery_status_changed",
        "roadmap_created",
        "roadmap_approved",
        "roadmap_item_added",
        "roadmap_item_converted",
        "recommendation_created",
        "recommendation_converted",
        "capability_requested",
        "pricing_request_status_changed",
        "pricing_request_converted",
        "pricing_access_granted",
      ],
      timeline_preference: [
        "immediate",
        "one_to_three_months",
        "three_to_six_months",
        "six_to_twelve_months",
        "exploratory",
      ],
    },
  },
} as const
