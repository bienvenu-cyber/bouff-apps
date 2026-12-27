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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          contact: string
          created_at: string
          id: string
          processed_at: string | null
          reason: string | null
          source: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          id?: string
          processed_at?: string | null
          reason?: string | null
          source?: string
          status?: string
          user_id?: string | null
        }
        Update: {
          contact?: string
          created_at?: string
          id?: string
          processed_at?: string | null
          reason?: string | null
          source?: string
          status?: string
          user_id?: string | null
        }
        Relationships: []
      }
      app_boot_logs: {
        Row: {
          app: string
          build: string | null
          created_at: string
          device: string | null
          id: string
          message: string | null
          session_id: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          app: string
          build?: string | null
          created_at?: string
          device?: string | null
          id?: string
          message?: string | null
          session_id: string
          stage: string
        }
        Update: {
          app?: string
          build?: string | null
          created_at?: string
          device?: string | null
          id?: string
          message?: string | null
          session_id?: string
          stage?: string
        }
        Relationships: []
      }
      birthday_gifts: {
        Row: {
          created_at: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
          year: number
        }
        Update: {
          created_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      cart_activity: {
        Row: {
          first_item: string | null
          items: number
          reminded: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_item?: string | null
          items?: number
          reminded?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          first_item?: string | null
          items?: number
          reminded?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      cashier_closures: {
        Row: {
          cancelled_count: number
          cash_counted_fcfa: number
          cash_expected_fcfa: number
          cashier_id: string
          closed_at: string
          gap_fcfa: number
          id: string
          momo_total_fcfa: number
          note: string | null
          opening_cutoff: string | null
          orders_count: number
          period_start: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_count: number
          cash_counted_fcfa: number
          cash_expected_fcfa: number
          cashier_id: string
          closed_at?: string
          gap_fcfa: number
          id?: string
          momo_total_fcfa: number
          note?: string | null
          opening_cutoff?: string | null
          orders_count: number
          period_start: string
          restaurant_id: string
        }
        Update: {
          cancelled_count?: number
          cash_counted_fcfa?: number
          cash_expected_fcfa?: number
          cashier_id?: string
          closed_at?: string
          gap_fcfa?: number
          id?: string
          momo_total_fcfa?: number
          note?: string | null
          opening_cutoff?: string | null
          orders_count?: number
          period_start?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cashier_closures_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "cashiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cashier_closures_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      cashier_login_attempts: {
        Row: {
          cashier_id: string | null
          created_at: string
          id: number
          ok: boolean
        }
        ComputedFields: never
        Insert: {
          cashier_id?: string | null
          created_at?: string
          id?: number
          ok: boolean
        }
        Update: {
          cashier_id?: string | null
          created_at?: string
          id?: number
          ok?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cashier_login_attempts_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "cashiers"
            referencedColumns: ["id"]
          },
        ]
      }
      cashier_sessions: {
        Row: {
          cashier_id: string
          created_at: string
          expires_at: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          cashier_id: string
          created_at?: string
          expires_at: string
          token_hash: string
        }
        Update: {
          cashier_id?: string
          created_at?: string
          expires_at?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "cashier_sessions_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "cashiers"
            referencedColumns: ["id"]
          },
        ]
      }
      cashiers: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          pin_hash: string
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          is_active?: boolean
          pin_hash: string
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          pin_hash?: string
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cashiers_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          ends_at: string | null
          id: string
          is_active: boolean
          is_public: boolean
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_discount_fcfa: number | null
          max_uses: number | null
          max_uses_per_customer: number
          min_order_fcfa: number
          restaurant_id: string | null
          starts_at: string | null
          title: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          kind?: Database["public"]["Enums"]["coupon_kind"]
          max_discount_fcfa?: number | null
          max_uses?: number | null
          max_uses_per_customer?: number
          min_order_fcfa?: number
          restaurant_id?: string | null
          starts_at?: string | null
          title: string
          updated_at?: string
          value: number
        }
        Update: {
          code?: string
          created_at?: string
          ends_at?: string | null
          id?: string
          is_active?: boolean
          is_public?: boolean
          kind?: Database["public"]["Enums"]["coupon_kind"]
          max_discount_fcfa?: number | null
          max_uses?: number | null
          max_uses_per_customer?: number
          min_order_fcfa?: number
          restaurant_id?: string | null
          starts_at?: string | null
          title?: string
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "coupons_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          client_id: string
          created_at: string
          delivery_address: string
          details: string | null
          id: string
          label: string
          latitude: number | null
          longitude: number | null
          position: number
          selected: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          delivery_address?: string
          details?: string | null
          id?: string
          label?: string
          latitude?: number | null
          longitude?: number | null
          position?: number
          selected?: boolean
          user_id?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          delivery_address?: string
          details?: string | null
          id?: string
          label?: string
          latitude?: number | null
          longitude?: number | null
          position?: number
          selected?: boolean
          user_id?: string
        }
        Relationships: []
      }
      customer_birthdays: {
        Row: {
          created_at: string
          day: number
          month: number
          user_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day: number
          month: number
          user_id: string
          year?: number | null
        }
        Update: {
          created_at?: string
          day?: number
          month?: number
          user_id?: string
          year?: number | null
        }
        Relationships: []
      }
      daily_reports: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          report_date: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          report_date: string
          restaurant_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          report_date?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_reports_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          city_id: string
          created_at: string
          fee_fcfa: number
          id: string
          is_active: boolean
          name: string
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id: string
          created_at?: string
          fee_fcfa?: number
          id?: string
          is_active?: boolean
          name: string
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          city_id?: string
          created_at?: string
          fee_fcfa?: number
          id?: string
          is_active?: boolean
          name?: string
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_zones_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      escale_countries: {
        Row: {
          country: string
          created_at: string
          description: string | null
          dish: string
          flag: string
          id: string
          image_url: string | null
          is_active: boolean
          is_african: boolean
          kitchen_base: string | null
          restaurant_id: string
          solo_price_fcfa: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country: string
          created_at?: string
          description?: string | null
          dish: string
          flag?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_african?: boolean
          kitchen_base?: string | null
          restaurant_id: string
          solo_price_fcfa?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          country?: string
          created_at?: string
          description?: string | null
          dish?: string
          flag?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_african?: boolean
          kitchen_base?: string | null
          restaurant_id?: string
          solo_price_fcfa?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escale_countries_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      escales: {
        Row: {
          country_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          ends_on: string
          id: string
          needs_approval: boolean
          restaurant_id: string
          starts_on: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          country_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          ends_on: string
          id?: string
          needs_approval?: boolean
          restaurant_id: string
          starts_on: string
          status?: string
          updated_at?: string
        }
        Update: {
          country_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          ends_on?: string
          id?: string
          needs_approval?: boolean
          restaurant_id?: string
          starts_on?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escales_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "escale_countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escales_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_fcfa: number
          author_id: string | null
          author_name: string | null
          cancelled_at: string | null
          cancelled_by_name: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          local_day: string
          paid_from: string
          restaurant_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          amount_fcfa: number
          author_id?: string | null
          author_name?: string | null
          cancelled_at?: string | null
          cancelled_by_name?: string | null
          category: string
          created_at?: string
          description?: string | null
          id?: string
          local_day?: string
          paid_from: string
          restaurant_id: string
          source?: string
        }
        Update: {
          amount_fcfa?: number
          author_id?: string | null
          author_name?: string | null
          cancelled_at?: string | null
          cancelled_by_name?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          local_day?: string
          paid_from?: string
          restaurant_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          menu_item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          menu_item_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          menu_item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      hygiene_checks: {
        Row: {
          all_ok: boolean
          author_id: string | null
          author_name: string | null
          created_at: string
          freezer_temp: number | null
          fridge_temp: number | null
          id: string
          items: NonNullable<Json>
          local_day: string
          moment: string
          note: string | null
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_ok?: boolean
          author_id?: string | null
          author_name?: string | null
          created_at?: string
          freezer_temp?: number | null
          fridge_temp?: number | null
          id?: string
          items?: NonNullable<Json>
          local_day?: string
          moment: string
          note?: string | null
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          all_ok?: boolean
          author_id?: string | null
          author_name?: string | null
          created_at?: string
          freezer_temp?: number | null
          fridge_temp?: number | null
          id?: string
          items?: NonNullable<Json>
          local_day?: string
          moment?: string
          note?: string | null
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hygiene_checks_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      item_variants: {
        Row: {
          addon_ids: string[]
          created_at: string
          id: string
          is_available: boolean
          is_default: boolean
          kind: Database["public"]["Enums"]["variant_kind"]
          menu_item_id: string
          name: string
          out_of_stock_at: string | null
          price_fcfa: number
          promo_ends_at: string | null
          promo_price_fcfa: number | null
          sort_order: number
          updated_at: string
          effective_variant_price: number | null
        }
        ComputedFields: "effective_variant_price"
        Insert: {
          addon_ids?: string[]
          created_at?: string
          id?: string
          is_available?: boolean
          is_default?: boolean
          kind?: Database["public"]["Enums"]["variant_kind"]
          menu_item_id: string
          name: string
          out_of_stock_at?: string | null
          price_fcfa: number
          promo_ends_at?: string | null
          promo_price_fcfa?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          addon_ids?: string[]
          created_at?: string
          id?: string
          is_available?: boolean
          is_default?: boolean
          kind?: Database["public"]["Enums"]["variant_kind"]
          menu_item_id?: string
          name?: string
          out_of_stock_at?: string | null
          price_fcfa?: number
          promo_ends_at?: string | null
          promo_price_fcfa?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "item_variants_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_push_log: {
        Row: {
          capped: boolean
          id: string
          kind: string
          local_day: string
          opened_at: string | null
          ref: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          capped?: boolean
          id?: string
          kind: string
          local_day: string
          opened_at?: string | null
          ref: string
          sent_at?: string
          user_id: string
        }
        Update: {
          capped?: boolean
          id?: string
          kind?: string
          local_day?: string
          opened_at?: string | null
          ref?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          available_weekday: number | null
          base_price_fcfa: number
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          menu_combo_label: string | null
          menu_combo_rank: number | null
          name: string
          offer_label: string | null
          out_of_stock_at: string | null
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_weekday?: number | null
          base_price_fcfa: number
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          menu_combo_label?: string | null
          menu_combo_rank?: number | null
          name: string
          offer_label?: string | null
          out_of_stock_at?: string | null
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          available_weekday?: number | null
          base_price_fcfa?: number
          category_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          menu_combo_label?: string | null
          menu_combo_rank?: number | null
          name?: string
          offer_label?: string | null
          out_of_stock_at?: string | null
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_outbox: {
        Row: {
          attempts: number
          audience: string
          channel: string
          created_at: string
          event: string
          id: string
          last_error: string | null
          order_id: string | null
          payload: NonNullable<Json>
          recipient: string | null
          restaurant_id: string | null
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          audience: string
          channel: string
          created_at?: string
          event: string
          id?: string
          last_error?: string | null
          order_id?: string | null
          payload?: NonNullable<Json>
          recipient?: string | null
          restaurant_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          audience?: string
          channel?: string
          created_at?: string
          event?: string
          id?: string
          last_error?: string | null
          order_id?: string | null
          payload?: NonNullable<Json>
          recipient?: string | null
          restaurant_id?: string | null
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_outbox_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          order_id: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      ops_alert_log: {
        Row: {
          created_at: string
          key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
        }
        Update: {
          created_at?: string
          key?: string
        }
        Relationships: []
      }
      option_groups: {
        Row: {
          applies_to_kind: Database["public"]["Enums"]["variant_kind"] | null
          created_at: string
          id: string
          max_select: number
          menu_item_id: string
          min_select: number
          name: string
          sort_order: number
          source_addon_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applies_to_kind?: Database["public"]["Enums"]["variant_kind"] | null
          created_at?: string
          id?: string
          max_select?: number
          menu_item_id: string
          min_select?: number
          name: string
          sort_order?: number
          source_addon_id?: string | null
          updated_at?: string
        }
        Update: {
          applies_to_kind?: Database["public"]["Enums"]["variant_kind"] | null
          created_at?: string
          id?: string
          max_select?: number
          menu_item_id?: string
          min_select?: number
          name?: string
          sort_order?: number
          source_addon_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "option_groups_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "option_groups_source_addon_id_fkey"
            columns: ["source_addon_id"]
            isOneToOne: false
            referencedRelation: "restaurant_addons"
            referencedColumns: ["id"]
          },
        ]
      }
      options: {
        Row: {
          created_at: string
          group_id: string
          id: string
          is_available: boolean
          name: string
          price_delta_fcfa: number
          sort_order: number
          source_option_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          is_available?: boolean
          name: string
          price_delta_fcfa?: number
          sort_order?: number
          source_option_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          is_available?: boolean
          name?: string
          price_delta_fcfa?: number
          sort_order?: number
          source_option_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "option_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "options_source_option_id_fkey"
            columns: ["source_option_id"]
            isOneToOne: false
            referencedRelation: "restaurant_options"
            referencedColumns: ["id"]
          },
        ]
      }
      order_edits: {
        Row: {
          author_name: string | null
          cashier_id: string | null
          created_at: string
          extra_received_fcfa: number | null
          id: string
          new_items: NonNullable<Json>
          new_total_fcfa: number
          old_items: NonNullable<Json>
          old_total_fcfa: number
          order_id: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          cashier_id?: string | null
          created_at?: string
          extra_received_fcfa?: number | null
          id?: string
          new_items: NonNullable<Json>
          new_total_fcfa: number
          old_items: NonNullable<Json>
          old_total_fcfa: number
          order_id: string
          restaurant_id: string
        }
        Update: {
          author_name?: string | null
          cashier_id?: string | null
          created_at?: string
          extra_received_fcfa?: number | null
          id?: string
          new_items?: NonNullable<Json>
          new_total_fcfa?: number
          old_items?: NonNullable<Json>
          old_total_fcfa?: number
          order_id?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_edits_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "cashiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_edits_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_edits_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item_options: {
        Row: {
          created_at: string
          id: string
          name: string
          option_id: string | null
          order_item_id: string
          price_delta_fcfa: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          option_id?: string | null
          order_item_id: string
          price_delta_fcfa?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          option_id?: string | null
          order_item_id?: string
          price_delta_fcfa?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_item_options_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_options_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          item_name: string
          line_total_fcfa: number
          menu_item_id: string | null
          note: string | null
          order_id: string
          quantity: number
          unit_price_fcfa: number
          variant_id: string | null
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_name: string
          line_total_fcfa: number
          menu_item_id?: string | null
          note?: string | null
          order_id: string
          quantity?: number
          unit_price_fcfa: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          item_name?: string
          line_total_fcfa?: number
          menu_item_id?: string | null
          note?: string | null
          order_id?: string
          quantity?: number
          unit_price_fcfa?: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "item_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          order_id: string
          sender_name: string
          sender_role: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          order_id: string
          sender_name: string
          sender_role: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          order_id?: string
          sender_name?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_reviews: {
        Row: {
          comment: string | null
          created_at: string
          customer_name: string | null
          id: string
          order_id: string
          rating: number
          restaurant_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          order_id: string
          rating: number
          restaurant_id: string
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          customer_name?: string | null
          id?: string
          order_id?: string
          rating?: number
          restaurant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          auto_closed_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by_cashier_id: string | null
          cash_received_fcfa: number | null
          cashier_id: string | null
          closure_id: string | null
          commission_fcfa: number
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          customer_id: string | null
          customer_issue_at: string | null
          customer_issue_seen_at: string | null
          customer_issue_text: string | null
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee_fcfa: number
          delivery_lat: number | null
          delivery_lng: number | null
          delivery_mode: string
          delivery_zone_id: string | null
          dine_in: boolean
          discount_fcfa: number
          edited_at: string | null
          estimated_ready_at: string | null
          free_delivery_used: boolean
          id: string
          items_total_fcfa: number
          note: string | null
          order_number: string
          order_type: Database["public"]["Enums"]["order_type"]
          paid_at: string | null
          payment_deadline: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          ready_at: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          source: string
          status: Database["public"]["Enums"]["order_status"]
          table_label: string | null
          tip_fcfa: number
          total_fcfa: number
          updated_at: string
          wallet_used_fcfa: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          auto_closed_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by_cashier_id?: string | null
          cash_received_fcfa?: number | null
          cashier_id?: string | null
          closure_id?: string | null
          commission_fcfa?: number
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          customer_id?: string | null
          customer_issue_at?: string | null
          customer_issue_seen_at?: string | null
          customer_issue_text?: string | null
          customer_name: string
          customer_phone: string
          delivered_at?: string | null
          delivery_address?: string | null
          delivery_fee_fcfa?: number
          delivery_lat?: number | null
          delivery_lng?: number | null
          delivery_mode?: string
          delivery_zone_id?: string | null
          dine_in?: boolean
          discount_fcfa?: number
          edited_at?: string | null
          estimated_ready_at?: string | null
          free_delivery_used?: boolean
          id?: string
          items_total_fcfa?: number
          note?: string | null
          order_number?: string
          order_type?: Database["public"]["Enums"]["order_type"]
          paid_at?: string | null
          payment_deadline?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          picked_up_at?: string | null
          ready_at?: string | null
          restaurant_id: string
          rider_id?: string | null
          scheduled_for?: string | null
          source?: string
          status?: Database["public"]["Enums"]["order_status"]
          table_label?: string | null
          tip_fcfa?: number
          total_fcfa?: number
          updated_at?: string
          wallet_used_fcfa?: number
        }
        Update: {
          accepted_at?: string | null
          auto_closed_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by_cashier_id?: string | null
          cash_received_fcfa?: number | null
          cashier_id?: string | null
          closure_id?: string | null
          commission_fcfa?: number
          coupon_code?: string | null
          coupon_id?: string | null
          created_at?: string
          customer_id?: string | null
          customer_issue_at?: string | null
          customer_issue_seen_at?: string | null
          customer_issue_text?: string | null
          customer_name?: string
          customer_phone?: string
          delivered_at?: string | null
          delivery_address?: string | null
          delivery_fee_fcfa?: number
          delivery_lat?: number | null
          delivery_lng?: number | null
          delivery_mode?: string
          delivery_zone_id?: string | null
          dine_in?: boolean
          discount_fcfa?: number
          edited_at?: string | null
          estimated_ready_at?: string | null
          free_delivery_used?: boolean
          id?: string
          items_total_fcfa?: number
          note?: string | null
          order_number?: string
          order_type?: Database["public"]["Enums"]["order_type"]
          paid_at?: string | null
          payment_deadline?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          picked_up_at?: string | null
          ready_at?: string | null
          restaurant_id?: string
          rider_id?: string | null
          scheduled_for?: string | null
          source?: string
          status?: Database["public"]["Enums"]["order_status"]
          table_label?: string | null
          tip_fcfa?: number
          total_fcfa?: number
          updated_at?: string
          wallet_used_fcfa?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_cancelled_by_cashier_id_fkey"
            columns: ["cancelled_by_cashier_id"]
            isOneToOne: false
            referencedRelation: "cashiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "cashiers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_closure_id_fkey"
            columns: ["closure_id"]
            isOneToOne: false
            referencedRelation: "cashier_closures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_delivery_zone_id_fkey"
            columns: ["delivery_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      passport_stamps: {
        Row: {
          country_id: string
          created_at: string
          escale_id: string | null
          order_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          country_id: string
          created_at?: string
          escale_id?: string | null
          order_id?: string | null
          user_id: string
        }
        Update: {
          country_id?: string
          created_at?: string
          escale_id?: string | null
          order_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "passport_stamps_country_id_fkey"
            columns: ["country_id"]
            isOneToOne: false
            referencedRelation: "escale_countries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passport_stamps_escale_id_fkey"
            columns: ["escale_id"]
            isOneToOne: false
            referencedRelation: "escales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "passport_stamps_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_fcfa: number
          confirmed_at: string | null
          created_at: string
          currency: string
          failure_reason: string | null
          id: string
          last_checked_at: string | null
          method: string | null
          needs_review: boolean
          network: string | null
          order_id: string
          payment_url: string | null
          phone: string
          provider: string
          provider_correspondent: string | null
          provider_expires_at: string | null
          provider_ref: string | null
          raw: Json | null
          return_to: string | null
          review_reason: string | null
          reviewed_at: string | null
          status: string
          updated_at: string
          web_origin: string | null
          feexpay_payment_json: Json | null
        }
        ComputedFields: "feexpay_payment_json"
        Insert: {
          amount_fcfa: number
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          last_checked_at?: string | null
          method?: string | null
          needs_review?: boolean
          network?: string | null
          order_id: string
          payment_url?: string | null
          phone: string
          provider?: string
          provider_correspondent?: string | null
          provider_expires_at?: string | null
          provider_ref?: string | null
          raw?: Json | null
          return_to?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          status?: string
          updated_at?: string
          web_origin?: string | null
        }
        Update: {
          amount_fcfa?: number
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          last_checked_at?: string | null
          method?: string | null
          needs_review?: boolean
          network?: string | null
          order_id?: string
          payment_url?: string | null
          phone?: string
          provider?: string
          provider_correspondent?: string | null
          provider_expires_at?: string | null
          provider_ref?: string | null
          raw?: Json | null
          return_to?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          status?: string
          updated_at?: string
          web_origin?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          offers: boolean
          order_updates: boolean
          platform: string | null
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          offers?: boolean
          order_updates?: boolean
          platform?: string | null
          token: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          offers?: boolean
          order_updates?: boolean
          platform?: string | null
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code: string
          created_at: string
          id: string
          referee_id: string
          referrer_id: string
          restaurant_id: string
          rewarded_at: string | null
          rewarded_order_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          referee_id: string
          referrer_id: string
          restaurant_id: string
          rewarded_at?: string | null
          rewarded_order_id?: string | null
          status?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          referee_id?: string
          referrer_id?: string
          restaurant_id?: string
          rewarded_at?: string | null
          rewarded_order_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_rewarded_order_id_fkey"
            columns: ["rewarded_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_addons: {
        Row: {
          created_at: string
          description: string | null
          id: string
          max_select: number
          min_select: number
          option_ids: string[]
          restaurant_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          max_select?: number
          min_select?: number
          option_ids?: string[]
          restaurant_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          max_select?: number
          min_select?: number
          option_ids?: string[]
          restaurant_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_addons_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_options: {
        Row: {
          created_at: string
          description: string | null
          id: string
          price_fcfa: number
          restaurant_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          price_fcfa?: number
          restaurant_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          price_fcfa?: number
          restaurant_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_options_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          accepts_delivery: boolean
          accepts_takeaway: boolean
          address: string | null
          brand_color: string
          city: string
          closes_at: string | null
          commission_rate: number
          cover_url: string | null
          created_at: string
          delivery_mode: string
          description: string | null
          escale_menu_item_id: string | null
          escale_per_month: number
          google_review_url: string | null
          id: string
          is_active: boolean
          is_temporarily_closed: boolean
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          max_active_orders_per_phone: number
          max_orders_per_phone_hour: number
          min_order_fcfa: number
          name: string
          opens_at: string | null
          phone: string | null
          slug: string
          tagline: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          accepts_delivery?: boolean
          accepts_takeaway?: boolean
          address?: string | null
          brand_color?: string
          city?: string
          closes_at?: string | null
          commission_rate?: number
          cover_url?: string | null
          created_at?: string
          delivery_mode?: string
          description?: string | null
          escale_menu_item_id?: string | null
          escale_per_month?: number
          google_review_url?: string | null
          id?: string
          is_active?: boolean
          is_temporarily_closed?: boolean
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          max_active_orders_per_phone?: number
          max_orders_per_phone_hour?: number
          min_order_fcfa?: number
          name: string
          opens_at?: string | null
          phone?: string | null
          slug: string
          tagline?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Update: {
          accepts_delivery?: boolean
          accepts_takeaway?: boolean
          address?: string | null
          brand_color?: string
          city?: string
          closes_at?: string | null
          commission_rate?: number
          cover_url?: string | null
          created_at?: string
          delivery_mode?: string
          description?: string | null
          escale_menu_item_id?: string | null
          escale_per_month?: number
          google_review_url?: string | null
          id?: string
          is_active?: boolean
          is_temporarily_closed?: boolean
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          max_active_orders_per_phone?: number
          max_orders_per_phone_hour?: number
          min_order_fcfa?: number
          name?: string
          opens_at?: string | null
          phone?: string | null
          slug?: string
          tagline?: string | null
          updated_at?: string
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_escale_menu_item_id_fkey"
            columns: ["escale_menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_ledger: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          kind: string
          note: string | null
          order_id: string | null
          reason: string
          restaurant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          note?: string | null
          order_id?: string | null
          reason: string
          restaurant_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          note?: string | null
          order_id?: string | null
          reason?: string
          restaurant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_ledger_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_ledger_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_locations: {
        Row: {
          accuracy: number | null
          heading: number | null
          latitude: number
          longitude: number
          recorded_at: string
          rider_id: string
          speed: number | null
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          heading?: number | null
          latitude: number
          longitude: number
          recorded_at?: string
          rider_id: string
          speed?: number | null
        }
        Update: {
          accuracy?: number | null
          heading?: number | null
          latitude?: number
          longitude?: number
          recorded_at?: string
          rider_id?: string
          speed?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "rider_locations_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: true
            referencedRelation: "riders"
            referencedColumns: ["id"]
          },
        ]
      }
      riders: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          is_platform_fleet: boolean
          phone: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["rider_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          is_active?: boolean
          is_platform_fleet?: boolean
          phone?: string | null
          restaurant_id: string
          status?: Database["public"]["Enums"]["rider_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          is_platform_fleet?: boolean
          phone?: string | null
          restaurant_id?: string
          status?: Database["public"]["Enums"]["rider_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "riders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_count_lines: {
        Row: {
          count_id: string
          counted: number
          expected: number
          gap: number
          gap_value_fcfa: number
          id: string
          product_id: string
          product_name: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          count_id: string
          counted: number
          expected: number
          gap: number
          gap_value_fcfa?: number
          id?: string
          product_id: string
          product_name: string
          unit: string
        }
        Update: {
          count_id?: string
          counted?: number
          expected?: number
          gap?: number
          gap_value_fcfa?: number
          id?: string
          product_id?: string
          product_name?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_count_lines_count_id_fkey"
            columns: ["count_id"]
            isOneToOne: false
            referencedRelation: "stock_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_count_lines_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "stock_products"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_counts: {
        Row: {
          author_id: string | null
          author_name: string | null
          created_at: string
          gap_value_fcfa: number
          id: string
          kind: string
          lines_count: number
          local_day: string
          note: string | null
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          created_at?: string
          gap_value_fcfa?: number
          id?: string
          kind: string
          lines_count?: number
          local_day?: string
          note?: string | null
          restaurant_id: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          created_at?: string
          gap_value_fcfa?: number
          id?: string
          kind?: string
          lines_count?: number
          local_day?: string
          note?: string | null
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_counts_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_import_20261223: {
        Row: {
          category: string
          payload: NonNullable<Json>
          source_key: string
          target_name: string
        }
        ComputedFields: never
        Insert: {
          category: string
          payload: NonNullable<Json>
          source_key: string
          target_name: string
        }
        Update: {
          category?: string
          payload?: NonNullable<Json>
          source_key?: string
          target_name?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          author_id: string | null
          author_name: string | null
          cancelled_at: string | null
          cancels_id: string | null
          count_id: string | null
          created_at: string
          expense_id: string | null
          id: string
          kind: string
          local_day: string
          note: string | null
          order_id: string | null
          product_id: string
          qty_after: number
          qty_delta: number
          reason: string | null
          restaurant_id: string
          supplier: string | null
          value_fcfa: number
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          cancelled_at?: string | null
          cancels_id?: string | null
          count_id?: string | null
          created_at?: string
          expense_id?: string | null
          id?: string
          kind: string
          local_day?: string
          note?: string | null
          order_id?: string | null
          product_id: string
          qty_after: number
          qty_delta: number
          reason?: string | null
          restaurant_id: string
          supplier?: string | null
          value_fcfa?: number
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          cancelled_at?: string | null
          cancels_id?: string | null
          count_id?: string | null
          created_at?: string
          expense_id?: string | null
          id?: string
          kind?: string
          local_day?: string
          note?: string | null
          order_id?: string | null
          product_id?: string
          qty_after?: number
          qty_delta?: number
          reason?: string | null
          restaurant_id?: string
          supplier?: string | null
          value_fcfa?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_cancels_id_fkey"
            columns: ["cancels_id"]
            isOneToOne: false
            referencedRelation: "stock_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_count_id_fkey"
            columns: ["count_id"]
            isOneToOne: false
            referencedRelation: "stock_counts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "expenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "stock_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_products: {
        Row: {
          category: string
          count_daily: boolean
          created_at: string
          id: string
          is_active: boolean
          min_qty: number
          name: string
          qty: number
          restaurant_id: string
          sort_order: number
          supplier: string | null
          unit: string
          unit_cost_fcfa: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          count_daily?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          min_qty?: number
          name: string
          qty?: number
          restaurant_id: string
          sort_order?: number
          supplier?: string | null
          unit?: string
          unit_cost_fcfa?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          count_daily?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          min_qty?: number
          name?: string
          qty?: number
          restaurant_id?: string
          sort_order?: number
          supplier?: string | null
          unit?: string
          unit_cost_fcfa?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_products_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_recipes: {
        Row: {
          created_at: string
          id: string
          menu_item_id: string | null
          option_name: string | null
          product_id: string
          qty: number
          restaurant_id: string
          variant_kinds: Database["public"]["Enums"]["variant_kind"][] | null
          variant_quantities: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          menu_item_id?: string | null
          option_name?: string | null
          product_id: string
          qty: number
          restaurant_id: string
          variant_kinds?: Database["public"]["Enums"]["variant_kind"][] | null
          variant_quantities?: Json | null
        }
        Update: {
          created_at?: string
          id?: string
          menu_item_id?: string | null
          option_name?: string | null
          product_id?: string
          qty?: number
          restaurant_id?: string
          variant_kinds?: Database["public"]["Enums"]["variant_kind"][] | null
          variant_quantities?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_recipes_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_recipes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "stock_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_recipes_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          restaurant_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          restaurant_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          restaurant_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_order: {
        Args: { p_minutes?: number; p_order_id: string }
        Returns: {
          accepted_at: string | null
          auto_closed_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by_cashier_id: string | null
          cash_received_fcfa: number | null
          cashier_id: string | null
          closure_id: string | null
          commission_fcfa: number
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          customer_id: string | null
          customer_issue_at: string | null
          customer_issue_seen_at: string | null
          customer_issue_text: string | null
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee_fcfa: number
          delivery_lat: number | null
          delivery_lng: number | null
          delivery_mode: string
          delivery_zone_id: string | null
          dine_in: boolean
          discount_fcfa: number
          edited_at: string | null
          estimated_ready_at: string | null
          free_delivery_used: boolean
          id: string
          items_total_fcfa: number
          note: string | null
          order_number: string
          order_type: Database["public"]["Enums"]["order_type"]
          paid_at: string | null
          payment_deadline: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          ready_at: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          source: string
          status: Database["public"]["Enums"]["order_status"]
          table_label: string | null
          tip_fcfa: number
          total_fcfa: number
          updated_at: string
          wallet_used_fcfa: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_assign_staff: {
        Args: {
          p_full_name?: string
          p_phone?: string
          p_restaurant_id: string
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: Json
      }
      admin_customer_rewards: { Args: { p_user: string }; Returns: Json }
      admin_daily_reports: {
        Args: { p_limit?: number; p_restaurant_id: string }
        Returns: {
          data: Json
          report_date: string
        }[]
      }
      admin_dashboard_counts: {
        Args: { p_from?: string; p_restaurant_id?: string; p_to?: string }
        Returns: Json
      }
      admin_escale_decide: {
        Args: { p_action: string; p_escale_id: string }
        Returns: {
          country_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          ends_on: string
          id: string
          needs_approval: boolean
          restaurant_id: string
          starts_on: string
          status: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "escales"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_find_user: { Args: { p_email: string }; Returns: string }
      admin_grant_reward: {
        Args: {
          p_amount: number
          p_kind: string
          p_note?: string
          p_reason?: string
          p_user: string
        }
        Returns: Json
      }
      admin_list_cashiers: { Args: { p_restaurant_id?: string }; Returns: Json }
      admin_list_customers: {
        Args: { p_limit?: number; p_offset?: number; p_search?: string }
        Returns: Json
      }
      admin_list_reviews: {
        Args: { p_limit?: number; p_restaurant_id?: string }
        Returns: Json
      }
      admin_list_staff: {
        Args: { p_restaurant_id?: string }
        Returns: {
          created_at: string
          email: string
          full_name: string
          phone: string
          restaurant_id: string
          restaurant_name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      admin_my_access: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_open_payments_token_window: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      admin_order_breakdown: {
        Args: { p_from?: string; p_restaurant_id: string; p_to?: string }
        Returns: {
          fees: number
          is_cash: boolean
          order_type: string
          orders: number
          sales: number
        }[]
      }
      admin_order_receipts: { Args: { p_order_ids: string[] }; Returns: Json }
      admin_push_promo: { Args: { p_variant_id: string }; Returns: number }
      admin_push_stats: { Args: { p_days?: number }; Returns: Json }
      admin_remove_staff: {
        Args: {
          p_restaurant_id: string
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_id: string
        }
        Returns: undefined
      }
      admin_save_cashier: {
        Args: {
          p_full_name: string
          p_id: string
          p_pin?: string
          p_restaurant_id?: string
        }
        Returns: string
      }
      admin_save_food: { Args: { p: Json }; Returns: string }
      admin_set_cashier_active: {
        Args: { p_active: boolean; p_id: string }
        Returns: undefined
      }
      admin_set_variant_promo: {
        Args: { p_ends_at: string; p_promo_price: number; p_variant_id: string }
        Returns: {
          addon_ids: string[]
          created_at: string
          id: string
          is_available: boolean
          is_default: boolean
          kind: Database["public"]["Enums"]["variant_kind"]
          menu_item_id: string
          name: string
          out_of_stock_at: string | null
          price_fcfa: number
          promo_ends_at: string | null
          promo_price_fcfa: number | null
          sort_order: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "item_variants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      admin_stats: {
        Args: { p_from: string; p_restaurant_id: string; p_to: string }
        Returns: Json
      }
      admin_sync_library: {
        Args: { p_restaurant_id: string }
        Returns: undefined
      }
      admin_till_status: { Args: { p_restaurant_id: string }; Returns: Json }
      advance_order_status: {
        Args: {
          p_cancel_reason?: string
          p_order_id: string
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          accepted_at: string | null
          auto_closed_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by_cashier_id: string | null
          cash_received_fcfa: number | null
          cashier_id: string | null
          closure_id: string | null
          commission_fcfa: number
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          customer_id: string | null
          customer_issue_at: string | null
          customer_issue_seen_at: string | null
          customer_issue_text: string | null
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee_fcfa: number
          delivery_lat: number | null
          delivery_lng: number | null
          delivery_mode: string
          delivery_zone_id: string | null
          dine_in: boolean
          discount_fcfa: number
          edited_at: string | null
          estimated_ready_at: string | null
          free_delivery_used: boolean
          id: string
          items_total_fcfa: number
          note: string | null
          order_number: string
          order_type: Database["public"]["Enums"]["order_type"]
          paid_at: string | null
          payment_deadline: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          ready_at: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          source: string
          status: Database["public"]["Enums"]["order_status"]
          table_label: string | null
          tip_fcfa: number
          total_fcfa: number
          updated_at: string
          wallet_used_fcfa: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      apply_referral_code: { Args: { p_code: string }; Returns: Json }
      auto_ready_tick: { Args: Record<PropertyKey, never>; Returns: number }
      birthday_tick: { Args: Record<PropertyKey, never>; Returns: number }
      bouff_restaurant_id: { Args: Record<PropertyKey, never>; Returns: string }
      cancel_my_order: {
        Args: { p_order_number: string; p_phone?: string }
        Returns: Json
      }
      check_coupon: {
        Args: {
          p_code: string
          p_phone?: string
          p_restaurant: string
          p_subtotal: number
        }
        Returns: Json
      }
      check_referral_code: { Args: { p_code: string }; Returns: boolean }
      claim_notifications: {
        Args: { p_limit?: number; p_token: string }
        Returns: Json
      }
      claim_order: {
        Args: { p_order_id: string }
        Returns: {
          accepted_at: string | null
          auto_closed_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by_cashier_id: string | null
          cash_received_fcfa: number | null
          cashier_id: string | null
          closure_id: string | null
          commission_fcfa: number
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          customer_id: string | null
          customer_issue_at: string | null
          customer_issue_seen_at: string | null
          customer_issue_text: string | null
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee_fcfa: number
          delivery_lat: number | null
          delivery_lng: number | null
          delivery_mode: string
          delivery_zone_id: string | null
          dine_in: boolean
          discount_fcfa: number
          edited_at: string | null
          estimated_ready_at: string | null
          free_delivery_used: boolean
          id: string
          items_total_fcfa: number
          note: string | null
          order_number: string
          order_type: Database["public"]["Enums"]["order_type"]
          paid_at: string | null
          payment_deadline: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          ready_at: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          source: string
          status: Database["public"]["Enums"]["order_status"]
          table_label: string | null
          tip_fcfa: number
          total_fcfa: number
          updated_at: string
          wallet_used_fcfa: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      confirm_my_order_received: {
        Args: { p_order_number: string; p_phone?: string }
        Returns: Json
      }
      counter_cancel_order: {
        Args: { p_order_id: string; p_reason: string; p_token: string }
        Returns: Json
      }
      counter_cashiers: { Args: { p_slug?: string }; Returns: Json }
      counter_close_day: {
        Args: { p_cash_counted: number; p_note?: string; p_token: string }
        Returns: Json
      }
      counter_closure_owner_report: {
        Args: { p_closure_id: string; p_token: string }
        Returns: Json
      }
      counter_complete_order: {
        Args: { p_order_id: string; p_token: string }
        Returns: Json
      }
      counter_day_summary: { Args: { p_token: string }; Returns: Json }
      counter_login: {
        Args: { p_cashier_id: string; p_pin: string }
        Returns: Json
      }
      counter_logout: { Args: { p_token: string }; Returns: undefined }
      counter_order_receipt: {
        Args: { p_order_id: string; p_token: string }
        Returns: Json
      }
      counter_order_receipts: {
        Args: { p_order_ids: string[]; p_token: string }
        Returns: Json
      }
      counter_place_order: {
        Args: {
          p_cash_received?: number
          p_customer_name?: string
          p_customer_phone?: string
          p_dine_in: boolean
          p_items: Json
          p_note?: string
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_table_label?: string
          p_token: string
        }
        Returns: Json
      }
      counter_recent_orders: { Args: { p_token: string }; Returns: Json }
      counter_session: { Args: { p_token: string }; Returns: Json }
      counter_settle_orders: {
        Args: {
          p_cash_received?: number
          p_order_ids: string[]
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_token: string
        }
        Returns: Json
      }
      counter_till_close: {
        Args: {
          p_cash_counted: number
          p_momo: number
          p_note?: string
          p_token: string
        }
        Returns: Json
      }
      counter_till_close_reviewed: {
        Args: {
          p_cash_counted: number
          p_expected_cancelled: number
          p_expected_count: number
          p_expected_sales: number
          p_momo: number
          p_note?: string
          p_token: string
        }
        Returns: Json
      }
      counter_till_details: {
        Args: { p_offset?: number; p_token: string }
        Returns: Json
      }
      counter_till_summary: { Args: { p_token: string }; Returns: Json }
      counter_update_order: {
        Args: {
          p_dine_in: boolean
          p_extra_received?: number
          p_items: Json
          p_order_id: string
          p_table_label?: string
          p_token: string
        }
        Returns: Json
      }
      coupon_quote: {
        Args: {
          p_code: string
          p_exclude_order?: string
          p_phone?: string
          p_restaurant: string
          p_subtotal: number
        }
        Returns: Json
      }
      current_escale: { Args: { p_restaurant: string }; Returns: Json }
      customer_addresses_replace: {
        Args: { p_addresses: Json }
        Returns: number
      }
      daily_ops_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      daily_report_tick: { Args: Record<PropertyKey, never>; Returns: number }
      effective_variant_price: {
        Args: {
          v: Omit<
            Database["public"]["Tables"]["item_variants"]["Row"],
            Database["public"]["Tables"]["item_variants"]["ComputedFields"]
          >
        }
        Returns: number
      }
      email_exists: { Args: { p_email: string }; Returns: boolean }
      ensure_referral_code: { Args: { p_user: string }; Returns: string }
      escale_dates: {
        Args: { p_month: string; p_per_month: number }
        Returns: string[]
      }
      escale_tick: { Args: Record<PropertyKey, never>; Returns: undefined }
      expense_add: {
        Args: {
          p_amount: number
          p_category: string
          p_description?: string
          p_paid_from: string
          p_restaurant_id: string
        }
        Returns: {
          amount_fcfa: number
          author_id: string | null
          author_name: string | null
          cancelled_at: string | null
          cancelled_by_name: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          local_day: string
          paid_from: string
          restaurant_id: string
          source: string
        }
        SetofOptions: {
          from: "*"
          to: "expenses"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      expense_cancel: { Args: { p_expense_id: string }; Returns: undefined }
      expense_save: {
        Args: {
          p_amount: number
          p_category: string
          p_day?: string
          p_description?: string
          p_paid_from: string
          p_restaurant_id: string
        }
        Returns: {
          amount_fcfa: number
          author_id: string | null
          author_name: string | null
          cancelled_at: string | null
          cancelled_by_name: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          local_day: string
          paid_from: string
          restaurant_id: string
          source: string
        }
        SetofOptions: {
          from: "*"
          to: "expenses"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      external_delivery_tick: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      feexpay_alert_staff: {
        Args: {
          p_body: string
          p_order: Omit<
            Database["public"]["Tables"]["orders"]["Row"],
            Database["public"]["Tables"]["orders"]["ComputedFields"]
          >
          p_title: string
        }
        Returns: undefined
      }
      feexpay_apply_result: {
        Args: {
          p_amount?: number
          p_raw?: Json
          p_reason?: string
          p_reference: string
          p_status: string
        }
        Returns: Json
      }
      feexpay_expire_due: { Args: { p_grace?: string }; Returns: number }
      feexpay_order_state: {
        Args: { p_order_number: string; p_phone: string }
        Returns: Json
      }
      feexpay_payment_json: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["payments"]["Row"],
            Database["public"]["Tables"]["payments"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      feexpay_pending_to_check: {
        Args: { p_limit?: number }
        Returns: {
          reference: string
        }[]
      }
      feexpay_record_attempt: {
        Args: {
          p_amount: number
          p_expires_at: string
          p_method: string
          p_network: string
          p_order_id: string
          p_payment_url: string
          p_phone: string
          p_raw: Json
          p_reason: string
          p_reference: string
          p_return_to: string
          p_status: string
          p_web_origin: string
        }
        Returns: Json
      }
      feexpay_service: {
        Args: { p_args?: Json; p_op: string; p_token: string }
        Returns: Json
      }
      feexpay_touch: { Args: { p_reference: string }; Returns: undefined }
      hygiene_save: {
        Args: {
          p_freezer_temp: number
          p_fridge_temp: number
          p_items: Json
          p_moment: string
          p_note?: string
          p_restaurant_id: string
        }
        Returns: {
          all_ok: boolean
          author_id: string | null
          author_name: string | null
          created_at: string
          freezer_temp: number | null
          fridge_temp: number | null
          id: string
          items: NonNullable<Json>
          local_day: string
          moment: string
          note: string | null
          restaurant_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "hygiene_checks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_restaurant_open: {
        Args: { p_restaurant_id: string }
        Returns: boolean
      }
      is_time_in_hours: {
        Args: { p_at: string; p_restaurant_id: string }
        Returns: boolean
      }
      kitchen_open_advance: {
        Args: { p_minutes?: number; p_order_id: string; p_slug?: string }
        Returns: string
      }
      kitchen_open_issue_seen: {
        Args: { p_order_id: string; p_slug?: string }
        Returns: boolean
      }
      kitchen_open_issues: { Args: { p_slug?: string }; Returns: Json }
      kitchen_open_orders: {
        Args: {
          p_page?: number
          p_slug?: string
          p_source?: string
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: Json
      }
      kitchen_open_receipt: {
        Args: { p_order_id: string; p_slug?: string }
        Returns: Json
      }
      kitchen_open_refuse: {
        Args: { p_order_id: string; p_reason?: string; p_slug?: string }
        Returns: string
      }
      kitchen_open_till_status: { Args: { p_slug?: string }; Returns: Json }
      list_order_messages: {
        Args: { p_order: string; p_phone?: string }
        Returns: {
          body: string
          created_at: string
          id: string
          order_id: string
          sender_name: string
          sender_role: string
        }[]
        SetofOptions: {
          from: "*"
          to: "order_messages"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      mark_notification: {
        Args: {
          p_error?: string
          p_id: string
          p_status: string
          p_token: string
        }
        Returns: undefined
      }
      marketing_send: {
        Args: {
          p_body: string
          p_capped?: boolean
          p_data?: Json
          p_kind: string
          p_ref: string
          p_title: string
          p_user: string
        }
        Returns: boolean
      }
      marketing_tick: { Args: Record<PropertyKey, never>; Returns: number }
      my_birthday: { Args: Record<PropertyKey, never>; Returns: Json }
      my_passport: { Args: Record<PropertyKey, never>; Returns: Json }
      my_rewards: { Args: Record<PropertyKey, never>; Returns: Json }
      ops_tick: { Args: Record<PropertyKey, never>; Returns: number }
      order_rider_location: {
        Args: { p_order: string; p_phone?: string }
        Returns: Json
      }
      order_route: { Args: { p_order: string; p_phone: string }; Returns: Json }
      payment_order_lookup: {
        Args: { p_order_number: string; p_phone: string; p_token: string }
        Returns: Json
      }
      pickup_completion_tick: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      place_order: {
        Args: {
          p_coupon_code?: string
          p_customer_name: string
          p_customer_phone: string
          p_delivery_address?: string
          p_delivery_zone_id?: string
          p_items: Json
          p_note?: string
          p_order_type: Database["public"]["Enums"]["order_type"]
          p_pay_online?: boolean
          p_payment_method?: Database["public"]["Enums"]["payment_method"]
          p_restaurant_id: string
          p_scheduled_for?: string
          p_tip_fcfa?: number
          p_use_wallet?: boolean
        }
        Returns: Json
      }
      place_order_base: {
        Args: {
          p_coupon_code?: string
          p_customer_name: string
          p_customer_phone: string
          p_delivery_address?: string
          p_delivery_zone_id?: string
          p_items: Json
          p_note?: string
          p_order_type: Database["public"]["Enums"]["order_type"]
          p_payment_method?: Database["public"]["Enums"]["payment_method"]
          p_restaurant_id: string
        }
        Returns: Json
      }
      platform_stats: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
      points_catalog: { Args: Record<PropertyKey, never>; Returns: Json }
      popular_menu_items: {
        Args: { _limit?: number }
        Returns: {
          menu_item_id: string
          total_qty: number
        }[]
      }
      public_coupons: {
        Args: { p_restaurant: string }
        Returns: {
          code: string
          ends_at: string
          kind: Database["public"]["Enums"]["coupon_kind"]
          max_discount_fcfa: number
          min_order_fcfa: number
          title: string
          value: number
        }[]
      }
      push_users: {
        Args: {
          p_body: string
          p_data: Json
          p_title: string
          p_users: string[]
        }
        Returns: number
      }
      record_payment_intent: {
        Args: {
          p_amount: number
          p_correspondent?: string
          p_order_id: string
          p_phone: string
          p_provider?: string
          p_provider_ref: string
          p_token: string
        }
        Returns: string
      }
      redeem_points: { Args: { p_reward: string }; Returns: Json }
      register_push_token: {
        Args: { p_platform?: string; p_token: string }
        Returns: Json
      }
      register_service_token: {
        Args: { p_name: string; p_token: string }
        Returns: boolean
      }
      report_my_order_issue: {
        Args: { p_order_number: string; p_phone?: string; p_text?: string }
        Returns: Json
      }
      request_account_deletion: {
        Args: { p_contact: string; p_reason?: string }
        Returns: boolean
      }
      restaurant_rating: { Args: { p_restaurant_id: string }; Returns: Json }
      restaurant_stats: {
        Args: { p_from?: string; p_restaurant_id: string; p_to?: string }
        Returns: Json
      }
      reward_balance: {
        Args: { p_kind: string; p_restaurant: string; p_user: string }
        Returns: number
      }
      rewards_quote: {
        Args: {
          p_delivery_fee: number
          p_items_after_discount: number
          p_restaurant: string
          p_use_wallet?: boolean
        }
        Returns: Json
      }
      rider_advance_order: {
        Args: {
          p_order_id: string
          p_status: Database["public"]["Enums"]["order_status"]
        }
        Returns: {
          accepted_at: string | null
          auto_closed_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by_cashier_id: string | null
          cash_received_fcfa: number | null
          cashier_id: string | null
          closure_id: string | null
          commission_fcfa: number
          coupon_code: string | null
          coupon_id: string | null
          created_at: string
          customer_id: string | null
          customer_issue_at: string | null
          customer_issue_seen_at: string | null
          customer_issue_text: string | null
          customer_name: string
          customer_phone: string
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee_fcfa: number
          delivery_lat: number | null
          delivery_lng: number | null
          delivery_mode: string
          delivery_zone_id: string | null
          dine_in: boolean
          discount_fcfa: number
          edited_at: string | null
          estimated_ready_at: string | null
          free_delivery_used: boolean
          id: string
          items_total_fcfa: number
          note: string | null
          order_number: string
          order_type: Database["public"]["Enums"]["order_type"]
          paid_at: string | null
          payment_deadline: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          picked_up_at: string | null
          ready_at: string | null
          restaurant_id: string
          rider_id: string | null
          scheduled_for: string | null
          source: string
          status: Database["public"]["Enums"]["order_status"]
          table_label: string | null
          tip_fcfa: number
          total_fcfa: number
          updated_at: string
          wallet_used_fcfa: number
        }
        SetofOptions: {
          from: "*"
          to: "orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_order_message: {
        Args: { p_body: string; p_order: string; p_phone?: string }
        Returns: {
          body: string
          created_at: string
          id: string
          order_id: string
          sender_name: string
          sender_role: string
        }
        SetofOptions: {
          from: "*"
          to: "order_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_item_availability: {
        Args: { p_available: boolean; p_menu_item_id: string }
        Returns: {
          available_weekday: number | null
          base_price_fcfa: number
          category_id: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          menu_combo_label: string | null
          menu_combo_rank: number | null
          name: string
          offer_label: string | null
          out_of_stock_at: string | null
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "menu_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_my_birthday:
        | { Args: { p_day: number; p_month: number }; Returns: Json }
        | {
            Args: { p_day: number; p_month: number; p_year: number }
            Returns: Json
          }
      set_order_location: {
        Args: { p_lat: number; p_lng: number; p_order: string; p_phone: string }
        Returns: undefined
      }
      set_push_preferences: {
        Args: { p_offers: boolean; p_order_updates: boolean }
        Returns: Json
      }
      set_restaurant_closed: {
        Args: { p_closed: boolean; p_restaurant_id: string }
        Returns: {
          accepts_delivery: boolean
          accepts_takeaway: boolean
          address: string | null
          brand_color: string
          city: string
          closes_at: string | null
          commission_rate: number
          cover_url: string | null
          created_at: string
          delivery_mode: string
          description: string | null
          escale_menu_item_id: string | null
          escale_per_month: number
          google_review_url: string | null
          id: string
          is_active: boolean
          is_temporarily_closed: boolean
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          max_active_orders_per_phone: number
          max_orders_per_phone_hour: number
          min_order_fcfa: number
          name: string
          opens_at: string | null
          phone: string | null
          slug: string
          tagline: string | null
          updated_at: string
          whatsapp_number: string | null
        }
        SetofOptions: {
          from: "*"
          to: "restaurants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_rider_status: {
        Args: { p_status: Database["public"]["Enums"]["rider_status"] }
        Returns: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          is_platform_fleet: boolean
          phone: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["rider_status"]
          updated_at: string
          user_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "riders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_variant_availability: {
        Args: { p_available: boolean; p_variant_id: string }
        Returns: {
          addon_ids: string[]
          created_at: string
          id: string
          is_available: boolean
          is_default: boolean
          kind: Database["public"]["Enums"]["variant_kind"]
          menu_item_id: string
          name: string
          out_of_stock_at: string | null
          price_fcfa: number
          promo_ends_at: string | null
          promo_price_fcfa: number | null
          sort_order: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "item_variants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      staff_ids: {
        Args: {
          p_restaurant: string
          p_roles: Database["public"]["Enums"]["app_role"][]
        }
        Returns: string[]
      }
      stats_compute: {
        Args: { p_from: string; p_restaurant_id: string; p_to: string }
        Returns: Json
      }
      stock_cancel_movement: {
        Args: { p_movement_id: string }
        Returns: undefined
      }
      stock_day: {
        Args: { p_day?: string; p_restaurant_id: string }
        Returns: Json
      }
      stock_loss: {
        Args: {
          p_note?: string
          p_product_id: string
          p_qty: number
          p_reason: string
          p_restaurant_id: string
        }
        Returns: {
          author_id: string | null
          author_name: string | null
          cancelled_at: string | null
          cancels_id: string | null
          count_id: string | null
          created_at: string
          expense_id: string | null
          id: string
          kind: string
          local_day: string
          note: string | null
          order_id: string | null
          product_id: string
          qty_after: number
          qty_delta: number
          reason: string | null
          restaurant_id: string
          supplier: string | null
          value_fcfa: number
        }
        SetofOptions: {
          from: "*"
          to: "stock_movements"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      stock_period: {
        Args: { p_from: string; p_restaurant_id: string; p_to: string }
        Returns: Json
      }
      stock_purchase: {
        Args: {
          p_day?: string
          p_lines: Json
          p_note?: string
          p_paid_from?: string
          p_restaurant_id: string
          p_supplier?: string
        }
        Returns: Json
      }
      stock_receive: {
        Args: {
          p_lines: Json
          p_note?: string
          p_paid_from?: string
          p_restaurant_id: string
          p_supplier?: string
        }
        Returns: Json
      }
      stock_save_count: {
        Args: {
          p_kind: string
          p_lines: Json
          p_note?: string
          p_restaurant_id: string
        }
        Returns: Json
      }
      stock_save_product: {
        Args: { p_product: Json; p_restaurant_id: string }
        Returns: {
          category: string
          count_daily: boolean
          created_at: string
          id: string
          is_active: boolean
          min_qty: number
          name: string
          qty: number
          restaurant_id: string
          sort_order: number
          supplier: string | null
          unit: string
          unit_cost_fcfa: number | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "stock_products"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      submit_order_review: {
        Args: {
          p_comment?: string
          p_order_number: string
          p_phone: string
          p_rating: number
        }
        Returns: Json
      }
      table_place_order: {
        Args: {
          p_customer_phone?: string
          p_first_name: string
          p_items: Json
          p_note?: string
          p_slug?: string
          p_table_label?: string
        }
        Returns: Json
      }
      touch_cart: {
        Args: { p_first_item?: string; p_items: number }
        Returns: undefined
      }
      track_order: {
        Args: { p_order_number: string; p_phone: string }
        Returns: Json
      }
      track_push_open: { Args: { p_log: string }; Returns: undefined }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      update_payment_status: {
        Args: {
          p_failure_reason?: string
          p_provider_ref: string
          p_raw?: Json
          p_status: string
          p_token: string
        }
        Returns: undefined
      }
      update_rider_location: {
        Args: {
          p_accuracy?: number
          p_heading?: number
          p_latitude: number
          p_longitude: number
          p_speed?: number
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "client"
        | "kitchen"
        | "rider"
        | "restaurant_admin"
        | "super_admin"
      coupon_kind: "percent" | "fixed"
      order_status:
        | "awaiting_payment"
        | "received"
        | "in_kitchen"
        | "ready"
        | "on_the_way"
        | "delivered"
        | "cancelled"
      order_type: "takeaway" | "delivery"
      payment_method: "cash" | "mobile_money" | "card"
      rider_status: "offline" | "available" | "on_delivery"
      variant_kind: "solo" | "fries" | "combo" | "single"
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
      app_role: [
        "client",
        "kitchen",
        "rider",
        "restaurant_admin",
        "super_admin",
      ],
      coupon_kind: ["percent", "fixed"],
      order_status: [
        "awaiting_payment",
        "received",
        "in_kitchen",
        "ready",
        "on_the_way",
        "delivered",
        "cancelled",
      ],
      order_type: ["takeaway", "delivery"],
      payment_method: ["cash", "mobile_money", "card"],
      rider_status: ["offline", "available", "on_delivery"],
      variant_kind: ["solo", "fries", "combo", "single"],
    },
  },
} as const
