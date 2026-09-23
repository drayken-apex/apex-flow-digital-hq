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
      account_email_templates: {
        Row: {
          button_label: string | null
          closing: string | null
          heading: string | null
          intro: string | null
          name: string
          signoff: string | null
          subject: string | null
          updated_at: string
          updated_by: string | null
          variant: string
        }
        Insert: {
          button_label?: string | null
          closing?: string | null
          heading?: string | null
          intro?: string | null
          name: string
          signoff?: string | null
          subject?: string | null
          updated_at?: string
          updated_by?: string | null
          variant?: string
        }
        Update: {
          button_label?: string | null
          closing?: string | null
          heading?: string | null
          intro?: string | null
          name?: string
          signoff?: string | null
          subject?: string | null
          updated_at?: string
          updated_by?: string | null
          variant?: string
        }
        Relationships: []
      }
      agreement_events: {
        Row: {
          actor_id: string | null
          agreement_id: string
          created_at: string
          description: string | null
          event_type: string
          id: string
          metadata: Json
        }
        Insert: {
          actor_id?: string | null
          agreement_id: string
          created_at?: string
          description?: string | null
          event_type: string
          id?: string
          metadata?: Json
        }
        Update: {
          actor_id?: string | null
          agreement_id?: string
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "agreement_events_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_items: {
        Row: {
          agreement_id: string
          created_at: string
          description: string | null
          id: string
          name: string
          position: number
          quantity: number
          total_amount: number | null
          unit_amount: number
        }
        Insert: {
          agreement_id: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          position?: number
          quantity?: number
          total_amount?: number | null
          unit_amount?: number
        }
        Update: {
          agreement_id?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          position?: number
          quantity?: number
          total_amount?: number | null
          unit_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "agreement_items_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
        ]
      }
      agreement_signatures: {
        Row: {
          agreement_id: string
          id: string
          ip_address: string | null
          signed_at: string
          typed_name: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          agreement_id: string
          id?: string
          ip_address?: string | null
          signed_at?: string
          typed_name: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          agreement_id?: string
          id?: string
          ip_address?: string | null
          signed_at?: string
          typed_name?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agreement_signatures_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
        ]
      }
      agreements: {
        Row: {
          accepted_at: string | null
          agreement_type: Database["public"]["Enums"]["agreement_type"]
          body: string | null
          cancelled_at: string | null
          capability_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          declined_at: string | null
          discovery_id: string | null
          expires_at: string | null
          id: string
          internal_notes: string | null
          organization_id: string
          pricing_request_id: string | null
          project_id: string | null
          recommendation_id: string | null
          relationship_model: Database["public"]["Enums"]["relationship_model"]
          roadmap_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["agreement_status"]
          summary: string | null
          title: string
          total_amount: number | null
          updated_at: string
          viewed_at: string | null
        }
        Insert: {
          accepted_at?: string | null
          agreement_type?: Database["public"]["Enums"]["agreement_type"]
          body?: string | null
          cancelled_at?: string | null
          capability_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          declined_at?: string | null
          discovery_id?: string | null
          expires_at?: string | null
          id?: string
          internal_notes?: string | null
          organization_id: string
          pricing_request_id?: string | null
          project_id?: string | null
          recommendation_id?: string | null
          relationship_model?: Database["public"]["Enums"]["relationship_model"]
          roadmap_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["agreement_status"]
          summary?: string | null
          title: string
          total_amount?: number | null
          updated_at?: string
          viewed_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          agreement_type?: Database["public"]["Enums"]["agreement_type"]
          body?: string | null
          cancelled_at?: string | null
          capability_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          declined_at?: string | null
          discovery_id?: string | null
          expires_at?: string | null
          id?: string
          internal_notes?: string | null
          organization_id?: string
          pricing_request_id?: string | null
          project_id?: string | null
          recommendation_id?: string | null
          relationship_model?: Database["public"]["Enums"]["relationship_model"]
          roadmap_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["agreement_status"]
          summary?: string | null
          title?: string
          total_amount?: number | null
          updated_at?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agreements_capability_id_fkey"
            columns: ["capability_id"]
            isOneToOne: false
            referencedRelation: "capabilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_discovery_id_fkey"
            columns: ["discovery_id"]
            isOneToOne: false
            referencedRelation: "discoveries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "agreements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "agreements_pricing_request_id_fkey"
            columns: ["pricing_request_id"]
            isOneToOne: false
            referencedRelation: "pricing_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "agreements_recommendation_id_fkey"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "recommendations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agreements_roadmap_id_fkey"
            columns: ["roadmap_id"]
            isOneToOne: false
            referencedRelation: "roadmaps"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_activity_log: {
        Row: {
          conversation_id: string | null
          created_at: string
          detail: string | null
          id: string
          model: string | null
          mutates: boolean
          ok: boolean
          runtime_label: string | null
          tool_name: string | null
          user_id: string
        }
        Insert: {
          conversation_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          model?: string | null
          mutates?: boolean
          ok?: boolean
          runtime_label?: string | null
          tool_name?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          detail?: string | null
          id?: string
          model?: string | null
          mutates?: boolean
          ok?: boolean
          runtime_label?: string | null
          tool_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      ai_builder_access: {
        Row: {
          created_at: string
          email: string | null
          enabled: boolean
          granted_by: string | null
          note: string | null
          tier: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          enabled?: boolean
          granted_by?: string | null
          note?: string | null
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          enabled?: boolean
          granted_by?: string | null
          note?: string | null
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          archived: boolean
          created_at: string
          id: string
          last_message_at: string
          mode: string
          page_path: string | null
          summary: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived?: boolean
          created_at?: string
          id?: string
          last_message_at?: string
          mode?: string
          page_path?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived?: boolean
          created_at?: string
          id?: string
          last_message_at?: string
          mode?: string
          page_path?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_memory: {
        Row: {
          content: string
          conversation_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          importance: number
          kind: string
          pinned: boolean
          scope: string
          source: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          conversation_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          importance?: number
          kind?: string
          pinned?: boolean
          scope?: string
          source?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          importance?: number
          kind?: string
          pinned?: boolean
          scope?: string
          source?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_personality: {
        Row: {
          assistant_name: string
          depth: string
          directive: string | null
          id: string
          memory_enabled: boolean
          proactivity: number
          traits: string[]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          assistant_name?: string
          depth?: string
          directive?: string | null
          id?: string
          memory_enabled?: boolean
          proactivity?: number
          traits?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assistant_name?: string
          depth?: string
          directive?: string | null
          id?: string
          memory_enabled?: boolean
          proactivity?: number
          traits?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ai_runtimes: {
        Row: {
          api_key_secret_name: string | null
          base_url: string | null
          created_at: string
          enabled: boolean
          health: string
          health_detail: string | null
          id: string
          is_local: boolean
          kind: string
          label: string
          last_checked_at: string | null
          model: string
          notes: string | null
          priority: number
          reasoning_model: string | null
          updated_at: string
        }
        Insert: {
          api_key_secret_name?: string | null
          base_url?: string | null
          created_at?: string
          enabled?: boolean
          health?: string
          health_detail?: string | null
          id?: string
          is_local?: boolean
          kind?: string
          label: string
          last_checked_at?: string | null
          model: string
          notes?: string | null
          priority?: number
          reasoning_model?: string | null
          updated_at?: string
        }
        Update: {
          api_key_secret_name?: string | null
          base_url?: string | null
          created_at?: string
          enabled?: boolean
          health?: string
          health_detail?: string | null
          id?: string
          is_local?: boolean
          kind?: string
          label?: string
          last_checked_at?: string | null
          model?: string
          notes?: string | null
          priority?: number
          reasoning_model?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      apex_change_commands: {
        Row: {
          actor: string | null
          change_id: string
          command: string
          created_at: string
          cwd: string
          duration_ms: number
          exit_code: number | null
          finished_at: string
          id: string
          not_configured: boolean
          ok: boolean
          operation: string
          started_at: string
          stderr: string | null
          stdout: string | null
          timed_out: boolean
        }
        Insert: {
          actor?: string | null
          change_id: string
          command: string
          created_at?: string
          cwd: string
          duration_ms?: number
          exit_code?: number | null
          finished_at: string
          id?: string
          not_configured?: boolean
          ok?: boolean
          operation: string
          started_at: string
          stderr?: string | null
          stdout?: string | null
          timed_out?: boolean
        }
        Update: {
          actor?: string | null
          change_id?: string
          command?: string
          created_at?: string
          cwd?: string
          duration_ms?: number
          exit_code?: number | null
          finished_at?: string
          id?: string
          not_configured?: boolean
          ok?: boolean
          operation?: string
          started_at?: string
          stderr?: string | null
          stdout?: string | null
          timed_out?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "apex_change_commands_change_id_fkey"
            columns: ["change_id"]
            isOneToOne: false
            referencedRelation: "apex_changes"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_changes: {
        Row: {
          approval_required: boolean
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          base_commit: string | null
          branch: string | null
          build_result: Json
          change_key: string | null
          change_number: number
          change_summary: Json
          commands_run: Json
          created_at: string
          dependency_changes: Json
          diff_summary: Json
          failure_reason: string | null
          files_changed: string[]
          files_created: string[]
          files_deleted: string[]
          id: string
          iterations: number
          last_safe_step: string | null
          plan: Json
          project_id: string
          request_text: string
          requested_by: string | null
          risk_level: string
          status: string
          test_results: Json
          tests_run: Json
          updated_at: string
          workspace_path: string | null
        }
        Insert: {
          approval_required?: boolean
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          base_commit?: string | null
          branch?: string | null
          build_result?: Json
          change_key?: string | null
          change_number?: number
          change_summary?: Json
          commands_run?: Json
          created_at?: string
          dependency_changes?: Json
          diff_summary?: Json
          failure_reason?: string | null
          files_changed?: string[]
          files_created?: string[]
          files_deleted?: string[]
          id?: string
          iterations?: number
          last_safe_step?: string | null
          plan?: Json
          project_id: string
          request_text: string
          requested_by?: string | null
          risk_level?: string
          status?: string
          test_results?: Json
          tests_run?: Json
          updated_at?: string
          workspace_path?: string | null
        }
        Update: {
          approval_required?: boolean
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          base_commit?: string | null
          branch?: string | null
          build_result?: Json
          change_key?: string | null
          change_number?: number
          change_summary?: Json
          commands_run?: Json
          created_at?: string
          dependency_changes?: Json
          diff_summary?: Json
          failure_reason?: string | null
          files_changed?: string[]
          files_created?: string[]
          files_deleted?: string[]
          id?: string
          iterations?: number
          last_safe_step?: string | null
          plan?: Json
          project_id?: string
          request_text?: string
          requested_by?: string | null
          risk_level?: string
          status?: string
          test_results?: Json
          tests_run?: Json
          updated_at?: string
          workspace_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apex_changes_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "apex_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_developer_actions: {
        Row: {
          actor: string | null
          arguments: Json
          created_at: string
          failure: string | null
          grade: string
          id: string
          ok: boolean
          permission: string
          project_id: string | null
          tool_name: string
        }
        Insert: {
          actor?: string | null
          arguments?: Json
          created_at?: string
          failure?: string | null
          grade: string
          id?: string
          ok: boolean
          permission: string
          project_id?: string | null
          tool_name: string
        }
        Update: {
          actor?: string | null
          arguments?: Json
          created_at?: string
          failure?: string | null
          grade?: string
          id?: string
          ok?: boolean
          permission?: string
          project_id?: string | null
          tool_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "apex_developer_actions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "apex_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      apex_projects: {
        Row: {
          allowed_write_paths: string[]
          authorization_policy: string
          build_commands: string[]
          commands: Json
          created_at: string
          database_type: string | null
          default_branch: string
          deployment_configuration: Json
          development_commands: string[]
          frameworks: string[]
          git_remote: string | null
          id: string
          infrastructure_relationships: Json
          languages: string[]
          name: string
          package_manager: string | null
          preview_configuration: Json
          project_knowledge: string | null
          protected_paths: string[]
          registered_by: string | null
          repository_path: string
          slug: string
          test_commands: string[]
          updated_at: string
        }
        Insert: {
          allowed_write_paths?: string[]
          authorization_policy?: string
          build_commands?: string[]
          commands?: Json
          created_at?: string
          database_type?: string | null
          default_branch?: string
          deployment_configuration?: Json
          development_commands?: string[]
          frameworks?: string[]
          git_remote?: string | null
          id?: string
          infrastructure_relationships?: Json
          languages?: string[]
          name: string
          package_manager?: string | null
          preview_configuration?: Json
          project_knowledge?: string | null
          protected_paths?: string[]
          registered_by?: string | null
          repository_path: string
          slug: string
          test_commands?: string[]
          updated_at?: string
        }
        Update: {
          allowed_write_paths?: string[]
          authorization_policy?: string
          build_commands?: string[]
          commands?: Json
          created_at?: string
          database_type?: string | null
          default_branch?: string
          deployment_configuration?: Json
          development_commands?: string[]
          frameworks?: string[]
          git_remote?: string | null
          id?: string
          infrastructure_relationships?: Json
          languages?: string[]
          name?: string
          package_manager?: string | null
          preview_configuration?: Json
          project_knowledge?: string | null
          protected_paths?: string[]
          registered_by?: string | null
          repository_path?: string
          slug?: string
          test_commands?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      automation_actions: {
        Row: {
          action_type: Database["public"]["Enums"]["automation_action_type"]
          config: Json
          created_at: string
          id: string
          position: number
          rule_id: string
        }
        Insert: {
          action_type: Database["public"]["Enums"]["automation_action_type"]
          config?: Json
          created_at?: string
          id?: string
          position?: number
          rule_id: string
        }
        Update: {
          action_type?: Database["public"]["Enums"]["automation_action_type"]
          config?: Json
          created_at?: string
          id?: string
          position?: number
          rule_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_actions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_conditions: {
        Row: {
          created_at: string
          field_path: string
          id: string
          op: Database["public"]["Enums"]["automation_condition_op"]
          position: number
          rule_id: string
          value: Json | null
        }
        Insert: {
          created_at?: string
          field_path: string
          id?: string
          op: Database["public"]["Enums"]["automation_condition_op"]
          position?: number
          rule_id: string
          value?: Json | null
        }
        Update: {
          created_at?: string
          field_path?: string
          id?: string
          op?: Database["public"]["Enums"]["automation_condition_op"]
          position?: number
          rule_id?: string
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "automation_conditions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_rules: {
        Row: {
          applies_to_flow_pillar:
            | Database["public"]["Enums"]["flow_pillar"]
            | null
          applies_to_relationship_status:
            | Database["public"]["Enums"]["relationship_status"]
            | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          last_run_at: string | null
          name: string
          priority: number
          trigger_type: Database["public"]["Enums"]["automation_trigger_type"]
          updated_at: string
        }
        Insert: {
          applies_to_flow_pillar?:
            | Database["public"]["Enums"]["flow_pillar"]
            | null
          applies_to_relationship_status?:
            | Database["public"]["Enums"]["relationship_status"]
            | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name: string
          priority?: number
          trigger_type: Database["public"]["Enums"]["automation_trigger_type"]
          updated_at?: string
        }
        Update: {
          applies_to_flow_pillar?:
            | Database["public"]["Enums"]["flow_pillar"]
            | null
          applies_to_relationship_status?:
            | Database["public"]["Enums"]["relationship_status"]
            | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name?: string
          priority?: number
          trigger_type?: Database["public"]["Enums"]["automation_trigger_type"]
          updated_at?: string
        }
        Relationships: []
      }
      automation_run_steps: {
        Row: {
          action_id: string | null
          action_type: Database["public"]["Enums"]["automation_action_type"]
          completed_at: string | null
          error_message: string | null
          id: string
          position: number
          result: Json | null
          run_id: string
          started_at: string
          status: Database["public"]["Enums"]["automation_step_status"]
        }
        Insert: {
          action_id?: string | null
          action_type: Database["public"]["Enums"]["automation_action_type"]
          completed_at?: string | null
          error_message?: string | null
          id?: string
          position?: number
          result?: Json | null
          run_id: string
          started_at?: string
          status?: Database["public"]["Enums"]["automation_step_status"]
        }
        Update: {
          action_id?: string | null
          action_type?: Database["public"]["Enums"]["automation_action_type"]
          completed_at?: string | null
          error_message?: string | null
          id?: string
          position?: number
          result?: Json | null
          run_id?: string
          started_at?: string
          status?: Database["public"]["Enums"]["automation_step_status"]
        }
        Relationships: [
          {
            foreignKeyName: "automation_run_steps_action_id_fkey"
            columns: ["action_id"]
            isOneToOne: false
            referencedRelation: "automation_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_run_steps_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "automation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      automation_runs: {
        Row: {
          completed_at: string | null
          context: Json
          created_at: string
          error_message: string | null
          id: string
          lead_id: string | null
          organization_id: string | null
          project_id: string | null
          rule_id: string | null
          started_at: string
          status: Database["public"]["Enums"]["automation_run_status"]
          trigger_type: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Insert: {
          completed_at?: string | null
          context?: Json
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          organization_id?: string | null
          project_id?: string | null
          rule_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["automation_run_status"]
          trigger_type: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Update: {
          completed_at?: string | null
          context?: Json
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          organization_id?: string | null
          project_id?: string | null
          rule_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["automation_run_status"]
          trigger_type?: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "automation_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "automation_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
      automation_triggers: {
        Row: {
          config: Json
          created_at: string
          id: string
          rule_id: string
          trigger_type: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Insert: {
          config?: Json
          created_at?: string
          id?: string
          rule_id: string
          trigger_type: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Update: {
          config?: Json
          created_at?: string
          id?: string
          rule_id?: string
          trigger_type?: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Relationships: [
          {
            foreignKeyName: "automation_triggers_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "automation_rules"
            referencedColumns: ["id"]
          },
        ]
      }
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
          is_demo: boolean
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
          is_demo?: boolean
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
          is_demo?: boolean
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "conversations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            foreignKeyName: "conversations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
      demand_alert_settings: {
        Row: {
          email_enabled: boolean
          email_subject: string
          id: boolean
          in_app_enabled: boolean
          min_confidence: number
          priority_services: string[]
          recipients: string[]
          updated_at: string
        }
        Insert: {
          email_enabled?: boolean
          email_subject?: string
          id?: boolean
          in_app_enabled?: boolean
          min_confidence?: number
          priority_services?: string[]
          recipients?: string[]
          updated_at?: string
        }
        Update: {
          email_enabled?: boolean
          email_subject?: string
          id?: boolean
          in_app_enabled?: boolean
          min_confidence?: number
          priority_services?: string[]
          recipients?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      demand_alerts: {
        Row: {
          acknowledged_at: string | null
          attempts: number
          company_name: string
          confidence: number | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          email_status: string
          error: string | null
          id: string
          in_app_sent: boolean
          prospect_id: string | null
          reason: string
          sent_at: string | null
          service: string
          signal_id: string | null
          summary: string | null
          updated_at: string
        }
        Insert: {
          acknowledged_at?: string | null
          attempts?: number
          company_name: string
          confidence?: number | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          email_status?: string
          error?: string | null
          id?: string
          in_app_sent?: boolean
          prospect_id?: string | null
          reason: string
          sent_at?: string | null
          service: string
          signal_id?: string | null
          summary?: string | null
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          attempts?: number
          company_name?: string
          confidence?: number | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          email_status?: string
          error?: string | null
          id?: string
          in_app_sent?: boolean
          prospect_id?: string | null
          reason?: string
          sent_at?: string | null
          service?: string
          signal_id?: string | null
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "demand_alerts_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "demand_alerts_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "prospect_demand_signals"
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "discoveries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discoveries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      email_engagement_events: {
        Row: {
          client_hint: string | null
          created_at: string
          event_type: string
          id: string
          message_id: string
          recipient_email: string | null
          target_url: string | null
          template_name: string | null
          user_agent: string | null
        }
        Insert: {
          client_hint?: string | null
          created_at?: string
          event_type: string
          id?: string
          message_id: string
          recipient_email?: string | null
          target_url?: string | null
          template_name?: string | null
          user_agent?: string | null
        }
        Update: {
          client_hint?: string | null
          created_at?: string
          event_type?: string
          id?: string
          message_id?: string
          recipient_email?: string | null
          target_url?: string | null
          template_name?: string | null
          user_agent?: string | null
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
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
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
      feature_flags: {
        Row: {
          created_at: string
          description: string | null
          enabled: boolean
          id: string
          key: string
          metadata: Json
          rollout_percent: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          key: string
          metadata?: Json
          rollout_percent?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          id?: string
          key?: string
          metadata?: Json
          rollout_percent?: number
          updated_at?: string
        }
        Relationships: []
      }
      funnel_events: {
        Row: {
          created_at: string
          event_type: string
          form_key: string
          id: string
          metadata: Json
          path: string | null
          session_id: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          form_key: string
          id?: string
          metadata?: Json
          path?: string | null
          session_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          form_key?: string
          id?: string
          metadata?: Json
          path?: string | null
          session_id?: string | null
        }
        Relationships: []
      }
      integration_connections: {
        Row: {
          admin_notes: string | null
          category: Database["public"]["Enums"]["integration_category"]
          connected_by: string | null
          created_at: string
          display_name: string | null
          error_message: string | null
          external_account_id: string | null
          id: string
          integration_id: string
          is_active: boolean
          last_synced_at: string | null
          organization_id: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          scopes: string[]
          status: Database["public"]["Enums"]["integration_connection_status"]
          updated_at: string
        }
        Insert: {
          admin_notes?: string | null
          category: Database["public"]["Enums"]["integration_category"]
          connected_by?: string | null
          created_at?: string
          display_name?: string | null
          error_message?: string | null
          external_account_id?: string | null
          id?: string
          integration_id: string
          is_active?: boolean
          last_synced_at?: string | null
          organization_id?: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          scopes?: string[]
          status?: Database["public"]["Enums"]["integration_connection_status"]
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          category?: Database["public"]["Enums"]["integration_category"]
          connected_by?: string | null
          created_at?: string
          display_name?: string | null
          error_message?: string | null
          external_account_id?: string | null
          id?: string
          integration_id?: string
          is_active?: boolean
          last_synced_at?: string | null
          organization_id?: string | null
          provider?: Database["public"]["Enums"]["integration_provider"]
          scopes?: string[]
          status?: Database["public"]["Enums"]["integration_connection_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_connections_integration_id_fkey"
            columns: ["integration_id"]
            isOneToOne: false
            referencedRelation: "integrations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "integration_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_connections_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      integration_credentials_metadata: {
        Row: {
          connection_id: string
          created_at: string
          credential_key: string
          expires_at: string | null
          has_value: boolean
          id: string
          last_rotated_at: string | null
          notes: string | null
          storage_location: string | null
          updated_at: string
        }
        Insert: {
          connection_id: string
          created_at?: string
          credential_key: string
          expires_at?: string | null
          has_value?: boolean
          id?: string
          last_rotated_at?: string | null
          notes?: string | null
          storage_location?: string | null
          updated_at?: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          credential_key?: string
          expires_at?: string | null
          has_value?: boolean
          id?: string
          last_rotated_at?: string | null
          notes?: string | null
          storage_location?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integration_credentials_metadata_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      integration_events: {
        Row: {
          connection_id: string | null
          created_at: string
          created_by: string | null
          details: Json
          event_type: Database["public"]["Enums"]["integration_event_type"]
          id: string
          organization_id: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
        }
        Insert: {
          connection_id?: string | null
          created_at?: string
          created_by?: string | null
          details?: Json
          event_type: Database["public"]["Enums"]["integration_event_type"]
          id?: string
          organization_id?: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
        }
        Update: {
          connection_id?: string | null
          created_at?: string
          created_by?: string | null
          details?: Json
          event_type?: Database["public"]["Enums"]["integration_event_type"]
          id?: string
          organization_id?: string | null
          provider?: Database["public"]["Enums"]["integration_provider"]
        }
        Relationships: [
          {
            foreignKeyName: "integration_events_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "integration_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      integration_sync_logs: {
        Row: {
          completed_at: string | null
          connection_id: string | null
          details: Json
          direction: Database["public"]["Enums"]["integration_sync_direction"]
          error_message: string | null
          id: string
          organization_id: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          records_processed: number
          related_record_id: string | null
          related_record_type: string | null
          started_at: string
          status: Database["public"]["Enums"]["integration_sync_status"]
        }
        Insert: {
          completed_at?: string | null
          connection_id?: string | null
          details?: Json
          direction?: Database["public"]["Enums"]["integration_sync_direction"]
          error_message?: string | null
          id?: string
          organization_id?: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          records_processed?: number
          related_record_id?: string | null
          related_record_type?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["integration_sync_status"]
        }
        Update: {
          completed_at?: string | null
          connection_id?: string | null
          details?: Json
          direction?: Database["public"]["Enums"]["integration_sync_direction"]
          error_message?: string | null
          id?: string
          organization_id?: string | null
          provider?: Database["public"]["Enums"]["integration_provider"]
          records_processed?: number
          related_record_id?: string | null
          related_record_type?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["integration_sync_status"]
        }
        Relationships: [
          {
            foreignKeyName: "integration_sync_logs_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_sync_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "integration_sync_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integration_sync_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      integration_webhooks: {
        Row: {
          connection_id: string | null
          error_message: string | null
          event_type: string
          id: string
          payload_metadata: Json
          processed_at: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          received_at: string
          status: Database["public"]["Enums"]["integration_webhook_status"]
        }
        Insert: {
          connection_id?: string | null
          error_message?: string | null
          event_type: string
          id?: string
          payload_metadata?: Json
          processed_at?: string | null
          provider: Database["public"]["Enums"]["integration_provider"]
          received_at?: string
          status?: Database["public"]["Enums"]["integration_webhook_status"]
        }
        Update: {
          connection_id?: string | null
          error_message?: string | null
          event_type?: string
          id?: string
          payload_metadata?: Json
          processed_at?: string | null
          provider?: Database["public"]["Enums"]["integration_provider"]
          received_at?: string
          status?: Database["public"]["Enums"]["integration_webhook_status"]
        }
        Relationships: [
          {
            foreignKeyName: "integration_webhooks_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "integration_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          category: Database["public"]["Enums"]["integration_category"]
          created_at: string
          description: string | null
          docs_url: string | null
          id: string
          is_admin_only: boolean
          is_enabled: boolean
          name: string
          provider: Database["public"]["Enums"]["integration_provider"]
          updated_at: string
        }
        Insert: {
          category: Database["public"]["Enums"]["integration_category"]
          created_at?: string
          description?: string | null
          docs_url?: string | null
          id?: string
          is_admin_only?: boolean
          is_enabled?: boolean
          name: string
          provider: Database["public"]["Enums"]["integration_provider"]
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["integration_category"]
          created_at?: string
          description?: string | null
          docs_url?: string | null
          id?: string
          is_admin_only?: boolean
          is_enabled?: boolean
          name?: string
          provider?: Database["public"]["Enums"]["integration_provider"]
          updated_at?: string
        }
        Relationships: []
      }
      invoice_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          invoice_id: string
          name: string
          position: number
          quantity: number
          total_amount: number | null
          unit_amount: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          invoice_id: string
          name: string
          position?: number
          quantity?: number
          total_amount?: number | null
          unit_amount?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          invoice_id?: string
          name?: string
          position?: number
          quantity?: number
          total_amount?: number | null
          unit_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          agreement_id: string | null
          amount_paid: number
          created_at: string
          created_by: string | null
          currency: string
          due_date: string | null
          id: string
          internal_notes: string | null
          invoice_number: string | null
          issued_at: string | null
          notes: string | null
          organization_id: string
          paid_at: string | null
          payment_link_id: string | null
          payment_link_order_id: string | null
          payment_link_url: string | null
          project_id: string | null
          provider: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id: string | null
          provider_invoice_id: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          subtotal: number
          tax: number
          total: number
          updated_at: string
        }
        Insert: {
          agreement_id?: string | null
          amount_paid?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          due_date?: string | null
          id?: string
          internal_notes?: string | null
          invoice_number?: string | null
          issued_at?: string | null
          notes?: string | null
          organization_id: string
          paid_at?: string | null
          payment_link_id?: string | null
          payment_link_order_id?: string | null
          payment_link_url?: string | null
          project_id?: string | null
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id?: string | null
          provider_invoice_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Update: {
          agreement_id?: string | null
          amount_paid?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          due_date?: string | null
          id?: string
          internal_notes?: string | null
          invoice_number?: string | null
          issued_at?: string | null
          notes?: string | null
          organization_id?: string
          paid_at?: string | null
          payment_link_id?: string | null
          payment_link_order_id?: string | null
          payment_link_url?: string | null
          project_id?: string | null
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id?: string | null
          provider_invoice_id?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          subtotal?: number
          tax?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
          },
        ]
      }
      job_applications: {
        Row: {
          admin_notes: string | null
          cover_letter: string | null
          created_at: string
          desired_pay: string | null
          earliest_start: string | null
          email: string
          experience_years: number | null
          full_name: string
          id: string
          linkedin_url: string | null
          location: string | null
          metadata: Json
          phone: string | null
          portfolio_url: string | null
          referral_source: string | null
          referrer_path: string | null
          resume_url: string | null
          role_interest: string
          status: Database["public"]["Enums"]["job_application_status"]
          updated_at: string
          user_agent: string | null
          work_eligibility: string | null
        }
        Insert: {
          admin_notes?: string | null
          cover_letter?: string | null
          created_at?: string
          desired_pay?: string | null
          earliest_start?: string | null
          email: string
          experience_years?: number | null
          full_name: string
          id?: string
          linkedin_url?: string | null
          location?: string | null
          metadata?: Json
          phone?: string | null
          portfolio_url?: string | null
          referral_source?: string | null
          referrer_path?: string | null
          resume_url?: string | null
          role_interest: string
          status?: Database["public"]["Enums"]["job_application_status"]
          updated_at?: string
          user_agent?: string | null
          work_eligibility?: string | null
        }
        Update: {
          admin_notes?: string | null
          cover_letter?: string | null
          created_at?: string
          desired_pay?: string | null
          earliest_start?: string | null
          email?: string
          experience_years?: number | null
          full_name?: string
          id?: string
          linkedin_url?: string | null
          location?: string | null
          metadata?: Json
          phone?: string | null
          portfolio_url?: string | null
          referral_source?: string | null
          referrer_path?: string | null
          resume_url?: string | null
          role_interest?: string
          status?: Database["public"]["Enums"]["job_application_status"]
          updated_at?: string
          user_agent?: string | null
          work_eligibility?: string | null
        }
        Relationships: []
      }
      job_leases: {
        Row: {
          job_name: string
          locked_until: string
          pause_reason: string | null
          paused: boolean
          updated_at: string
        }
        Insert: {
          job_name: string
          locked_until: string
          pause_reason?: string | null
          paused?: boolean
          updated_at?: string
        }
        Update: {
          job_name?: string
          locked_until?: string
          pause_reason?: string | null
          paused?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      launch_checklist_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          notes: string | null
          owner: string | null
          section: string
          sort_order: number
          status: Database["public"]["Enums"]["launch_status"]
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          notes?: string | null
          owner?: string | null
          section: string
          sort_order?: number
          status?: Database["public"]["Enums"]["launch_status"]
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          notes?: string | null
          owner?: string | null
          section?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["launch_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          admin_notes: string | null
          business_name: string | null
          created_at: string
          email: string
          followed_up_at: string | null
          full_name: string
          id: string
          is_demo: boolean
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
          followed_up_at?: string | null
          full_name: string
          id?: string
          is_demo?: boolean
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
          followed_up_at?: string | null
          full_name?: string
          id?: string
          is_demo?: boolean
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
      metric_snapshots: {
        Row: {
          captured_at: string
          category: string
          created_at: string
          id: string
          metadata: Json
          metric_key: string
          organization_id: string | null
          project_id: string | null
          value: number
        }
        Insert: {
          captured_at?: string
          category: string
          created_at?: string
          id?: string
          metadata?: Json
          metric_key: string
          organization_id?: string | null
          project_id?: string | null
          value?: number
        }
        Update: {
          captured_at?: string
          category?: string
          created_at?: string
          id?: string
          metadata?: Json
          metric_key?: string
          organization_id?: string | null
          project_id?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "metric_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "metric_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_snapshots_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "metric_snapshots_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_snapshots_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
      org_designations: {
        Row: {
          active: boolean
          created_at: string
          department: string | null
          description: string | null
          id: string
          level: string
          reports_to_id: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          level?: string
          reports_to_id?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department?: string | null
          description?: string | null
          id?: string
          level?: string
          reports_to_id?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_designations_reports_to_id_fkey"
            columns: ["reports_to_id"]
            isOneToOne: false
            referencedRelation: "org_designations"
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_consultations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_consultations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_contacts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_employees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_employees_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_notes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_pricing_access_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_pricing_access_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_timeline_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_timeline_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
          is_demo: boolean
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
          is_demo?: boolean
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
          is_demo?: boolean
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
      outreach_campaigns: {
        Row: {
          body: string
          created_at: string
          failed_count: number
          id: string
          name: string
          niche: string | null
          recipient_count: number
          sent_at: string | null
          sent_count: number
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          body: string
          created_at?: string
          failed_count?: number
          id?: string
          name: string
          niche?: string | null
          recipient_count?: number
          sent_at?: string | null
          sent_count?: number
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          failed_count?: number
          id?: string
          name?: string
          niche?: string | null
          recipient_count?: number
          sent_at?: string | null
          sent_count?: number
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      outreach_sends: {
        Row: {
          campaign_id: string
          created_at: string
          error_message: string | null
          id: string
          prospect_id: string | null
          recipient_email: string
          status: string
        }
        Insert: {
          campaign_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          prospect_id?: string | null
          recipient_email: string
          status?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          prospect_id?: string | null
          recipient_email?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_sends_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "outreach_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_sends_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_initiatives: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          sort_order: number
          status: string
          target_date: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          status?: string
          target_date?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          status?: string
          target_date?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      owner_niches: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          notes: string | null
          priority: number
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          notes?: string | null
          priority?: number
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          notes?: string | null
          priority?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_methods: {
        Row: {
          brand: string | null
          created_at: string
          exp_month: number | null
          exp_year: number | null
          id: string
          is_default: boolean
          label: string
          last4: string | null
          organization_id: string
          provider: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id: string | null
          provider_payment_method_id: string | null
          updated_at: string
        }
        Insert: {
          brand?: string | null
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          id?: string
          is_default?: boolean
          label: string
          last4?: string | null
          organization_id: string
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id?: string | null
          provider_payment_method_id?: string | null
          updated_at?: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          exp_month?: number | null
          exp_year?: number | null
          id?: string
          is_default?: boolean
          label?: string
          last4?: string | null
          organization_id?: string
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id?: string | null
          provider_payment_method_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "payment_methods_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_methods_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          invoice_id: string | null
          method: string | null
          notes: string | null
          organization_id: string
          provider: Database["public"]["Enums"]["billing_provider"]
          provider_payment_id: string | null
          received_at: string
          recorded_by: string | null
          reference: string | null
          status: Database["public"]["Enums"]["payment_status"]
        }
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string | null
          method?: string | null
          notes?: string | null
          organization_id: string
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_payment_id?: string | null
          received_at?: string
          recorded_by?: string | null
          reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string | null
          method?: string | null
          notes?: string | null
          organization_id?: string
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_payment_id?: string | null
          received_at?: string
          recorded_by?: string | null
          reference?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      platform_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          metadata: Json
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          metadata?: Json
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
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
            foreignKeyName: "pricing_requests_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "pricing_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "pricing_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pricing_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
          {
            foreignKeyName: "project_areas_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "project_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
          {
            foreignKeyName: "project_employees_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
          {
            foreignKeyName: "project_milestones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "project_timeline_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_timeline_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "project_timeline_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "organization_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_timeline_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
          },
        ]
      }
      prospect_autopilot_runs: {
        Row: {
          created_at: string
          discovered: number
          duplicates_removed: number
          emails_found: number
          enriched: number
          error: string | null
          finished_at: string | null
          id: string
          note: string | null
          ok: boolean
          outreach_queued: number
          signals_added: number
          skipped: number
          started_at: string
          trigger_source: string
        }
        Insert: {
          created_at?: string
          discovered?: number
          duplicates_removed?: number
          emails_found?: number
          enriched?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          note?: string | null
          ok?: boolean
          outreach_queued?: number
          signals_added?: number
          skipped?: number
          started_at?: string
          trigger_source?: string
        }
        Update: {
          created_at?: string
          discovered?: number
          duplicates_removed?: number
          emails_found?: number
          enriched?: number
          error?: string | null
          finished_at?: string | null
          id?: string
          note?: string | null
          ok?: boolean
          outreach_queued?: number
          signals_added?: number
          skipped?: number
          started_at?: string
          trigger_source?: string
        }
        Relationships: []
      }
      prospect_autopilot_settings: {
        Row: {
          daily_outreach_cap: number
          discover_count: number
          enabled: boolean
          enrich_limit: number
          id: string
          last_run_at: string | null
          location: string | null
          max_outreach_per_run: number
          min_confidence: number
          min_fit_score: number
          niche: string | null
          origin_lat: number | null
          origin_lng: number | null
          outreach_body: string
          outreach_enabled: boolean
          outreach_subject: string
          personalize_with_ai: boolean
          profile: string | null
          radius_miles: number
          scan_limit: number
          send_delay_hours: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          daily_outreach_cap?: number
          discover_count?: number
          enabled?: boolean
          enrich_limit?: number
          id?: string
          last_run_at?: string | null
          location?: string | null
          max_outreach_per_run?: number
          min_confidence?: number
          min_fit_score?: number
          niche?: string | null
          origin_lat?: number | null
          origin_lng?: number | null
          outreach_body?: string
          outreach_enabled?: boolean
          outreach_subject?: string
          personalize_with_ai?: boolean
          profile?: string | null
          radius_miles?: number
          scan_limit?: number
          send_delay_hours?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          daily_outreach_cap?: number
          discover_count?: number
          enabled?: boolean
          enrich_limit?: number
          id?: string
          last_run_at?: string | null
          location?: string | null
          max_outreach_per_run?: number
          min_confidence?: number
          min_fit_score?: number
          niche?: string | null
          origin_lat?: number | null
          origin_lng?: number | null
          outreach_body?: string
          outreach_enabled?: boolean
          outreach_subject?: string
          personalize_with_ai?: boolean
          profile?: string | null
          radius_miles?: number
          scan_limit?: number
          send_delay_hours?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      prospect_companies: {
        Row: {
          address: string | null
          call_notes: string | null
          call_status: string
          called_at: string | null
          company_size: string | null
          contact_email: string | null
          contact_name: string | null
          created_at: string
          distance_miles: number | null
          fit_reason: string | null
          fit_score: number | null
          id: string
          industry: string | null
          last_contacted_at: string | null
          latitude: number | null
          location: string | null
          longitude: number | null
          managers: Json
          name: string
          niche: string | null
          notes: string | null
          outcome: string | null
          outcome_at: string | null
          outcome_notes: string | null
          owner_email: string | null
          owner_name: string | null
          owner_phone: string | null
          owner_title: string | null
          phone: string | null
          search_origin_miles: number | null
          source: string
          status: string
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          call_notes?: string | null
          call_status?: string
          called_at?: string | null
          company_size?: string | null
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          distance_miles?: number | null
          fit_reason?: string | null
          fit_score?: number | null
          id?: string
          industry?: string | null
          last_contacted_at?: string | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          managers?: Json
          name: string
          niche?: string | null
          notes?: string | null
          outcome?: string | null
          outcome_at?: string | null
          outcome_notes?: string | null
          owner_email?: string | null
          owner_name?: string | null
          owner_phone?: string | null
          owner_title?: string | null
          phone?: string | null
          search_origin_miles?: number | null
          source?: string
          status?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          call_notes?: string | null
          call_status?: string
          called_at?: string | null
          company_size?: string | null
          contact_email?: string | null
          contact_name?: string | null
          created_at?: string
          distance_miles?: number | null
          fit_reason?: string | null
          fit_score?: number | null
          id?: string
          industry?: string | null
          last_contacted_at?: string | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          managers?: Json
          name?: string
          niche?: string | null
          notes?: string | null
          outcome?: string | null
          outcome_at?: string | null
          outcome_notes?: string | null
          owner_email?: string | null
          owner_name?: string | null
          owner_phone?: string | null
          owner_title?: string | null
          phone?: string | null
          search_origin_miles?: number | null
          source?: string
          status?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      prospect_demand_signals: {
        Row: {
          confidence: number | null
          created_at: string
          detected_at: string
          evidence: string | null
          id: string
          prospect_id: string
          service: string
          source: string
          source_url: string | null
          status: string
          summary: string | null
          updated_at: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          detected_at?: string
          evidence?: string | null
          id?: string
          prospect_id: string
          service: string
          source?: string
          source_url?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          detected_at?: string
          evidence?: string | null
          id?: string
          prospect_id?: string
          service?: string
          source?: string
          source_url?: string | null
          status?: string
          summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prospect_demand_signals_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_outcomes: {
        Row: {
          channel: string
          created_at: string
          email_id: string | null
          id: string
          labeled_by: string | null
          notes: string | null
          outcome: string
          prospect_id: string
          signal_id: string | null
        }
        Insert: {
          channel?: string
          created_at?: string
          email_id?: string | null
          id?: string
          labeled_by?: string | null
          notes?: string | null
          outcome: string
          prospect_id: string
          signal_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          email_id?: string | null
          id?: string
          labeled_by?: string | null
          notes?: string | null
          outcome?: string
          prospect_id?: string
          signal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_outcomes_email_id_fkey"
            columns: ["email_id"]
            isOneToOne: false
            referencedRelation: "prospect_signal_emails"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_outcomes_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_outcomes_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "prospect_demand_signals"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_signal_emails: {
        Row: {
          attempts: number
          body: string
          created_at: string
          error: string | null
          id: string
          prospect_id: string
          send_after: string
          sent_at: string | null
          signal_id: string | null
          status: string
          subject: string
          to_email: string
          trigger_status: string | null
          updated_at: string
          workflow_id: string | null
        }
        Insert: {
          attempts?: number
          body: string
          created_at?: string
          error?: string | null
          id?: string
          prospect_id: string
          send_after?: string
          sent_at?: string | null
          signal_id?: string | null
          status?: string
          subject: string
          to_email: string
          trigger_status?: string | null
          updated_at?: string
          workflow_id?: string | null
        }
        Update: {
          attempts?: number
          body?: string
          created_at?: string
          error?: string | null
          id?: string
          prospect_id?: string
          send_after?: string
          sent_at?: string | null
          signal_id?: string | null
          status?: string
          subject?: string
          to_email?: string
          trigger_status?: string | null
          updated_at?: string
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_signal_emails_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_signal_emails_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "prospect_demand_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_signal_emails_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "prospect_signal_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_signal_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          details: string | null
          due_at: string | null
          id: string
          prospect_id: string
          signal_id: string | null
          status: string
          title: string
          trigger_status: string | null
          updated_at: string
          workflow_id: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          details?: string | null
          due_at?: string | null
          id?: string
          prospect_id: string
          signal_id?: string | null
          status?: string
          title: string
          trigger_status?: string | null
          updated_at?: string
          workflow_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          details?: string | null
          due_at?: string | null
          id?: string
          prospect_id?: string
          signal_id?: string | null
          status?: string
          title?: string
          trigger_status?: string | null
          updated_at?: string
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_signal_tasks_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_signal_tasks_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "prospect_demand_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_signal_tasks_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "prospect_signal_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      prospect_signal_workflows: {
        Row: {
          created_at: string
          email_body: string | null
          email_delay_hours: number
          email_enabled: boolean
          email_subject: string | null
          enabled: boolean
          id: string
          name: string
          pipeline_status: string | null
          service: string | null
          sort_order: number
          task_details: string | null
          task_due_days: number
          task_title: string | null
          trigger_status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email_body?: string | null
          email_delay_hours?: number
          email_enabled?: boolean
          email_subject?: string | null
          enabled?: boolean
          id?: string
          name: string
          pipeline_status?: string | null
          service?: string | null
          sort_order?: number
          task_details?: string | null
          task_due_days?: number
          task_title?: string | null
          trigger_status: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email_body?: string | null
          email_delay_hours?: number
          email_enabled?: boolean
          email_subject?: string | null
          enabled?: boolean
          id?: string
          name?: string
          pipeline_status?: string | null
          service?: string | null
          sort_order?: number
          task_details?: string | null
          task_due_days?: number
          task_title?: string | null
          trigger_status?: string
          updated_at?: string
        }
        Relationships: []
      }
      prospect_workflow_runs: {
        Row: {
          actions: Json
          created_at: string
          id: string
          prospect_id: string | null
          signal_id: string | null
          trigger_status: string
          workflow_id: string | null
        }
        Insert: {
          actions?: Json
          created_at?: string
          id?: string
          prospect_id?: string | null
          signal_id?: string | null
          trigger_status: string
          workflow_id?: string | null
        }
        Update: {
          actions?: Json
          created_at?: string
          id?: string
          prospect_id?: string | null
          signal_id?: string | null
          trigger_status?: string
          workflow_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prospect_workflow_runs_prospect_id_fkey"
            columns: ["prospect_id"]
            isOneToOne: false
            referencedRelation: "prospect_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_workflow_runs_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "prospect_demand_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prospect_workflow_runs_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "prospect_signal_workflows"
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
            foreignKeyName: "recommendations_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "recommendations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recommendations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
      revenue_entries: {
        Row: {
          amount_cents: number
          created_at: string
          currency: string
          customer_name: string | null
          description: string | null
          external_id: string | null
          id: string
          metadata: Json
          occurred_at: string
          source: string
          status: string
          updated_at: string
        }
        Insert: {
          amount_cents?: number
          created_at?: string
          currency?: string
          customer_name?: string | null
          description?: string | null
          external_id?: string | null
          id?: string
          metadata?: Json
          occurred_at?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          currency?: string
          customer_name?: string | null
          description?: string | null
          external_id?: string | null
          id?: string
          metadata?: Json
          occurred_at?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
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
            foreignKeyName: "roadmap_items_converted_project_id_fkey"
            columns: ["converted_project_id"]
            isOneToOne: false
            referencedRelation: "project_health_v"
            referencedColumns: ["project_id"]
          },
          {
            foreignKeyName: "roadmap_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "roadmap_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmap_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "roadmaps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roadmaps_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          allowed: boolean
          category: string
          created_at: string
          description: string | null
          id: string
          label: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          allowed?: boolean
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          label: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          allowed?: boolean
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          label?: string
          permission_key?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      site_ai_questions: {
        Row: {
          answer: string | null
          created_at: string
          id: string
          owner_notes: string | null
          page_path: string | null
          question: string
          session_id: string | null
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          answer?: string | null
          created_at?: string
          id?: string
          owner_notes?: string | null
          page_path?: string | null
          question: string
          session_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          answer?: string | null
          created_at?: string
          id?: string
          owner_notes?: string | null
          page_path?: string | null
          question?: string
          session_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      site_updates: {
        Row: {
          ai_model: string | null
          ai_prompt: string | null
          author_id: string | null
          author_name: string | null
          body: string
          category: string
          created_at: string
          id: string
          origin: string
          pinned: boolean
          published_at: string | null
          review_note: string | null
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          slug: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          ai_model?: string | null
          ai_prompt?: string | null
          author_id?: string | null
          author_name?: string | null
          body?: string
          category?: string
          created_at?: string
          id?: string
          origin?: string
          pinned?: boolean
          published_at?: string | null
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          slug: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          ai_model?: string | null
          ai_prompt?: string | null
          author_id?: string | null
          author_name?: string | null
          body?: string
          category?: string
          created_at?: string
          id?: string
          origin?: string
          pinned?: boolean
          published_at?: string | null
          review_note?: string | null
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          slug?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          agreement_id: string | null
          amount: number
          cancelled_at: string | null
          capability_id: string | null
          created_at: string
          currency: string
          current_period_end: string | null
          id: string
          interval: string
          name: string
          notes: string | null
          organization_id: string
          provider: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id: string | null
          provider_subscription_id: string | null
          started_at: string
          status: Database["public"]["Enums"]["subscription_status"]
          updated_at: string
        }
        Insert: {
          agreement_id?: string | null
          amount?: number
          cancelled_at?: string | null
          capability_id?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          id?: string
          interval?: string
          name: string
          notes?: string | null
          organization_id: string
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Update: {
          agreement_id?: string | null
          amount?: number
          cancelled_at?: string | null
          capability_id?: string | null
          created_at?: string
          currency?: string
          current_period_end?: string | null
          id?: string
          interval?: string
          name?: string
          notes?: string | null
          organization_id?: string
          provider?: Database["public"]["Enums"]["billing_provider"]
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          started_at?: string
          status?: Database["public"]["Enums"]["subscription_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_agreement_id_fkey"
            columns: ["agreement_id"]
            isOneToOne: false
            referencedRelation: "agreements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_capability_id_fkey"
            columns: ["capability_id"]
            isOneToOne: false
            referencedRelation: "capabilities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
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
          is_demo: boolean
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
          is_demo?: boolean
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
          is_demo?: boolean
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
      yui_memory: {
        Row: {
          confidence: number
          content: string
          content_digest: string
          created_at: string
          id: string
          importance: number
          kind: string
          observed_at: string
          source: string
          stale_after: string | null
          subject: string
          superseded_by: string | null
          times_seen: number
          user_id: string | null
        }
        Insert: {
          confidence?: number
          content: string
          content_digest: string
          created_at?: string
          id?: string
          importance?: number
          kind: string
          observed_at?: string
          source: string
          stale_after?: string | null
          subject: string
          superseded_by?: string | null
          times_seen?: number
          user_id?: string | null
        }
        Update: {
          confidence?: number
          content?: string
          content_digest?: string
          created_at?: string
          id?: string
          importance?: number
          kind?: string
          observed_at?: string
          source?: string
          stale_after?: string | null
          subject?: string
          superseded_by?: string | null
          times_seen?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "yui_memory_superseded_by_fkey"
            columns: ["superseded_by"]
            isOneToOne: false
            referencedRelation: "yui_memory"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      agreement_metrics_v: {
        Row: {
          accepted: number | null
          declined: number | null
          draft: number | null
          sent: number | null
          total: number | null
        }
        Relationships: []
      }
      automation_metrics_v: {
        Row: {
          failed_runs: number | null
          partial_runs: number | null
          runs_week: number | null
          success_runs: number | null
        }
        Relationships: []
      }
      discovery_metrics_v: {
        Row: {
          completed: number | null
          recommendations_approved: number | null
          roadmaps_month: number | null
          roadmaps_total: number | null
          scheduled: number | null
          total: number | null
        }
        Relationships: []
      }
      integration_metrics_v: {
        Row: {
          connections_active: number | null
          connections_error: number | null
          recent_errors: number | null
          sync_failures: number | null
          webhook_failures: number | null
        }
        Relationships: []
      }
      lead_by_source_v: {
        Row: {
          count: number | null
          source: string | null
        }
        Relationships: []
      }
      lead_by_status_v: {
        Row: {
          count: number | null
          status: string | null
        }
        Relationships: []
      }
      lead_metrics_v: {
        Row: {
          avg_days_to_convert: number | null
          conversion_rate_pct: number | null
          converted_leads: number | null
          new_leads_month: number | null
          new_leads_week: number | null
          total_leads: number | null
        }
        Relationships: []
      }
      message_metrics_v: {
        Row: {
          recent_external_messages: number | null
          total_conversations: number | null
          total_messages: number | null
        }
        Relationships: []
      }
      org_by_pillar_v: {
        Row: {
          count: number | null
          pillar: string | null
        }
        Relationships: []
      }
      org_by_relationship_v: {
        Row: {
          count: number | null
          status: string | null
        }
        Relationships: []
      }
      organization_health_v: {
        Row: {
          factors: Json | null
          label: string | null
          name: string | null
          organization_id: string | null
          score: number | null
        }
        Relationships: []
      }
      organization_metrics_v: {
        Row: {
          active_organizations: number | null
          new_orgs_month: number | null
          total_organizations: number | null
        }
        Relationships: []
      }
      platform_health_metrics_v: {
        Row: {
          failed_automations: number | null
          integration_errors: number | null
          overdue_invoices: number | null
          sync_failures: number | null
          webhook_failures: number | null
        }
        Relationships: []
      }
      pricing_request_metrics_v: {
        Row: {
          approved_requests: number | null
          declined_requests: number | null
          open_requests: number | null
          total_requests: number | null
        }
        Relationships: []
      }
      project_by_status_v: {
        Row: {
          count: number | null
          status: string | null
        }
        Relationships: []
      }
      project_health_v: {
        Row: {
          factors: Json | null
          label: string | null
          name: string | null
          organization_id: string | null
          project_id: string | null
          score: number | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organization_health_v"
            referencedColumns: ["organization_id"]
          },
          {
            foreignKeyName: "organization_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_projects_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "revenue_by_org_v"
            referencedColumns: ["organization_id"]
          },
        ]
      }
      project_metrics_v: {
        Row: {
          active_projects: number | null
          completed_projects: number | null
          overdue_milestones: number | null
          stalled_projects: number | null
          total_projects: number | null
        }
        Relationships: []
      }
      revenue_by_month_v: {
        Row: {
          invoiced: number | null
          month: string | null
          paid: number | null
        }
        Relationships: []
      }
      revenue_by_org_v: {
        Row: {
          invoiced: number | null
          organization_id: string | null
          organization_name: string | null
          paid: number | null
        }
        Relationships: []
      }
      revenue_metrics_v: {
        Row: {
          invoices_overdue: number | null
          invoices_paid: number | null
          invoices_sent: number | null
          overdue_balance: number | null
          total_invoiced: number | null
          total_paid: number | null
          unpaid_balance: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      acquire_job_lease: {
        Args: { _job: string; _seconds: number }
        Returns: boolean
      }
      activate_organization: {
        Args: { _organization_id: string }
        Returns: undefined
      }
      am_i_manager: { Args: never; Returns: boolean }
      am_i_platform_owner: { Args: never; Returns: boolean }
      automation_eval_condition: {
        Args: {
          _cond: Database["public"]["Tables"]["automation_conditions"]["Row"]
          _ctx: Json
        }
        Returns: boolean
      }
      can_i_build: { Args: never; Returns: boolean }
      compute_organization_health: {
        Args: { _org_id: string }
        Returns: {
          factors: Json
          label: string
          score: number
        }[]
      }
      compute_project_health: {
        Args: { _project_id: string }
        Returns: {
          factors: Json
          label: string
          score: number
        }[]
      }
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
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      email_queue_dispatch: { Args: never; Returns: undefined }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      grant_admin_role: { Args: { _email: string }; Returns: string }
      has_builder_access: { Args: { _user_id: string }; Returns: boolean }
      has_permission: {
        Args: { _permission_key: string; _user_id: string }
        Returns: boolean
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
      is_manager: { Args: { _user_id: string }; Returns: boolean }
      is_org_member: {
        Args: { _organization_id: string; _user_id: string }
        Returns: boolean
      }
      is_platform_owner: { Args: { _user_id: string }; Returns: boolean }
      log_integration_event: {
        Args: {
          _connection_id: string
          _details?: Json
          _event_type: Database["public"]["Enums"]["integration_event_type"]
        }
        Returns: string
      }
      log_platform_action: {
        Args: {
          _action: string
          _metadata?: Json
          _target_id?: string
          _target_type?: string
        }
        Returns: undefined
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      my_permissions: { Args: never; Returns: string[] }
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
      prospect_outcome_learning: { Args: never; Returns: Json }
      prospect_outcome_learning_admin: { Args: never; Returns: Json }
      purge_demo_data: { Args: never; Returns: Json }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      retry_automation_run: { Args: { _run_id: string }; Returns: string }
      run_automations_for_event: {
        Args: {
          _ctx: Json
          _trigger: Database["public"]["Enums"]["automation_trigger_type"]
        }
        Returns: undefined
      }
      security_summary: { Args: never; Returns: Json }
      seed_conversation_participants: {
        Args: {
          _conversation_id: string
          _organization_id: string
          _project_id?: string
        }
        Returns: undefined
      }
      seed_demo_data: { Args: never; Returns: Json }
      sign_agreement: {
        Args: { _agreement_id: string; _typed_name: string }
        Returns: string
      }
      staff_get_internal_notes: {
        Args: { _id: string; _table: string }
        Returns: string
      }
      staff_set_internal_notes: {
        Args: { _id: string; _notes: string; _table: string }
        Returns: undefined
      }
      start_project: { Args: { _project_id: string }; Returns: undefined }
      user_has_pricing_access: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      agreement_status:
        | "draft"
        | "sent"
        | "viewed"
        | "accepted"
        | "declined"
        | "expired"
        | "cancelled"
      agreement_type:
        | "discovery_agreement"
        | "build_transfer"
        | "build_relationship"
        | "maintenance"
        | "custom"
        | "other"
      app_role:
        | "admin"
        | "customer"
        | "partner"
        | "referrer"
        | "employee"
        | "platform_owner"
        | "manager"
      automation_action_type:
        | "create_notification"
        | "create_timeline_event"
        | "create_conversation"
        | "send_internal_message"
        | "assign_employee"
        | "update_lead_status"
        | "update_organization_status"
        | "update_project_status"
        | "create_task_placeholder"
        | "send_email_placeholder"
        | "webhook_placeholder"
      automation_condition_op:
        | "equals"
        | "not_equals"
        | "contains"
        | "greater_than"
        | "less_than"
        | "is_empty"
        | "is_not_empty"
      automation_run_status:
        | "pending"
        | "running"
        | "success"
        | "failed"
        | "partial"
        | "skipped"
      automation_step_status: "pending" | "success" | "failed" | "skipped"
      automation_trigger_type:
        | "lead_created"
        | "lead_status_changed"
        | "organization_created"
        | "relationship_status_changed"
        | "flow_pillar_changed"
        | "discovery_scheduled"
        | "discovery_completed"
        | "roadmap_created"
        | "recommendation_approved"
        | "pricing_request_created"
        | "pricing_request_approved"
        | "project_created"
        | "project_status_changed"
        | "milestone_completed"
        | "document_uploaded"
        | "agreement_sent"
        | "agreement_accepted"
        | "invoice_sent"
        | "invoice_paid"
        | "message_created"
        | "integration_event"
      billing_provider: "manual" | "stripe" | "square" | "other"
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
      integration_category:
        | "crm"
        | "payments"
        | "calendar"
        | "email"
        | "sms_voice"
        | "accounting"
        | "automation"
        | "storage"
        | "analytics"
        | "other"
      integration_connection_status:
        | "not_connected"
        | "pending"
        | "connected"
        | "error"
        | "disabled"
        | "expired"
      integration_event_type:
        | "connection_created"
        | "connection_connected"
        | "connection_error"
        | "connection_disabled"
        | "sync_started"
        | "sync_completed"
        | "sync_failed"
        | "webhook_received"
        | "webhook_processed"
      integration_provider:
        | "gohighlevel"
        | "stripe"
        | "square"
        | "google_calendar"
        | "microsoft_outlook"
        | "google_workspace"
        | "microsoft_365"
        | "resend"
        | "sendgrid"
        | "twilio"
        | "hubspot"
        | "salesforce"
        | "quickbooks"
        | "zapier"
        | "make"
        | "custom_webhook"
        | "other"
      integration_sync_direction: "inbound" | "outbound" | "bidirectional"
      integration_sync_status:
        | "pending"
        | "running"
        | "success"
        | "failed"
        | "partial"
      integration_webhook_status:
        | "received"
        | "processing"
        | "processed"
        | "failed"
        | "ignored"
      invoice_status:
        | "draft"
        | "sent"
        | "paid"
        | "partially_paid"
        | "overdue"
        | "cancelled"
        | "refunded"
      job_application_status:
        | "new"
        | "reviewing"
        | "interview"
        | "offered"
        | "hired"
        | "rejected"
      launch_status:
        | "not_started"
        | "in_progress"
        | "blocked"
        | "complete"
        | "not_applicable"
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
        | "agreement_sent"
        | "agreement_accepted"
        | "agreement_declined"
        | "invoice_sent"
        | "invoice_paid"
        | "invoice_overdue"
        | "payment_recorded"
        | "demand_signal_priority"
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
      payment_status: "pending" | "paid" | "failed" | "refunded" | "cancelled"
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
      relationship_model:
        | "build_transfer"
        | "build_relationship"
        | "not_applicable"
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
      subscription_status:
        | "active"
        | "past_due"
        | "cancelled"
        | "paused"
        | "trialing"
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
        | "agreement_created"
        | "agreement_sent"
        | "agreement_accepted"
        | "agreement_declined"
        | "invoice_created"
        | "invoice_sent"
        | "invoice_paid"
        | "payment_recorded"
        | "organization_activated"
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
      agreement_status: [
        "draft",
        "sent",
        "viewed",
        "accepted",
        "declined",
        "expired",
        "cancelled",
      ],
      agreement_type: [
        "discovery_agreement",
        "build_transfer",
        "build_relationship",
        "maintenance",
        "custom",
        "other",
      ],
      app_role: [
        "admin",
        "customer",
        "partner",
        "referrer",
        "employee",
        "platform_owner",
        "manager",
      ],
      automation_action_type: [
        "create_notification",
        "create_timeline_event",
        "create_conversation",
        "send_internal_message",
        "assign_employee",
        "update_lead_status",
        "update_organization_status",
        "update_project_status",
        "create_task_placeholder",
        "send_email_placeholder",
        "webhook_placeholder",
      ],
      automation_condition_op: [
        "equals",
        "not_equals",
        "contains",
        "greater_than",
        "less_than",
        "is_empty",
        "is_not_empty",
      ],
      automation_run_status: [
        "pending",
        "running",
        "success",
        "failed",
        "partial",
        "skipped",
      ],
      automation_step_status: ["pending", "success", "failed", "skipped"],
      automation_trigger_type: [
        "lead_created",
        "lead_status_changed",
        "organization_created",
        "relationship_status_changed",
        "flow_pillar_changed",
        "discovery_scheduled",
        "discovery_completed",
        "roadmap_created",
        "recommendation_approved",
        "pricing_request_created",
        "pricing_request_approved",
        "project_created",
        "project_status_changed",
        "milestone_completed",
        "document_uploaded",
        "agreement_sent",
        "agreement_accepted",
        "invoice_sent",
        "invoice_paid",
        "message_created",
        "integration_event",
      ],
      billing_provider: ["manual", "stripe", "square", "other"],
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
      integration_category: [
        "crm",
        "payments",
        "calendar",
        "email",
        "sms_voice",
        "accounting",
        "automation",
        "storage",
        "analytics",
        "other",
      ],
      integration_connection_status: [
        "not_connected",
        "pending",
        "connected",
        "error",
        "disabled",
        "expired",
      ],
      integration_event_type: [
        "connection_created",
        "connection_connected",
        "connection_error",
        "connection_disabled",
        "sync_started",
        "sync_completed",
        "sync_failed",
        "webhook_received",
        "webhook_processed",
      ],
      integration_provider: [
        "gohighlevel",
        "stripe",
        "square",
        "google_calendar",
        "microsoft_outlook",
        "google_workspace",
        "microsoft_365",
        "resend",
        "sendgrid",
        "twilio",
        "hubspot",
        "salesforce",
        "quickbooks",
        "zapier",
        "make",
        "custom_webhook",
        "other",
      ],
      integration_sync_direction: ["inbound", "outbound", "bidirectional"],
      integration_sync_status: [
        "pending",
        "running",
        "success",
        "failed",
        "partial",
      ],
      integration_webhook_status: [
        "received",
        "processing",
        "processed",
        "failed",
        "ignored",
      ],
      invoice_status: [
        "draft",
        "sent",
        "paid",
        "partially_paid",
        "overdue",
        "cancelled",
        "refunded",
      ],
      job_application_status: [
        "new",
        "reviewing",
        "interview",
        "offered",
        "hired",
        "rejected",
      ],
      launch_status: [
        "not_started",
        "in_progress",
        "blocked",
        "complete",
        "not_applicable",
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
        "agreement_sent",
        "agreement_accepted",
        "agreement_declined",
        "invoice_sent",
        "invoice_paid",
        "invoice_overdue",
        "payment_recorded",
        "demand_signal_priority",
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
      payment_status: ["pending", "paid", "failed", "refunded", "cancelled"],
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
      relationship_model: [
        "build_transfer",
        "build_relationship",
        "not_applicable",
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
      subscription_status: [
        "active",
        "past_due",
        "cancelled",
        "paused",
        "trialing",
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
        "agreement_created",
        "agreement_sent",
        "agreement_accepted",
        "agreement_declined",
        "invoice_created",
        "invoice_sent",
        "invoice_paid",
        "payment_recorded",
        "organization_activated",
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
