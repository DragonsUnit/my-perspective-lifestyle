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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ai_pricing_logs: {
        Row: {
          competitor_avg: number | null
          created_at: string
          current_price: number
          demand_score: number | null
          id: string
          reasoning: string | null
          service_id: string
          suggested_price: number
          was_applied: boolean
        }
        ComputedFields: never
        Insert: {
          competitor_avg?: number | null
          created_at?: string
          current_price: number
          demand_score?: number | null
          id?: string
          reasoning?: string | null
          service_id: string
          suggested_price: number
          was_applied?: boolean
        }
        Update: {
          competitor_avg?: number | null
          created_at?: string
          current_price?: number
          demand_score?: number | null
          id?: string
          reasoning?: string | null
          service_id?: string
          suggested_price?: number
          was_applied?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "ai_pricing_logs_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "business_services"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          adults: number
          cancellation_policy: Json | null
          children: number
          created_at: string
          currency: string
          customer_name: string | null
          customer_phone: string | null
          destination_image: string | null
          destination_name: string
          email: string
          extras: string[] | null
          id: string
          payment_intent_id: string | null
          payment_status: string
          return_date: string
          status: string
          stripe_session_id: string | null
          total_price: number
          travel_date: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          adults?: number
          cancellation_policy?: Json | null
          children?: number
          created_at?: string
          currency?: string
          customer_name?: string | null
          customer_phone?: string | null
          destination_image?: string | null
          destination_name: string
          email: string
          extras?: string[] | null
          id?: string
          payment_intent_id?: string | null
          payment_status?: string
          return_date: string
          status?: string
          stripe_session_id?: string | null
          total_price: number
          travel_date: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          adults?: number
          cancellation_policy?: Json | null
          children?: number
          created_at?: string
          currency?: string
          customer_name?: string | null
          customer_phone?: string | null
          destination_image?: string | null
          destination_name?: string
          email?: string
          extras?: string[] | null
          id?: string
          payment_intent_id?: string | null
          payment_status?: string
          return_date?: string
          status?: string
          stripe_session_id?: string | null
          total_price?: number
          travel_date?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      business_bookings: {
        Row: {
          adults: number
          booking_date: string
          booking_reference: string
          business_id: string
          cancellation_reason: string | null
          cancelled_at: string | null
          children: number
          commission_amount: number
          completed_at: string | null
          created_at: string
          currency: string
          customer_email: string
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          discount_amount: number
          end_date: string | null
          extras: Json | null
          extras_total: number
          guests: number
          id: string
          internal_notes: string | null
          net_amount: number
          payment_intent_id: string | null
          payment_status: string
          service_id: string | null
          special_requests: string | null
          status: Database["public"]["Enums"]["booking_status"]
          stripe_session_id: string | null
          subtotal: number
          time_slot: string | null
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          adults?: number
          booking_date: string
          booking_reference: string
          business_id: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          children?: number
          commission_amount?: number
          completed_at?: string | null
          created_at?: string
          currency?: string
          customer_email: string
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          discount_amount?: number
          end_date?: string | null
          extras?: Json | null
          extras_total?: number
          guests?: number
          id?: string
          internal_notes?: string | null
          net_amount: number
          payment_intent_id?: string | null
          payment_status?: string
          service_id?: string | null
          special_requests?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          stripe_session_id?: string | null
          subtotal: number
          time_slot?: string | null
          total_amount: number
          updated_at?: string
        }
        Update: {
          adults?: number
          booking_date?: string
          booking_reference?: string
          business_id?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          children?: number
          commission_amount?: number
          completed_at?: string | null
          created_at?: string
          currency?: string
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          discount_amount?: number
          end_date?: string | null
          extras?: Json | null
          extras_total?: number
          guests?: number
          id?: string
          internal_notes?: string | null
          net_amount?: number
          payment_intent_id?: string | null
          payment_status?: string
          service_id?: string | null
          special_requests?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          stripe_session_id?: string | null
          subtotal?: number
          time_slot?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_bookings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "business_services"
            referencedColumns: ["id"]
          },
        ]
      }
      business_messages: {
        Row: {
          attachments: Json | null
          booking_id: string | null
          business_id: string
          conversation_id: string
          created_at: string
          customer_id: string
          id: string
          is_read: boolean
          message: string
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          booking_id?: string | null
          business_id: string
          conversation_id: string
          created_at?: string
          customer_id: string
          id?: string
          is_read?: boolean
          message: string
          sender_type: string
        }
        Update: {
          attachments?: Json | null
          booking_id?: string | null
          business_id?: string
          conversation_id?: string
          created_at?: string
          customer_id?: string
          id?: string
          is_read?: boolean
          message?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "business_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_messages_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_notifications: {
        Row: {
          business_id: string
          created_at: string
          data: Json | null
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message: string
          title: string
          type: string
        }
        Update: {
          business_id?: string
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_notifications_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_payouts: {
        Row: {
          bookings_count: number
          business_id: string
          commission_amount: number
          created_at: string
          gross_revenue: number
          id: string
          net_amount: number
          notes: string | null
          payout_method: string | null
          payout_reference: string | null
          period_end: string
          period_start: string
          processed_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          bookings_count: number
          business_id: string
          commission_amount: number
          created_at?: string
          gross_revenue: number
          id?: string
          net_amount: number
          notes?: string | null
          payout_method?: string | null
          payout_reference?: string | null
          period_end: string
          period_start: string
          processed_at?: string | null
          status?: string
        }
        Update: {
          bookings_count?: number
          business_id?: string
          commission_amount?: number
          created_at?: string
          gross_revenue?: number
          id?: string
          net_amount?: number
          notes?: string | null
          payout_method?: string | null
          payout_reference?: string | null
          period_end?: string
          period_start?: string
          processed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_payouts_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      business_profiles: {
        Row: {
          address: string | null
          average_rating: number | null
          business_name: string
          business_type: Database["public"]["Enums"]["business_type"]
          city: string | null
          commission_rate: number
          country: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          email: string
          featured: boolean
          id: string
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          operating_hours: Json | null
          phone: string | null
          social_links: Json | null
          total_bookings: number
          total_revenue: number
          total_reviews: number
          updated_at: string
          user_id: string
          verification_documents: Json | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          average_rating?: number | null
          business_name: string
          business_type: Database["public"]["Enums"]["business_type"]
          city?: string | null
          commission_rate?: number
          country?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          email: string
          featured?: boolean
          id?: string
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          operating_hours?: Json | null
          phone?: string | null
          social_links?: Json | null
          total_bookings?: number
          total_revenue?: number
          total_reviews?: number
          updated_at?: string
          user_id: string
          verification_documents?: Json | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          website?: string | null
        }
        Update: {
          address?: string | null
          average_rating?: number | null
          business_name?: string
          business_type?: Database["public"]["Enums"]["business_type"]
          city?: string | null
          commission_rate?: number
          country?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          email?: string
          featured?: boolean
          id?: string
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          operating_hours?: Json | null
          phone?: string | null
          social_links?: Json | null
          total_bookings?: number
          total_revenue?: number
          total_reviews?: number
          updated_at?: string
          user_id?: string
          verification_documents?: Json | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          website?: string | null
        }
        Relationships: []
      }
      business_promotions: {
        Row: {
          business_id: string
          code: string | null
          created_at: string
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean
          max_uses: number | null
          min_booking_value: number | null
          name: string
          service_id: string | null
          used_count: number
          valid_from: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          code?: string | null
          created_at?: string
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_booking_value?: number | null
          name: string
          service_id?: string | null
          used_count?: number
          valid_from: string
          valid_until: string
        }
        Update: {
          business_id?: string
          code?: string | null
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          max_uses?: number | null
          min_booking_value?: number | null
          name?: string
          service_id?: string | null
          used_count?: number
          valid_from?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_promotions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_promotions_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "business_services"
            referencedColumns: ["id"]
          },
        ]
      }
      business_reviews: {
        Row: {
          booking_id: string | null
          business_id: string
          business_response: string | null
          content: string | null
          created_at: string
          customer_id: string
          customer_name: string
          helpful_count: number
          id: string
          images: Json | null
          is_verified: boolean
          rating: number
          response_date: string | null
          service_id: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          business_id: string
          business_response?: string | null
          content?: string | null
          created_at?: string
          customer_id: string
          customer_name: string
          helpful_count?: number
          id?: string
          images?: Json | null
          is_verified?: boolean
          rating: number
          response_date?: string | null
          service_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          business_id?: string
          business_response?: string | null
          content?: string | null
          created_at?: string
          customer_id?: string
          customer_name?: string
          helpful_count?: number
          id?: string
          images?: Json | null
          is_verified?: boolean
          rating?: number
          response_date?: string | null
          service_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "business_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_reviews_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_reviews_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "business_services"
            referencedColumns: ["id"]
          },
        ]
      }
      business_services: {
        Row: {
          amenities: Json | null
          availability_rules: Json | null
          average_rating: number | null
          base_occupancy: number | null
          base_price: number
          business_id: string
          cancellation_policy: string | null
          category: string
          created_at: string
          currency: string
          description: string | null
          duration_minutes: number | null
          dynamic_pricing_enabled: boolean
          exclusions: Json | null
          extra_person_charge: number | null
          id: string
          images: Json | null
          inclusions: Json | null
          latitude: number | null
          location: string | null
          longitude: number | null
          max_capacity: number | null
          price_per: string
          short_description: string | null
          status: Database["public"]["Enums"]["service_status"]
          subcategory: string | null
          title: string
          total_bookings: number
          total_reviews: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amenities?: Json | null
          availability_rules?: Json | null
          average_rating?: number | null
          base_occupancy?: number | null
          base_price: number
          business_id: string
          cancellation_policy?: string | null
          category: string
          created_at?: string
          currency?: string
          description?: string | null
          duration_minutes?: number | null
          dynamic_pricing_enabled?: boolean
          exclusions?: Json | null
          extra_person_charge?: number | null
          id?: string
          images?: Json | null
          inclusions?: Json | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_capacity?: number | null
          price_per?: string
          short_description?: string | null
          status?: Database["public"]["Enums"]["service_status"]
          subcategory?: string | null
          title: string
          total_bookings?: number
          total_reviews?: number
          updated_at?: string
        }
        Update: {
          amenities?: Json | null
          availability_rules?: Json | null
          average_rating?: number | null
          base_occupancy?: number | null
          base_price?: number
          business_id?: string
          cancellation_policy?: string | null
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          duration_minutes?: number | null
          dynamic_pricing_enabled?: boolean
          exclusions?: Json | null
          extra_person_charge?: number | null
          id?: string
          images?: Json | null
          inclusions?: Json | null
          latitude?: number | null
          location?: string | null
          longitude?: number | null
          max_capacity?: number | null
          price_per?: string
          short_description?: string | null
          status?: Database["public"]["Enums"]["service_status"]
          subcategory?: string | null
          title?: string
          total_bookings?: number
          total_reviews?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_services_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cancellation_requests: {
        Row: {
          alternatives: NonNullable<Json>
          booking_id: string | null
          booking_reference: string | null
          booking_type: string
          currency: string | null
          id: string
          penalty_amount: number
          reason: string | null
          refund_amount: number
          requested_at: string
          resolution_notes: string | null
          resolved_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alternatives?: NonNullable<Json>
          booking_id?: string | null
          booking_reference?: string | null
          booking_type: string
          currency?: string | null
          id?: string
          penalty_amount?: number
          reason?: string | null
          refund_amount?: number
          requested_at?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          alternatives?: NonNullable<Json>
          booking_id?: string | null
          booking_reference?: string | null
          booking_type?: string
          currency?: string | null
          id?: string
          penalty_amount?: number
          reason?: string | null
          refund_amount?: number
          requested_at?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      community_posts: {
        Row: {
          comments_count: number
          content: string
          created_at: string
          id: string
          image_url: string | null
          likes_count: number
          location: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number
          location?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          comments_count?: number
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          likes_count?: number
          location?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      companion_conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          title?: string | null
          user_id?: string
        }
        Relationships: []
      }
      companion_messages: {
        Row: {
          cards: NonNullable<Json>
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cards?: NonNullable<Json>
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          cards?: NonNullable<Json>
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "companion_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "companion_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      content_collaborations: {
        Row: {
          business_id: string
          content_type: string
          created_at: string
          id: string
          media_ids: string[] | null
          notes: string | null
          status: string
          traveler_id: string
          traveler_name: string | null
          trigger_message: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          content_type?: string
          created_at?: string
          id?: string
          media_ids?: string[] | null
          notes?: string | null
          status?: string
          traveler_id: string
          traveler_name?: string | null
          trigger_message?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          content_type?: string
          created_at?: string
          id?: string
          media_ids?: string[] | null
          notes?: string | null
          status?: string
          traveler_id?: string
          traveler_name?: string | null
          trigger_message?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_collaborations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_assignments: {
        Row: {
          actual_delivery_at: string | null
          actual_pickup_at: string | null
          assigned_by: string | null
          created_at: string
          customer_feedback: string | null
          customer_rating: number | null
          distance_km: number | null
          dropoff_address: string | null
          dropoff_latitude: number | null
          dropoff_longitude: number | null
          estimated_delivery_at: string | null
          estimated_pickup_at: string | null
          id: string
          order_id: string
          pickup_latitude: number | null
          pickup_longitude: number | null
          restaurant_id: string
          rider_earnings: number | null
          rider_id: string
          rider_notes: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actual_delivery_at?: string | null
          actual_pickup_at?: string | null
          assigned_by?: string | null
          created_at?: string
          customer_feedback?: string | null
          customer_rating?: number | null
          distance_km?: number | null
          dropoff_address?: string | null
          dropoff_latitude?: number | null
          dropoff_longitude?: number | null
          estimated_delivery_at?: string | null
          estimated_pickup_at?: string | null
          id?: string
          order_id: string
          pickup_latitude?: number | null
          pickup_longitude?: number | null
          restaurant_id: string
          rider_earnings?: number | null
          rider_id: string
          rider_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          actual_delivery_at?: string | null
          actual_pickup_at?: string | null
          assigned_by?: string | null
          created_at?: string
          customer_feedback?: string | null
          customer_rating?: number | null
          distance_km?: number | null
          dropoff_address?: string | null
          dropoff_latitude?: number | null
          dropoff_longitude?: number | null
          estimated_delivery_at?: string | null
          estimated_pickup_at?: string | null
          id?: string
          order_id?: string
          pickup_latitude?: number | null
          pickup_longitude?: number | null
          restaurant_id?: string
          rider_earnings?: number | null
          rider_id?: string
          rider_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_assignments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "food_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_assignments_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "food_restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_assignments_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "delivery_riders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_location_updates: {
        Row: {
          accuracy: number | null
          assignment_id: string
          created_at: string
          heading: number | null
          id: string
          latitude: number
          longitude: number
          rider_id: string
          speed: number | null
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          assignment_id: string
          created_at?: string
          heading?: number | null
          id?: string
          latitude: number
          longitude: number
          rider_id: string
          speed?: number | null
        }
        Update: {
          accuracy?: number | null
          assignment_id?: string
          created_at?: string
          heading?: number | null
          id?: string
          latitude?: number
          longitude?: number
          rider_id?: string
          speed?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_location_updates_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "delivery_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_location_updates_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "delivery_riders"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_riders: {
        Row: {
          avatar_url: string | null
          created_at: string
          current_latitude: number | null
          current_longitude: number | null
          full_name: string
          id: string
          is_active: boolean
          is_available: boolean
          license_plate: string | null
          phone: string | null
          rating: number | null
          total_deliveries: number
          updated_at: string
          user_id: string
          vehicle_type: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          current_latitude?: number | null
          current_longitude?: number | null
          full_name: string
          id?: string
          is_active?: boolean
          is_available?: boolean
          license_plate?: string | null
          phone?: string | null
          rating?: number | null
          total_deliveries?: number
          updated_at?: string
          user_id: string
          vehicle_type?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          current_latitude?: number | null
          current_longitude?: number | null
          full_name?: string
          id?: string
          is_active?: boolean
          is_available?: boolean
          license_plate?: string | null
          phone?: string | null
          rating?: number | null
          total_deliveries?: number
          updated_at?: string
          user_id?: string
          vehicle_type?: string
        }
        Relationships: []
      }
      delivery_verifications: {
        Row: {
          assignment_id: string
          condition_notes: string | null
          created_at: string
          id: string
          is_verified: boolean
          item_name: string
          order_item_id: string | null
          packaging_ok: boolean | null
          photo_url: string | null
          rider_id: string
          temperature_ok: boolean | null
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          condition_notes?: string | null
          created_at?: string
          id?: string
          is_verified?: boolean
          item_name: string
          order_item_id?: string | null
          packaging_ok?: boolean | null
          photo_url?: string | null
          rider_id: string
          temperature_ok?: boolean | null
        }
        Update: {
          assignment_id?: string
          condition_notes?: string | null
          created_at?: string
          id?: string
          is_verified?: boolean
          item_name?: string
          order_item_id?: string | null
          packaging_ok?: boolean | null
          photo_url?: string | null
          rider_id?: string
          temperature_ok?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "delivery_verifications_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "delivery_assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_verifications_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "food_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_verifications_rider_id_fkey"
            columns: ["rider_id"]
            isOneToOne: false
            referencedRelation: "delivery_riders"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_conversations: {
        Row: {
          created_at: string
          id: string
          last_message: string | null
          last_message_at: string | null
          last_sender_id: string | null
          updated_at: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message?: string | null
          last_message_at?: string | null
          last_sender_id?: string | null
          updated_at?: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message?: string | null
          last_message_at?: string | null
          last_sender_id?: string | null
          updated_at?: string
          user_a?: string
          user_b?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean
          receiver_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          receiver_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "direct_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_safety_ratings: {
        Row: {
          comfort_level: number | null
          communication: number | null
          created_at: string
          driver_id: string
          driving_safety: number | null
          feedback: string | null
          id: string
          overall_score: number
          rated_by: string
          ride_id: string | null
          route_adherence: number | null
          safety_concerns: string[] | null
          vehicle_condition: number | null
        }
        ComputedFields: never
        Insert: {
          comfort_level?: number | null
          communication?: number | null
          created_at?: string
          driver_id: string
          driving_safety?: number | null
          feedback?: string | null
          id?: string
          overall_score: number
          rated_by: string
          ride_id?: string | null
          route_adherence?: number | null
          safety_concerns?: string[] | null
          vehicle_condition?: number | null
        }
        Update: {
          comfort_level?: number | null
          communication?: number | null
          created_at?: string
          driver_id?: string
          driving_safety?: number | null
          feedback?: string | null
          id?: string
          overall_score?: number
          rated_by?: string
          ride_id?: string | null
          route_adherence?: number | null
          safety_concerns?: string[] | null
          vehicle_condition?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_safety_ratings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "ride_drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_safety_ratings_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "ride_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      emotion_pulse_snapshots: {
        Row: {
          avg_energy: number | null
          business_id: string
          created_at: string
          dominant_mood: string | null
          id: string
          mood_distribution: NonNullable<Json>
          radius_km: number
          snapshot_time: string
          suggested_action: string | null
          total_checkins: number
        }
        ComputedFields: never
        Insert: {
          avg_energy?: number | null
          business_id: string
          created_at?: string
          dominant_mood?: string | null
          id?: string
          mood_distribution?: NonNullable<Json>
          radius_km?: number
          snapshot_time?: string
          suggested_action?: string | null
          total_checkins?: number
        }
        Update: {
          avg_energy?: number | null
          business_id?: string
          created_at?: string
          dominant_mood?: string | null
          id?: string
          mood_distribution?: NonNullable<Json>
          radius_km?: number
          snapshot_time?: string
          suggested_action?: string | null
          total_checkins?: number
        }
        Relationships: [
          {
            foreignKeyName: "emotion_pulse_snapshots_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      energy_patterns: {
        Row: {
          created_at: string
          id: string
          pattern_data: NonNullable<Json>
          pattern_type: string
          trip_context: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          pattern_data?: NonNullable<Json>
          pattern_type: string
          trip_context?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pattern_data?: NonNullable<Json>
          pattern_type?: string
          trip_context?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      external_bookings: {
        Row: {
          booking_type: string
          cancellation_policy: Json | null
          cancelled_at: string | null
          check_in: string | null
          check_out: string | null
          created_at: string
          currency: string
          guest_email: string | null
          guest_name: string | null
          id: string
          payload: NonNullable<Json>
          provider: string
          provider_booking_id: string | null
          provider_reference: string | null
          status: string
          total_amount: number
          travel_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_type: string
          cancellation_policy?: Json | null
          cancelled_at?: string | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          currency?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          payload?: NonNullable<Json>
          provider: string
          provider_booking_id?: string | null
          provider_reference?: string | null
          status?: string
          total_amount?: number
          travel_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_type?: string
          cancellation_policy?: Json | null
          cancelled_at?: string | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          currency?: string
          guest_email?: string | null
          guest_name?: string | null
          id?: string
          payload?: NonNullable<Json>
          provider?: string
          provider_booking_id?: string | null
          provider_reference?: string | null
          status?: string
          total_amount?: number
          travel_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      feed_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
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
        Relationships: []
      }
      feed_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: []
      }
      feed_posts: {
        Row: {
          caption: string
          created_at: string
          id: string
          image_url: string | null
          location: string | null
          music: string | null
          tags: string[] | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          caption: string
          created_at?: string
          id?: string
          image_url?: string | null
          location?: string | null
          music?: string | null
          tags?: string[] | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          image_url?: string | null
          location?: string | null
          music?: string | null
          tags?: string[] | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: []
      }
      feed_saves: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: []
      }
      food_favorites: {
        Row: {
          created_at: string
          id: string
          menu_item_id: string | null
          restaurant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          menu_item_id?: string | null
          restaurant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          menu_item_id?: string | null
          restaurant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_favorites_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "food_menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_favorites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "food_restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      food_menu_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          restaurant_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          restaurant_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          restaurant_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "food_menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "food_restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      food_menu_items: {
        Row: {
          allergens: string[] | null
          average_rating: number | null
          calories: number | null
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          dietary_tags: string[] | null
          energy_level: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_popular: boolean
          is_spicy: boolean
          mood_tags: string[] | null
          name: string
          prep_time_minutes: number | null
          price: number
          restaurant_id: string
          sort_order: number
          spice_level: number | null
          total_orders: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergens?: string[] | null
          average_rating?: number | null
          calories?: number | null
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          dietary_tags?: string[] | null
          energy_level?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          is_spicy?: boolean
          mood_tags?: string[] | null
          name: string
          prep_time_minutes?: number | null
          price: number
          restaurant_id: string
          sort_order?: number
          spice_level?: number | null
          total_orders?: number
          updated_at?: string
        }
        Update: {
          allergens?: string[] | null
          average_rating?: number | null
          calories?: number | null
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          dietary_tags?: string[] | null
          energy_level?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          is_spicy?: boolean
          mood_tags?: string[] | null
          name?: string
          prep_time_minutes?: number | null
          price?: number
          restaurant_id?: string
          sort_order?: number
          spice_level?: number | null
          total_orders?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "food_menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "food_restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      food_order_items: {
        Row: {
          created_at: string
          id: string
          item_name: string
          item_price: number
          menu_item_id: string
          order_id: string
          quantity: number
          special_instructions: string | null
          subtotal: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_name: string
          item_price: number
          menu_item_id: string
          order_id: string
          quantity?: number
          special_instructions?: string | null
          subtotal: number
        }
        Update: {
          created_at?: string
          id?: string
          item_name?: string
          item_price?: number
          menu_item_id?: string
          order_id?: string
          quantity?: number
          special_instructions?: string | null
          subtotal?: number
        }
        Relationships: [
          {
            foreignKeyName: "food_order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "food_menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "food_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      food_orders: {
        Row: {
          cancellation_reason: string | null
          cancelled_at: string | null
          confirmed_at: string | null
          created_at: string
          delivered_at: string | null
          delivery_address: string | null
          delivery_fee: number
          delivery_latitude: number | null
          delivery_longitude: number | null
          energy_at_order: number | null
          estimated_ready_at: string | null
          id: string
          mood_at_order: string | null
          order_number: string
          order_type: string
          payment_intent_id: string | null
          payment_status: string
          picked_up_at: string | null
          preparing_at: string | null
          ready_at: string | null
          restaurant_id: string
          special_instructions: string | null
          status: string
          stripe_session_id: string | null
          subtotal: number
          total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_address?: string | null
          delivery_fee?: number
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          energy_at_order?: number | null
          estimated_ready_at?: string | null
          id?: string
          mood_at_order?: string | null
          order_number?: string
          order_type?: string
          payment_intent_id?: string | null
          payment_status?: string
          picked_up_at?: string | null
          preparing_at?: string | null
          ready_at?: string | null
          restaurant_id: string
          special_instructions?: string | null
          status?: string
          stripe_session_id?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cancellation_reason?: string | null
          cancelled_at?: string | null
          confirmed_at?: string | null
          created_at?: string
          delivered_at?: string | null
          delivery_address?: string | null
          delivery_fee?: number
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          energy_at_order?: number | null
          estimated_ready_at?: string | null
          id?: string
          mood_at_order?: string | null
          order_number?: string
          order_type?: string
          payment_intent_id?: string | null
          payment_status?: string
          picked_up_at?: string | null
          preparing_at?: string | null
          ready_at?: string | null
          restaurant_id?: string
          special_instructions?: string | null
          status?: string
          stripe_session_id?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "food_restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      food_restaurants: {
        Row: {
          address: string | null
          average_rating: number | null
          avg_prep_time_minutes: number | null
          business_id: string
          city: string | null
          country: string | null
          cover_image: string | null
          created_at: string
          cuisine_type: string[]
          delivery_available: boolean
          delivery_fee: number
          delivery_radius_km: number | null
          description: string | null
          id: string
          is_featured: boolean
          is_hidden_gem: boolean
          latitude: number | null
          logo_image: string | null
          longitude: number | null
          min_order_amount: number | null
          name: string
          opening_hours: Json | null
          phone: string | null
          pickup_available: boolean
          status: string
          tags: string[] | null
          total_orders: number
          total_reviews: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          average_rating?: number | null
          avg_prep_time_minutes?: number | null
          business_id: string
          city?: string | null
          country?: string | null
          cover_image?: string | null
          created_at?: string
          cuisine_type?: string[]
          delivery_available?: boolean
          delivery_fee?: number
          delivery_radius_km?: number | null
          description?: string | null
          id?: string
          is_featured?: boolean
          is_hidden_gem?: boolean
          latitude?: number | null
          logo_image?: string | null
          longitude?: number | null
          min_order_amount?: number | null
          name: string
          opening_hours?: Json | null
          phone?: string | null
          pickup_available?: boolean
          status?: string
          tags?: string[] | null
          total_orders?: number
          total_reviews?: number
          updated_at?: string
        }
        Update: {
          address?: string | null
          average_rating?: number | null
          avg_prep_time_minutes?: number | null
          business_id?: string
          city?: string | null
          country?: string | null
          cover_image?: string | null
          created_at?: string
          cuisine_type?: string[]
          delivery_available?: boolean
          delivery_fee?: number
          delivery_radius_km?: number | null
          description?: string | null
          id?: string
          is_featured?: boolean
          is_hidden_gem?: boolean
          latitude?: number | null
          logo_image?: string | null
          longitude?: number | null
          min_order_amount?: number | null
          name?: string
          opening_hours?: Json | null
          phone?: string | null
          pickup_available?: boolean
          status?: string
          tags?: string[] | null
          total_orders?: number
          total_reviews?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_restaurants_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_reviews: {
        Row: {
          content: string | null
          created_at: string
          helpful_count: number
          id: string
          images: Json | null
          is_verified: boolean
          menu_item_id: string | null
          order_id: string | null
          owner_reply: string | null
          rating: number
          restaurant_id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          helpful_count?: number
          id?: string
          images?: Json | null
          is_verified?: boolean
          menu_item_id?: string | null
          order_id?: string | null
          owner_reply?: string | null
          rating: number
          restaurant_id: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          helpful_count?: number
          id?: string
          images?: Json | null
          is_verified?: boolean
          menu_item_id?: string | null
          order_id?: string | null
          owner_reply?: string | null
          rating?: number
          restaurant_id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_reviews_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "food_menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "food_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "food_restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      guardian_events: {
        Row: {
          action_taken: string | null
          body: string | null
          created_at: string
          event_kind: string
          id: string
          is_resolved: boolean
          metadata: NonNullable<Json>
          related_booking_id: string | null
          related_booking_type: string | null
          resolved_at: string | null
          severity: string
          suggested_action: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_taken?: string | null
          body?: string | null
          created_at?: string
          event_kind: string
          id?: string
          is_resolved?: boolean
          metadata?: NonNullable<Json>
          related_booking_id?: string | null
          related_booking_type?: string | null
          resolved_at?: string | null
          severity?: string
          suggested_action?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_taken?: string | null
          body?: string | null
          created_at?: string
          event_kind?: string
          id?: string
          is_resolved?: boolean
          metadata?: NonNullable<Json>
          related_booking_id?: string | null
          related_booking_type?: string | null
          resolved_at?: string | null
          severity?: string
          suggested_action?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      guest_feedback_loops: {
        Row: {
          booking_id: string | null
          business_id: string
          co_creation_invited: boolean
          co_creation_status: string | null
          created_at: string
          customer_email: string | null
          customer_name: string
          feedback_text: string
          id: string
          partner_reply: string | null
          sentiment: string
          sentiment_score: number | null
          status: string
          thank_you_message: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          business_id: string
          co_creation_invited?: boolean
          co_creation_status?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name: string
          feedback_text: string
          id?: string
          partner_reply?: string | null
          sentiment?: string
          sentiment_score?: number | null
          status?: string
          thank_you_message?: string | null
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          business_id?: string
          co_creation_invited?: boolean
          co_creation_status?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          feedback_text?: string
          id?: string
          partner_reply?: string | null
          sentiment?: string
          sentiment_score?: number | null
          status?: string
          thank_you_message?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_feedback_loops_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "business_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_feedback_loops_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_mood_predictions: {
        Row: {
          arrival_date: string
          booking_id: string | null
          business_id: string
          confidence_score: number
          created_at: string
          customer_email: string | null
          customer_name: string
          factors: NonNullable<Json>
          id: string
          predicted_energy: number
          predicted_mood: string
          status: string
          suggested_welcome: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arrival_date: string
          booking_id?: string | null
          business_id: string
          confidence_score?: number
          created_at?: string
          customer_email?: string | null
          customer_name: string
          factors?: NonNullable<Json>
          id?: string
          predicted_energy?: number
          predicted_mood?: string
          status?: string
          suggested_welcome?: string | null
          updated_at?: string
        }
        Update: {
          arrival_date?: string
          booking_id?: string | null
          business_id?: string
          confidence_score?: number
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          factors?: NonNullable<Json>
          id?: string
          predicted_energy?: number
          predicted_mood?: string
          status?: string
          suggested_welcome?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_mood_predictions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "business_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_mood_predictions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_bookings: {
        Row: {
          booking_reference: string
          cancellation_reason: string | null
          cancelled_at: string | null
          check_in: string
          check_out: string
          confirmed_at: string | null
          created_at: string
          currency: string | null
          discount_amount: number | null
          energy_at_booking: number | null
          extra_charges: number | null
          guest_email: string
          guest_name: string
          guest_phone: string | null
          guests_adults: number
          guests_children: number | null
          hotel_id: string
          id: string
          mood_at_booking: string | null
          nights: number
          paid_at: string | null
          payment_intent_id: string | null
          payment_method: string | null
          payment_status: string
          room_id: string
          room_price_per_night: number
          special_requests: string | null
          status: string
          stripe_session_id: string | null
          taxes: number | null
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_reference: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          check_in: string
          check_out: string
          confirmed_at?: string | null
          created_at?: string
          currency?: string | null
          discount_amount?: number | null
          energy_at_booking?: number | null
          extra_charges?: number | null
          guest_email: string
          guest_name: string
          guest_phone?: string | null
          guests_adults?: number
          guests_children?: number | null
          hotel_id: string
          id?: string
          mood_at_booking?: string | null
          nights?: number
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_method?: string | null
          payment_status?: string
          room_id: string
          room_price_per_night: number
          special_requests?: string | null
          status?: string
          stripe_session_id?: string | null
          taxes?: number | null
          total_amount: number
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_reference?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          check_in?: string
          check_out?: string
          confirmed_at?: string | null
          created_at?: string
          currency?: string | null
          discount_amount?: number | null
          energy_at_booking?: number | null
          extra_charges?: number | null
          guest_email?: string
          guest_name?: string
          guest_phone?: string | null
          guests_adults?: number
          guests_children?: number | null
          hotel_id?: string
          id?: string
          mood_at_booking?: string | null
          nights?: number
          paid_at?: string | null
          payment_intent_id?: string | null
          payment_method?: string | null
          payment_status?: string
          room_id?: string
          room_price_per_night?: number
          special_requests?: string | null
          status?: string
          stripe_session_id?: string | null
          taxes?: number | null
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_bookings_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_bookings_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hotel_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_favorites: {
        Row: {
          created_at: string
          hotel_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hotel_id: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hotel_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_favorites_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_price_history: {
        Row: {
          created_at: string
          currency: string
          hotel_id: string
          id: string
          price: number
          room_id: string | null
          snapshot_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          hotel_id: string
          id?: string
          price: number
          room_id?: string | null
          snapshot_date?: string
        }
        Update: {
          created_at?: string
          currency?: string
          hotel_id?: string
          id?: string
          price?: number
          room_id?: string | null
          snapshot_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_price_history_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_price_history_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hotel_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_reviews: {
        Row: {
          booking_id: string | null
          cleanliness_rating: number | null
          comfort_rating: number | null
          created_at: string
          facilities_rating: number | null
          guest_name: string
          helpful_count: number | null
          hotel_id: string
          hotel_response: string | null
          id: string
          images: Json | null
          is_verified: boolean | null
          location_rating: number | null
          negative_comment: string | null
          overall_rating: number
          positive_comment: string | null
          response_date: string | null
          staff_rating: number | null
          title: string | null
          trip_type: string | null
          updated_at: string
          user_id: string
          value_rating: number | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          cleanliness_rating?: number | null
          comfort_rating?: number | null
          created_at?: string
          facilities_rating?: number | null
          guest_name: string
          helpful_count?: number | null
          hotel_id: string
          hotel_response?: string | null
          id?: string
          images?: Json | null
          is_verified?: boolean | null
          location_rating?: number | null
          negative_comment?: string | null
          overall_rating: number
          positive_comment?: string | null
          response_date?: string | null
          staff_rating?: number | null
          title?: string | null
          trip_type?: string | null
          updated_at?: string
          user_id: string
          value_rating?: number | null
        }
        Update: {
          booking_id?: string | null
          cleanliness_rating?: number | null
          comfort_rating?: number | null
          created_at?: string
          facilities_rating?: number | null
          guest_name?: string
          helpful_count?: number | null
          hotel_id?: string
          hotel_response?: string | null
          id?: string
          images?: Json | null
          is_verified?: boolean | null
          location_rating?: number | null
          negative_comment?: string | null
          overall_rating?: number
          positive_comment?: string | null
          response_date?: string | null
          staff_rating?: number | null
          title?: string | null
          trip_type?: string | null
          updated_at?: string
          user_id?: string
          value_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "hotel_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_reviews_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_room_availability: {
        Row: {
          available_units: number
          booked_units: number
          created_at: string
          custom_price: number | null
          date: string
          hotel_id: string
          id: string
          is_blocked: boolean | null
          min_stay_nights: number | null
          notes: string | null
          room_id: string
        }
        ComputedFields: never
        Insert: {
          available_units?: number
          booked_units?: number
          created_at?: string
          custom_price?: number | null
          date: string
          hotel_id: string
          id?: string
          is_blocked?: boolean | null
          min_stay_nights?: number | null
          notes?: string | null
          room_id: string
        }
        Update: {
          available_units?: number
          booked_units?: number
          created_at?: string
          custom_price?: number | null
          date?: string
          hotel_id?: string
          id?: string
          is_blocked?: boolean | null
          min_stay_nights?: number | null
          notes?: string | null
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_room_availability_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_room_availability_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "hotel_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_rooms: {
        Row: {
          amenities: Json | null
          base_price_per_night: number
          bed_count: number | null
          bed_type: string | null
          cancellation_policy: Json | null
          created_at: string
          currency: string | null
          description: string | null
          extra_person_charge: number | null
          floor_level: string | null
          hotel_id: string
          id: string
          images: Json | null
          is_accessible: boolean | null
          max_adults: number
          max_children: number | null
          max_guests: number
          name: string
          room_size_sqm: number | null
          room_type: string
          sort_order: number | null
          status: string
          total_units: number
          updated_at: string
          view_type: string | null
        }
        ComputedFields: never
        Insert: {
          amenities?: Json | null
          base_price_per_night?: number
          bed_count?: number | null
          bed_type?: string | null
          cancellation_policy?: Json | null
          created_at?: string
          currency?: string | null
          description?: string | null
          extra_person_charge?: number | null
          floor_level?: string | null
          hotel_id: string
          id?: string
          images?: Json | null
          is_accessible?: boolean | null
          max_adults?: number
          max_children?: number | null
          max_guests?: number
          name: string
          room_size_sqm?: number | null
          room_type?: string
          sort_order?: number | null
          status?: string
          total_units?: number
          updated_at?: string
          view_type?: string | null
        }
        Update: {
          amenities?: Json | null
          base_price_per_night?: number
          bed_count?: number | null
          bed_type?: string | null
          cancellation_policy?: Json | null
          created_at?: string
          currency?: string | null
          description?: string | null
          extra_person_charge?: number | null
          floor_level?: string | null
          hotel_id?: string
          id?: string
          images?: Json | null
          is_accessible?: boolean | null
          max_adults?: number
          max_children?: number | null
          max_guests?: number
          name?: string
          room_size_sqm?: number | null
          room_type?: string
          sort_order?: number | null
          status?: string
          total_units?: number
          updated_at?: string
          view_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel_rooms_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotels: {
        Row: {
          address: string | null
          amenities: Json | null
          average_rating: number | null
          business_id: string
          cancellation_policy: string | null
          check_in_time: string | null
          check_out_time: string | null
          child_policy: string | null
          city: string | null
          country: string | null
          cover_image: string | null
          created_at: string
          currency: string | null
          description: string | null
          email: string | null
          highlights: Json | null
          hotel_type: string
          id: string
          images: Json | null
          is_featured: boolean | null
          is_hidden_gem: boolean | null
          languages_spoken: Json | null
          latitude: number | null
          longitude: number | null
          min_price_per_night: number | null
          mood_tags: string[] | null
          name: string
          pet_policy: string | null
          phone: string | null
          short_description: string | null
          slug: string | null
          star_rating: number | null
          status: string
          total_bookings: number | null
          total_reviews: number | null
          updated_at: string
          verified: boolean | null
          virtual_tour_url: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          amenities?: Json | null
          average_rating?: number | null
          business_id: string
          cancellation_policy?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          child_policy?: string | null
          city?: string | null
          country?: string | null
          cover_image?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          email?: string | null
          highlights?: Json | null
          hotel_type?: string
          id?: string
          images?: Json | null
          is_featured?: boolean | null
          is_hidden_gem?: boolean | null
          languages_spoken?: Json | null
          latitude?: number | null
          longitude?: number | null
          min_price_per_night?: number | null
          mood_tags?: string[] | null
          name: string
          pet_policy?: string | null
          phone?: string | null
          short_description?: string | null
          slug?: string | null
          star_rating?: number | null
          status?: string
          total_bookings?: number | null
          total_reviews?: number | null
          updated_at?: string
          verified?: boolean | null
          virtual_tour_url?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          amenities?: Json | null
          average_rating?: number | null
          business_id?: string
          cancellation_policy?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          child_policy?: string | null
          city?: string | null
          country?: string | null
          cover_image?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          email?: string | null
          highlights?: Json | null
          hotel_type?: string
          id?: string
          images?: Json | null
          is_featured?: boolean | null
          is_hidden_gem?: boolean | null
          languages_spoken?: Json | null
          latitude?: number | null
          longitude?: number | null
          min_price_per_night?: number | null
          mood_tags?: string[] | null
          name?: string
          pet_policy?: string | null
          phone?: string | null
          short_description?: string | null
          slug?: string | null
          star_rating?: number | null
          status?: string
          total_bookings?: number | null
          total_reviews?: number | null
          updated_at?: string
          verified?: boolean | null
          virtual_tour_url?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hotels_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_confidence: {
        Row: {
          computed_at: string
          id: string
          listing_id: string
          listing_type: string
          score: number
          signals: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          computed_at?: string
          id?: string
          listing_id: string
          listing_type: string
          score?: number
          signals?: NonNullable<Json>
        }
        Update: {
          computed_at?: string
          id?: string
          listing_id?: string
          listing_type?: string
          score?: number
          signals?: NonNullable<Json>
        }
        Relationships: []
      }
      memory_entries: {
        Row: {
          ai_caption: string | null
          content: string | null
          created_at: string
          energy_level: number | null
          entry_date: string | null
          entry_type: string
          id: string
          location: string | null
          media_url: string | null
          memory_id: string
          metadata: Json | null
          mood: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_caption?: string | null
          content?: string | null
          created_at?: string
          energy_level?: number | null
          entry_date?: string | null
          entry_type?: string
          id?: string
          location?: string | null
          media_url?: string | null
          memory_id: string
          metadata?: Json | null
          mood?: string | null
          user_id: string
        }
        Update: {
          ai_caption?: string | null
          content?: string | null
          created_at?: string
          energy_level?: number | null
          entry_date?: string | null
          entry_type?: string
          id?: string
          location?: string | null
          media_url?: string | null
          memory_id?: string
          metadata?: Json | null
          mood?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_entries_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "trip_memories"
            referencedColumns: ["id"]
          },
        ]
      }
      micro_package_conversions: {
        Row: {
          action: string
          business_id: string
          created_at: string
          energy_at_trigger: number | null
          id: string
          mood_at_trigger: string | null
          package_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action?: string
          business_id: string
          created_at?: string
          energy_at_trigger?: number | null
          id?: string
          mood_at_trigger?: string | null
          package_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          business_id?: string
          created_at?: string
          energy_at_trigger?: number | null
          id?: string
          mood_at_trigger?: string | null
          package_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "micro_package_conversions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "micro_package_conversions_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "micro_packages"
            referencedColumns: ["id"]
          },
        ]
      }
      micro_packages: {
        Row: {
          business_id: string
          created_at: string
          currency: string
          description: string | null
          duration_minutes: number | null
          energy_range: unknown
          id: string
          is_active: boolean
          mood_trigger: string[]
          price: number
          service_id: string | null
          suggested_script: string | null
          title: string
          total_conversions: number
          total_impressions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          currency?: string
          description?: string | null
          duration_minutes?: number | null
          energy_range?: unknown
          id?: string
          is_active?: boolean
          mood_trigger?: string[]
          price?: number
          service_id?: string | null
          suggested_script?: string | null
          title: string
          total_conversions?: number
          total_impressions?: number
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          currency?: string
          description?: string | null
          duration_minutes?: number | null
          energy_range?: unknown
          id?: string
          is_active?: boolean
          mood_trigger?: string[]
          price?: number
          service_id?: string | null
          suggested_script?: string | null
          title?: string
          total_conversions?: number
          total_impressions?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "micro_packages_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "micro_packages_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "business_services"
            referencedColumns: ["id"]
          },
        ]
      }
      mood_checkins: {
        Row: {
          context: Json | null
          created_at: string
          energy_level: number
          id: string
          mood: string
          notes: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          created_at?: string
          energy_level?: number
          id?: string
          mood: string
          notes?: string | null
          user_id: string
        }
        Update: {
          context?: Json | null
          created_at?: string
          energy_level?: number
          id?: string
          mood?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: []
      }
      partner_badges: {
        Row: {
          badge_icon: string
          badge_label: string
          badge_type: string
          business_id: string
          created_at: string
          criteria: NonNullable<Json>
          earned_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          score: number
        }
        ComputedFields: never
        Insert: {
          badge_icon?: string
          badge_label: string
          badge_type: string
          business_id: string
          created_at?: string
          criteria?: NonNullable<Json>
          earned_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          score?: number
        }
        Update: {
          badge_icon?: string
          badge_label?: string
          badge_type?: string
          business_id?: string
          created_at?: string
          criteria?: NonNullable<Json>
          earned_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          score?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_badges_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      point_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          kind: string
          reason: string
          reference_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          kind: string
          reason: string
          reference_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          kind?: string
          reason?: string
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          preferred_currency: string
          preferred_locale: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          preferred_currency?: string
          preferred_locale?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          preferred_currency?: string
          preferred_locale?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reward_redemptions: {
        Row: {
          cost_points: number
          created_at: string
          id: string
          redemption_code: string | null
          reward_id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_points: number
          created_at?: string
          id?: string
          redemption_code?: string | null
          reward_id: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cost_points?: number
          created_at?: string
          id?: string
          redemption_code?: string | null
          reward_id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards_catalog"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards_catalog: {
        Row: {
          active: boolean
          category: string
          cost_points: number
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          stock: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          cost_points: number
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          stock?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          category?: string
          cost_points?: number
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          stock?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      ride_bookings: {
        Row: {
          actual_distance_km: number | null
          actual_duration_minutes: number | null
          actual_fare: number | null
          booking_reference: string
          cancellation_reason: string | null
          cancelled_at: string | null
          companion_notes: Json | null
          conversation_preference: string | null
          created_at: string
          currency: string | null
          driver_accepted_at: string | null
          driver_arrived_at: string | null
          driver_feedback: string | null
          driver_id: string | null
          driver_rating: number | null
          dropoff_address: string
          dropoff_latitude: number
          dropoff_longitude: number
          dropoff_name: string | null
          energy_at_booking: number | null
          estimated_distance_km: number | null
          estimated_duration_minutes: number | null
          estimated_fare: number | null
          id: string
          is_scheduled: boolean | null
          mood_at_booking: string | null
          music_preference: string | null
          payment_method: string | null
          payment_status: string | null
          pickup_address: string
          pickup_latitude: number
          pickup_longitude: number
          pickup_name: string | null
          ride_completed_at: string | null
          ride_started_at: string | null
          ride_type: string
          route_geometry: Json | null
          route_preference: string | null
          scheduled_for: string | null
          special_requests: string | null
          status: string
          surge_multiplier: number | null
          tip_amount: number | null
          updated_at: string
          user_feedback: string | null
          user_id: string
          user_rating: number | null
        }
        ComputedFields: never
        Insert: {
          actual_distance_km?: number | null
          actual_duration_minutes?: number | null
          actual_fare?: number | null
          booking_reference?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          companion_notes?: Json | null
          conversation_preference?: string | null
          created_at?: string
          currency?: string | null
          driver_accepted_at?: string | null
          driver_arrived_at?: string | null
          driver_feedback?: string | null
          driver_id?: string | null
          driver_rating?: number | null
          dropoff_address: string
          dropoff_latitude: number
          dropoff_longitude: number
          dropoff_name?: string | null
          energy_at_booking?: number | null
          estimated_distance_km?: number | null
          estimated_duration_minutes?: number | null
          estimated_fare?: number | null
          id?: string
          is_scheduled?: boolean | null
          mood_at_booking?: string | null
          music_preference?: string | null
          payment_method?: string | null
          payment_status?: string | null
          pickup_address: string
          pickup_latitude: number
          pickup_longitude: number
          pickup_name?: string | null
          ride_completed_at?: string | null
          ride_started_at?: string | null
          ride_type?: string
          route_geometry?: Json | null
          route_preference?: string | null
          scheduled_for?: string | null
          special_requests?: string | null
          status?: string
          surge_multiplier?: number | null
          tip_amount?: number | null
          updated_at?: string
          user_feedback?: string | null
          user_id: string
          user_rating?: number | null
        }
        Update: {
          actual_distance_km?: number | null
          actual_duration_minutes?: number | null
          actual_fare?: number | null
          booking_reference?: string
          cancellation_reason?: string | null
          cancelled_at?: string | null
          companion_notes?: Json | null
          conversation_preference?: string | null
          created_at?: string
          currency?: string | null
          driver_accepted_at?: string | null
          driver_arrived_at?: string | null
          driver_feedback?: string | null
          driver_id?: string | null
          driver_rating?: number | null
          dropoff_address?: string
          dropoff_latitude?: number
          dropoff_longitude?: number
          dropoff_name?: string | null
          energy_at_booking?: number | null
          estimated_distance_km?: number | null
          estimated_duration_minutes?: number | null
          estimated_fare?: number | null
          id?: string
          is_scheduled?: boolean | null
          mood_at_booking?: string | null
          music_preference?: string | null
          payment_method?: string | null
          payment_status?: string | null
          pickup_address?: string
          pickup_latitude?: number
          pickup_longitude?: number
          pickup_name?: string | null
          ride_completed_at?: string | null
          ride_started_at?: string | null
          ride_type?: string
          route_geometry?: Json | null
          route_preference?: string | null
          scheduled_for?: string | null
          special_requests?: string | null
          status?: string
          surge_multiplier?: number | null
          tip_amount?: number | null
          updated_at?: string
          user_feedback?: string | null
          user_id?: string
          user_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ride_bookings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "ride_drivers"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_drivers: {
        Row: {
          accepts_pets: boolean | null
          avatar_url: string | null
          average_rating: number | null
          background_check_date: string | null
          bio: string | null
          child_seat_available: boolean | null
          created_at: string
          current_heading: number | null
          current_latitude: number | null
          current_longitude: number | null
          driving_style: string | null
          full_name: string
          id: string
          is_active: boolean | null
          is_available: boolean | null
          is_verified: boolean | null
          languages: string[] | null
          last_location_update: string | null
          license_plate: string | null
          max_distance_km: number | null
          music_preference: string[] | null
          phone: string | null
          preferred_zones: string[] | null
          safety_badges: string[] | null
          safety_score: number | null
          total_earnings: number | null
          total_rides: number | null
          total_safety_ratings: number | null
          updated_at: string
          user_id: string
          vehicle_color: string | null
          vehicle_inspection_date: string | null
          vehicle_make: string | null
          vehicle_model: string | null
          vehicle_type: string
          vehicle_year: number | null
          verification_level: string | null
          wheelchair_accessible: boolean | null
        }
        ComputedFields: never
        Insert: {
          accepts_pets?: boolean | null
          avatar_url?: string | null
          average_rating?: number | null
          background_check_date?: string | null
          bio?: string | null
          child_seat_available?: boolean | null
          created_at?: string
          current_heading?: number | null
          current_latitude?: number | null
          current_longitude?: number | null
          driving_style?: string | null
          full_name: string
          id?: string
          is_active?: boolean | null
          is_available?: boolean | null
          is_verified?: boolean | null
          languages?: string[] | null
          last_location_update?: string | null
          license_plate?: string | null
          max_distance_km?: number | null
          music_preference?: string[] | null
          phone?: string | null
          preferred_zones?: string[] | null
          safety_badges?: string[] | null
          safety_score?: number | null
          total_earnings?: number | null
          total_rides?: number | null
          total_safety_ratings?: number | null
          updated_at?: string
          user_id: string
          vehicle_color?: string | null
          vehicle_inspection_date?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_type?: string
          vehicle_year?: number | null
          verification_level?: string | null
          wheelchair_accessible?: boolean | null
        }
        Update: {
          accepts_pets?: boolean | null
          avatar_url?: string | null
          average_rating?: number | null
          background_check_date?: string | null
          bio?: string | null
          child_seat_available?: boolean | null
          created_at?: string
          current_heading?: number | null
          current_latitude?: number | null
          current_longitude?: number | null
          driving_style?: string | null
          full_name?: string
          id?: string
          is_active?: boolean | null
          is_available?: boolean | null
          is_verified?: boolean | null
          languages?: string[] | null
          last_location_update?: string | null
          license_plate?: string | null
          max_distance_km?: number | null
          music_preference?: string[] | null
          phone?: string | null
          preferred_zones?: string[] | null
          safety_badges?: string[] | null
          safety_score?: number | null
          total_earnings?: number | null
          total_rides?: number | null
          total_safety_ratings?: number | null
          updated_at?: string
          user_id?: string
          vehicle_color?: string | null
          vehicle_inspection_date?: string | null
          vehicle_make?: string | null
          vehicle_model?: string | null
          vehicle_type?: string
          vehicle_year?: number | null
          verification_level?: string | null
          wheelchair_accessible?: boolean | null
        }
        Relationships: []
      }
      ride_location_updates: {
        Row: {
          accuracy: number | null
          created_at: string
          driver_id: string
          heading: number | null
          id: string
          latitude: number
          longitude: number
          ride_id: string
          speed: number | null
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          created_at?: string
          driver_id: string
          heading?: number | null
          id?: string
          latitude: number
          longitude: number
          ride_id: string
          speed?: number | null
        }
        Update: {
          accuracy?: number | null
          created_at?: string
          driver_id?: string
          heading?: number | null
          id?: string
          latitude?: number
          longitude?: number
          ride_id?: string
          speed?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ride_location_updates_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "ride_drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ride_location_updates_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "ride_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      ride_messages: {
        Row: {
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          message_type: string
          metadata: Json | null
          ride_id: string
          sender_id: string
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          message_type?: string
          metadata?: Json | null
          ride_id: string
          sender_id: string
          sender_type?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          message_type?: string
          metadata?: Json | null
          ride_id?: string
          sender_id?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "ride_messages_ride_id_fkey"
            columns: ["ride_id"]
            isOneToOne: false
            referencedRelation: "ride_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_signals: {
        Row: {
          category: string
          created_at: string
          description: string | null
          downvotes: number
          expires_at: string | null
          id: string
          is_active: boolean
          latitude: number
          longitude: number
          severity: number
          signal_type: string
          title: string
          updated_at: string
          upvotes: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          downvotes?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          latitude: number
          longitude: number
          severity?: number
          signal_type: string
          title: string
          updated_at?: string
          upvotes?: number
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          downvotes?: number
          expires_at?: string | null
          id?: string
          is_active?: boolean
          latitude?: number
          longitude?: number
          severity?: number
          signal_type?: string
          title?: string
          updated_at?: string
          upvotes?: number
          user_id?: string
        }
        Relationships: []
      }
      service_availability: {
        Row: {
          available_slots: number
          booked_slots: number
          created_at: string
          custom_price: number | null
          date: string
          id: string
          is_blocked: boolean
          notes: string | null
          service_id: string
        }
        ComputedFields: never
        Insert: {
          available_slots?: number
          booked_slots?: number
          created_at?: string
          custom_price?: number | null
          date: string
          id?: string
          is_blocked?: boolean
          notes?: string | null
          service_id: string
        }
        Update: {
          available_slots?: number
          booked_slots?: number
          created_at?: string
          custom_price?: number | null
          date?: string
          id?: string
          is_blocked?: boolean
          notes?: string | null
          service_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_availability_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "business_services"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_trips: {
        Row: {
          cover_emoji: string | null
          cover_media_type: string | null
          cover_media_url: string | null
          created_at: string
          destination: string
          end_date: string | null
          id: string
          mood: string | null
          privacy: string
          start_date: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_emoji?: string | null
          cover_media_type?: string | null
          cover_media_url?: string | null
          created_at?: string
          destination: string
          end_date?: string | null
          id?: string
          mood?: string | null
          privacy?: string
          start_date?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cover_emoji?: string | null
          cover_media_type?: string | null
          cover_media_url?: string | null
          created_at?: string
          destination?: string
          end_date?: string | null
          id?: string
          mood?: string | null
          privacy?: string
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      smart_alerts: {
        Row: {
          action_label: string | null
          action_url: string | null
          body: string | null
          created_at: string
          id: string
          is_dismissed: boolean
          is_read: boolean
          kind: string
          metadata: NonNullable<Json>
          priority: number
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_label?: string | null
          action_url?: string | null
          body?: string | null
          created_at?: string
          id?: string
          is_dismissed?: boolean
          is_read?: boolean
          kind: string
          metadata?: NonNullable<Json>
          priority?: number
          title: string
          user_id: string
        }
        Update: {
          action_label?: string | null
          action_url?: string | null
          body?: string | null
          created_at?: string
          id?: string
          is_dismissed?: boolean
          is_read?: boolean
          kind?: string
          metadata?: NonNullable<Json>
          priority?: number
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      studio_media: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          id: string
          is_verified: boolean | null
          media_type: string
          media_url: string | null
          metadata: Json | null
          mood_tags: string[] | null
          prompt: string
          status: string
          text_overlay: string | null
          thumbnail_url: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_verified?: boolean | null
          media_type?: string
          media_url?: string | null
          metadata?: Json | null
          mood_tags?: string[] | null
          prompt: string
          status?: string
          text_overlay?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_verified?: boolean | null
          media_type?: string
          media_url?: string | null
          metadata?: Json | null
          mood_tags?: string[] | null
          prompt?: string
          status?: string
          text_overlay?: string | null
          thumbnail_url?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "studio_media_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      studio_usage: {
        Row: {
          business_id: string
          created_at: string
          id: string
          image_count: number
          month: string
          tier: string
          video_count: number
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          image_count?: number
          month: string
          tier?: string
          video_count?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          image_count?: number
          month?: string
          tier?: string
          video_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "studio_usage_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_ticket_messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          ticket_id: string
        }
        Update: {
          author_id?: string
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
          body: string | null
          booking_id: string | null
          booking_table: string | null
          category: string
          created_at: string
          email: string | null
          id: string
          metadata: NonNullable<Json>
          severity: string
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          booking_id?: string | null
          booking_table?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          metadata?: NonNullable<Json>
          severity?: string
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          body?: string | null
          booking_id?: string | null
          booking_table?: string | null
          category?: string
          created_at?: string
          email?: string | null
          id?: string
          metadata?: NonNullable<Json>
          severity?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      travel_dna: {
        Row: {
          bed_pref: string | null
          budget_band: string | null
          created_at: string
          default_mood: string | null
          disliked: NonNullable<Json>
          driver_pref: NonNullable<Json>
          food_pref: NonNullable<Json>
          loved_stays: NonNullable<Json>
          music_pref: NonNullable<Json>
          noise_sensitivity: number
          notes: string | null
          pace: string | null
          pillow_pref: string | null
          room_pref: NonNullable<Json>
          temp_pref: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bed_pref?: string | null
          budget_band?: string | null
          created_at?: string
          default_mood?: string | null
          disliked?: NonNullable<Json>
          driver_pref?: NonNullable<Json>
          food_pref?: NonNullable<Json>
          loved_stays?: NonNullable<Json>
          music_pref?: NonNullable<Json>
          noise_sensitivity?: number
          notes?: string | null
          pace?: string | null
          pillow_pref?: string | null
          room_pref?: NonNullable<Json>
          temp_pref?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bed_pref?: string | null
          budget_band?: string | null
          created_at?: string
          default_mood?: string | null
          disliked?: NonNullable<Json>
          driver_pref?: NonNullable<Json>
          food_pref?: NonNullable<Json>
          loved_stays?: NonNullable<Json>
          music_pref?: NonNullable<Json>
          noise_sensitivity?: number
          notes?: string | null
          pace?: string | null
          pillow_pref?: string | null
          room_pref?: NonNullable<Json>
          temp_pref?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trip_comments: {
        Row: {
          author_name: string | null
          created_at: string
          id: string
          text: string
          update_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          created_at?: string
          id?: string
          text: string
          update_id: string
          user_id: string
        }
        Update: {
          author_name?: string | null
          created_at?: string
          id?: string
          text?: string
          update_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_comments_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "trip_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_followers: {
        Row: {
          created_at: string
          id: string
          trip_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          trip_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          trip_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_followers_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "shared_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_memories: {
        Row: {
          ai_highlights: Json | null
          ai_summary: string | null
          cover_image_url: string | null
          created_at: string
          destination: string | null
          end_date: string | null
          id: string
          is_favorite: boolean | null
          mood_snapshot: string | null
          start_date: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_highlights?: Json | null
          ai_summary?: string | null
          cover_image_url?: string | null
          created_at?: string
          destination?: string | null
          end_date?: string | null
          id?: string
          is_favorite?: boolean | null
          mood_snapshot?: string | null
          start_date?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_highlights?: Json | null
          ai_summary?: string | null
          cover_image_url?: string | null
          created_at?: string
          destination?: string | null
          end_date?: string | null
          id?: string
          is_favorite?: boolean | null
          mood_snapshot?: string | null
          start_date?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trip_plan_items: {
        Row: {
          created_at: string
          currency: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          kind: string
          metadata: NonNullable<Json>
          plan_id: string
          price: number | null
          scheduled_at: string | null
          sort_order: number
          status: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          kind: string
          metadata?: NonNullable<Json>
          plan_id: string
          price?: number | null
          scheduled_at?: string | null
          sort_order?: number
          status?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          kind?: string
          metadata?: NonNullable<Json>
          plan_id?: string
          price?: number | null
          scheduled_at?: string | null
          sort_order?: number
          status?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "trip_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_plans: {
        Row: {
          budget: number | null
          created_at: string
          destination: string
          end_date: string | null
          id: string
          start_date: string | null
          status: string
          summary: string | null
          total_estimate: number | null
          travelers: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          budget?: number | null
          created_at?: string
          destination: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: string
          summary?: string | null
          total_estimate?: number | null
          travelers?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          budget?: number | null
          created_at?: string
          destination?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          status?: string
          summary?: string | null
          total_estimate?: number | null
          travelers?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trip_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          update_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string
          id?: string
          update_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          update_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_reactions_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "trip_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_updates: {
        Row: {
          created_at: string
          id: string
          image_url: string | null
          location: string | null
          media_type: string | null
          media_urls: string[]
          mood: string | null
          text: string
          trip_id: string
          user_id: string
          weather: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_url?: string | null
          location?: string | null
          media_type?: string | null
          media_urls?: string[]
          mood?: string | null
          text: string
          trip_id: string
          user_id: string
          weather?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          image_url?: string | null
          location?: string | null
          media_type?: string | null
          media_urls?: string[]
          mood?: string | null
          text?: string
          trip_id?: string
          user_id?: string
          weather?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_updates_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "shared_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      user_locations: {
        Row: {
          accuracy: number | null
          city: string | null
          country: string | null
          created_at: string
          id: string
          latitude: number
          longitude: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          latitude: number
          longitude: number
          updated_at?: string
          user_id: string
        }
        Update: {
          accuracy?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          latitude?: number
          longitude?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_memory: {
        Row: {
          created_at: string
          id: string
          key: string
          kind: string
          updated_at: string
          user_id: string
          value: NonNullable<Json>
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          kind: string
          updated_at?: string
          user_id: string
          value: NonNullable<Json>
          weight?: number
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          kind?: string
          updated_at?: string
          user_id?: string
          value?: NonNullable<Json>
          weight?: number
        }
        Relationships: []
      }
      user_points: {
        Row: {
          balance: number
          created_at: string
          id: string
          lifetime_earned: number
          lifetime_redeemed: number
          tier: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          lifetime_earned?: number
          lifetime_redeemed?: number
          tier?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          lifetime_earned?: number
          lifetime_redeemed?: number
          tier?: string
          updated_at?: string
          user_id?: string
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
      user_trip_state: {
        Row: {
          context: NonNullable<Json>
          current_destination: string | null
          current_lat: number | null
          current_lng: number | null
          phase: Database["public"]["Enums"]["trip_phase"]
          trip_end_date: string | null
          trip_start_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          context?: NonNullable<Json>
          current_destination?: string | null
          current_lat?: number | null
          current_lng?: number | null
          phase?: Database["public"]["Enums"]["trip_phase"]
          trip_end_date?: string | null
          trip_start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          context?: NonNullable<Json>
          current_destination?: string | null
          current_lat?: number | null
          current_lng?: number | null
          phase?: Database["public"]["Enums"]["trip_phase"]
          trip_end_date?: string | null
          trip_start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      video_call_sessions: {
        Row: {
          assignment_id: string | null
          callee_id: string
          caller_id: string
          created_at: string
          ended_at: string | null
          id: string
          started_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          assignment_id?: string | null
          callee_id: string
          caller_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          started_at?: string | null
          status?: string
        }
        Update: {
          assignment_id?: string | null
          callee_id?: string
          caller_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_call_sessions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "delivery_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      video_call_signals: {
        Row: {
          created_at: string
          id: string
          sender_id: string
          session_id: string
          signal_data: NonNullable<Json>
          signal_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          sender_id: string
          session_id: string
          signal_data: NonNullable<Json>
          signal_type: string
        }
        Update: {
          created_at?: string
          id?: string
          sender_id?: string
          session_id?: string
          signal_data?: NonNullable<Json>
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_call_signals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "video_call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      welcome_rituals: {
        Row: {
          branding_voice: string | null
          business_id: string
          created_at: string
          energy_max: number
          energy_min: number
          id: string
          is_active: boolean
          mood_trigger: string[]
          name: string
          ritual_items: NonNullable<Json>
          updated_at: string
          usage_count: number
          welcome_message: string | null
        }
        ComputedFields: never
        Insert: {
          branding_voice?: string | null
          business_id: string
          created_at?: string
          energy_max?: number
          energy_min?: number
          id?: string
          is_active?: boolean
          mood_trigger?: string[]
          name: string
          ritual_items?: NonNullable<Json>
          updated_at?: string
          usage_count?: number
          welcome_message?: string | null
        }
        Update: {
          branding_voice?: string | null
          business_id?: string
          created_at?: string
          energy_max?: number
          energy_min?: number
          id?: string
          is_active?: boolean
          mood_trigger?: string[]
          name?: string
          ritual_items?: NonNullable<Json>
          updated_at?: string
          usage_count?: number
          welcome_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "welcome_rituals_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wishlist: {
        Row: {
          created_at: string
          destination_image: string | null
          destination_name: string
          id: string
          location: string | null
          price_from: number | null
          rating: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          destination_image?: string | null
          destination_name: string
          id?: string
          location?: string | null
          price_from?: number | null
          rating?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          destination_image?: string | null
          destination_name?: string
          id?: string
          location?: string | null
          price_from?: number | null
          rating?: number | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      award_points: {
        Args: { _amount: number; _reason: string; _reference?: string }
        Returns: undefined
      }
      get_or_create_direct_conversation: {
        Args: { _other_user: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      redeem_reward: { Args: { _reward_id: string }; Returns: string }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "business"
      booking_status:
        | "pending"
        | "confirmed"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "refunded"
      business_type:
        | "hotel"
        | "tour_guide"
        | "transport"
        | "agency"
        | "merchant"
      service_status: "draft" | "active" | "paused" | "archived"
      trip_phase: "planning" | "booked" | "traveling" | "completed"
      verification_status: "pending" | "basic" | "verified" | "premium"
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
      app_role: ["admin", "moderator", "user", "business"],
      booking_status: [
        "pending",
        "confirmed",
        "in_progress",
        "completed",
        "cancelled",
        "refunded",
      ],
      business_type: ["hotel", "tour_guide", "transport", "agency", "merchant"],
      service_status: ["draft", "active", "paused", "archived"],
      trip_phase: ["planning", "booked", "traveling", "completed"],
      verification_status: ["pending", "basic", "verified", "premium"],
    },
  },
} as const
