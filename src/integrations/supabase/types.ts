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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          new_value: Json | null
          old_value: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      business_settings: {
        Row: {
          address: string
          allow_credit_sales: boolean
          email: string
          id: boolean
          next_receipt_no: number
          phone: string
          receipt_footer: string
          receipt_prefix: string
          return_policy: string
          session_hours: number
          shop_name: string
          tax_enabled: boolean
          tax_name: string
          tax_rate: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          allow_credit_sales?: boolean
          email?: string
          id?: boolean
          next_receipt_no?: number
          phone?: string
          receipt_footer?: string
          receipt_prefix?: string
          return_policy?: string
          session_hours?: number
          shop_name?: string
          tax_enabled?: boolean
          tax_name?: string
          tax_rate?: number
          updated_at?: string
        }
        Update: {
          address?: string
          allow_credit_sales?: boolean
          email?: string
          id?: boolean
          next_receipt_no?: number
          phone?: string
          receipt_footer?: string
          receipt_prefix?: string
          return_policy?: string
          session_hours?: number
          shop_name?: string
          tax_enabled?: boolean
          tax_name?: string
          tax_rate?: number
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string
          created_at: string
          created_by: string | null
          email: string
          full_name: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          created_at?: string
          created_by?: string | null
          email?: string
          full_name: string
          id?: string
          phone: string
        }
        Update: {
          address?: string
          created_at?: string
          created_by?: string | null
          email?: string
          full_name?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      employee_sessions: {
        Row: {
          created_at: string
          distance_m: number | null
          expires_at: string | null
          id: string
          ip: string | null
          method: string
          reason: string | null
          revoked_at: string | null
          success: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          distance_m?: number | null
          expires_at?: string | null
          id?: string
          ip?: string | null
          method: string
          reason?: string | null
          revoked_at?: string | null
          success: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          distance_m?: number | null
          expires_at?: string | null
          id?: string
          ip?: string | null
          method?: string
          reason?: string | null
          revoked_at?: string | null
          success?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          description: string
          expense_date: string
          id: string
          payment_method: string
          recorded_by: string
          title: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: string
          created_at?: string
          description?: string
          expense_date?: string
          id?: string
          payment_method?: string
          recorded_by?: string
          title: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          description?: string
          expense_date?: string
          id?: string
          payment_method?: string
          recorded_by?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          entity: string | null
          entity_id: string | null
          id: string
          read_at: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string
          created_at?: string
          entity?: string | null
          entity_id?: string | null
          id?: string
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          received_by: string
          reference: string
          sale_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          received_by: string
          reference?: string
          sale_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          received_by?: string
          reference?: string
          sale_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      product_serial_numbers: {
        Row: {
          colour: string
          id: string
          imei1: string | null
          imei2: string | null
          product_id: string
          purchase_price: number
          receipt_id: string | null
          received_at: string
          sale_id: string | null
          selling_price: number | null
          serial_number: string | null
          sold_at: string | null
          status: string
          storage: string
          supplier_id: string | null
          warranty_days: number
        }
        ComputedFields: never
        Insert: {
          colour?: string
          id?: string
          imei1?: string | null
          imei2?: string | null
          product_id: string
          purchase_price?: number
          receipt_id?: string | null
          received_at?: string
          sale_id?: string | null
          selling_price?: number | null
          serial_number?: string | null
          sold_at?: string | null
          status?: string
          storage?: string
          supplier_id?: string | null
          warranty_days?: number
        }
        Update: {
          colour?: string
          id?: string
          imei1?: string | null
          imei2?: string | null
          product_id?: string
          purchase_price?: number
          receipt_id?: string | null
          received_at?: string
          sale_id?: string | null
          selling_price?: number | null
          serial_number?: string | null
          sold_at?: string | null
          status?: string
          storage?: string
          supplier_id?: string | null
          warranty_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_serial_numbers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_serial_numbers_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "stock_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_serial_numbers_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_serial_numbers_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode: string | null
          brand: string
          category_id: string
          colour: string
          condition: string
          created_at: string
          description: string
          id: string
          image_url: string | null
          low_stock: boolean | null
          min_stock: number
          model: string
          name: string
          purchase_price: number
          quantity: number
          ram: string
          selling_price: number
          sku: string
          status: string
          storage: string
          supplier_id: string | null
          track_serial: boolean
          updated_at: string
          warranty_days: number
          wholesale_price: number | null
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          brand?: string
          category_id: string
          colour?: string
          condition?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          low_stock?: never
          min_stock?: number
          model?: string
          name: string
          purchase_price?: number
          quantity?: number
          ram?: string
          selling_price?: number
          sku: string
          status?: string
          storage?: string
          supplier_id?: string | null
          track_serial?: boolean
          updated_at?: string
          warranty_days?: number
          wholesale_price?: number | null
        }
        Update: {
          barcode?: string | null
          brand?: string
          category_id?: string
          colour?: string
          condition?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          low_stock?: never
          min_stock?: number
          model?: string
          name?: string
          purchase_price?: number
          quantity?: number
          ram?: string
          selling_price?: number
          sku?: string
          status?: string
          storage?: string
          supplier_id?: string | null
          track_serial?: boolean
          updated_at?: string
          warranty_days?: number
          wholesale_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          can_give_discounts: boolean
          can_process_returns: boolean
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          can_give_discounts?: boolean
          can_process_returns?: boolean
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
        }
        Update: {
          active?: boolean
          can_give_discounts?: boolean
          can_process_returns?: boolean
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
        }
        Relationships: []
      }
      refund_items: {
        Row: {
          amount: number
          condition: string
          id: string
          inspected_at: string | null
          inspection_note: string
          product_id: string
          quantity: number
          refund_id: string
          restocked: boolean
          sale_item_id: string
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          condition: string
          id?: string
          inspected_at?: string | null
          inspection_note?: string
          product_id: string
          quantity: number
          refund_id: string
          restocked?: boolean
          sale_item_id: string
          unit_id?: string | null
        }
        Update: {
          amount?: number
          condition?: string
          id?: string
          inspected_at?: string | null
          inspection_note?: string
          product_id?: string
          quantity?: number
          refund_id?: string
          restocked?: boolean
          sale_item_id?: string
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refund_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_items_refund_id_fkey"
            columns: ["refund_id"]
            isOneToOne: false
            referencedRelation: "refunds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_items_sale_item_id_fkey"
            columns: ["sale_item_id"]
            isOneToOne: false
            referencedRelation: "sale_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "product_serial_numbers"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          created_at: string
          customer_id: string | null
          decided_at: string | null
          decided_by: string | null
          decision_note: string
          id: string
          reason: string
          refund_amount: number
          refund_method: string
          requested_by: string
          sale_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string
          id?: string
          reason: string
          refund_amount?: number
          refund_method?: string
          requested_by: string
          sale_id: string
          status?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string
          id?: string
          reason?: string
          refund_amount?: number
          refund_method?: string
          requested_by?: string
          sale_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          discount: number
          id: string
          imei: string | null
          line_total: number
          product_id: string
          product_name: string
          quantity: number
          returned_qty: number
          sale_id: string
          unit_cost: number
          unit_id: string | null
          unit_price: number
          warranty_days: number
        }
        ComputedFields: never
        Insert: {
          discount?: number
          id?: string
          imei?: string | null
          line_total: number
          product_id: string
          product_name: string
          quantity: number
          returned_qty?: number
          sale_id: string
          unit_cost: number
          unit_id?: string | null
          unit_price: number
          warranty_days?: number
        }
        Update: {
          discount?: number
          id?: string
          imei?: string | null
          line_total?: number
          product_id?: string
          product_name?: string
          quantity?: number
          returned_qty?: number
          sale_id?: string
          unit_cost?: number
          unit_id?: string | null
          unit_price?: number
          warranty_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "product_serial_numbers"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          amount_paid: number
          balance: number
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          client_ref: string
          created_at: string
          customer_id: string | null
          discount: number
          employee_id: string
          id: string
          receipt_no: string
          refunded_total: number
          status: string
          subtotal: number
          tax: number
          total: number
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          balance?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_ref: string
          created_at?: string
          customer_id?: string | null
          discount?: number
          employee_id: string
          id?: string
          receipt_no: string
          refunded_total?: number
          status?: string
          subtotal: number
          tax?: number
          total: number
        }
        Update: {
          amount_paid?: number
          balance?: number
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_ref?: string
          created_at?: string
          customer_id?: string | null
          discount?: number
          employee_id?: string
          id?: string
          receipt_no?: string
          refunded_total?: number
          status?: string
          subtotal?: number
          tax?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_locations: {
        Row: {
          access_code: string | null
          access_code_expires_at: string | null
          enforce_network: boolean
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          network_ip: string | null
          radius_m: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_code?: string | null
          access_code_expires_at?: string | null
          enforce_network?: boolean
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          network_ip?: string | null
          radius_m?: number
          updated_at?: string
        }
        Update: {
          access_code?: string | null
          access_code_expires_at?: string | null
          enforce_network?: boolean
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          network_ip?: string | null
          radius_m?: number
          updated_at?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          balance_after: number
          created_at: string
          id: string
          product_id: string
          quantity: number
          reason: string
          receipt_id: string | null
          refund_id: string | null
          sale_id: string | null
          type: string
          unit_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          created_at?: string
          id?: string
          product_id: string
          quantity: number
          reason: string
          receipt_id?: string | null
          refund_id?: string | null
          sale_id?: string | null
          type: string
          unit_id?: string | null
          user_id?: string
        }
        Update: {
          balance_after?: number
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          reason?: string
          receipt_id?: string | null
          refund_id?: string | null
          sale_id?: string | null
          type?: string
          unit_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "stock_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_refund_id_fkey"
            columns: ["refund_id"]
            isOneToOne: false
            referencedRelation: "refunds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "product_serial_numbers"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_receipt_items: {
        Row: {
          id: string
          product_id: string
          quantity: number
          receipt_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          product_id: string
          quantity: number
          receipt_id: string
          unit_cost: number
        }
        Update: {
          id?: string
          product_id?: string
          quantity?: number
          receipt_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_receipt_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_receipt_items_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "stock_receipts"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_receipts: {
        Row: {
          amount_paid: number
          created_by: string
          id: string
          notes: string
          received_at: string
          reference: string
          supplier_id: string | null
          total_cost: number
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          created_by?: string
          id?: string
          notes?: string
          received_at?: string
          reference?: string
          supplier_id?: string | null
          total_cost?: number
        }
        Update: {
          amount_paid?: number
          created_by?: string
          id?: string
          notes?: string
          received_at?: string
          reference?: string
          supplier_id?: string | null
          total_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_receipts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string
          contact_person: string
          created_at: string
          email: string
          id: string
          name: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          contact_person?: string
          created_at?: string
          email?: string
          id?: string
          name: string
          phone?: string
        }
        Update: {
          address?: string
          contact_person?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      unit_events: {
        Row: {
          created_at: string
          event: string
          from_status: string | null
          id: string
          note: string
          sale_id: string | null
          to_status: string
          unit_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event: string
          from_status?: string | null
          id?: string
          note?: string
          sale_id?: string | null
          to_status: string
          unit_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          event?: string
          from_status?: string | null
          id?: string
          note?: string
          sale_id?: string | null
          to_status?: string
          unit_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "unit_events_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_events_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "product_serial_numbers"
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _log: {
        Args: {
          _action: string
          _entity: string
          _entity_id: string
          _new: Json
          _old: Json
        }
        Returns: undefined
      }
      _notify: {
        Args: {
          _body: string
          _entity: string
          _entity_id: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      _stock_move: {
        Args: {
          _delta: number
          _product: string
          _reason: string
          _receipt: string
          _refund: string
          _sale: string
          _type: string
          _unit: string
        }
        Returns: number
      }
      add_payment: {
        Args: {
          _amount: number
          _method: string
          _reference: string
          _sale: string
        }
        Returns: undefined
      }
      adjust_stock: {
        Args: {
          _delta: number
          _product: string
          _reason: string
          _type: string
        }
        Returns: number
      }
      business_report: { Args: { _from: string; _to: string }; Returns: Json }
      can_operate: { Args: Record<PropertyKey, never>; Returns: boolean }
      cancel_sale: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      dashboard_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      decide_refund: {
        Args: { _approve: boolean; _id: string; _note: string }
        Returns: undefined
      }
      find_sale: { Args: { _receipt_no: string }; Returns: Json }
      get_sale: { Args: { _id: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      inspect_return_item: {
        Args: { _item: string; _note: string; _restock: boolean }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_customers: {
        Args: { _limit: number; _offset: number; _q: string }
        Returns: {
          address: string
          balance: number
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string
          purchases: number
          total_spent: number
        }[]
      }
      list_suppliers: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          balance: number
          contact_person: string
          email: string
          id: string
          name: string
          phone: string
          products: number
          purchases_total: number
        }[]
      }
      lookup_code: { Args: { _code: string }; Returns: Json }
      pay_supplier: {
        Args: { _amount: number; _receipt: string }
        Returns: undefined
      }
      pos_catalog: {
        Args: { _category: string; _limit: number; _offset: number; _q: string }
        Returns: {
          barcode: string
          brand: string
          category_id: string
          colour: string
          condition: string
          id: string
          image_url: string
          min_stock: number
          model: string
          name: string
          quantity: number
          ram: string
          selling_price: number
          sku: string
          storage: string
          track_serial: boolean
          warranty_days: number
          wholesale_price: number
        }[]
      }
      pos_units: {
        Args: { _product: string }
        Returns: {
          colour: string
          id: string
          imei1: string
          imei2: string
          selling_price: number
          serial_number: string
          storage: string
          warranty_days: number
        }[]
      }
      process_sale: { Args: { _p: Json }; Returns: string }
      receive_stock: { Args: { _p: Json }; Returns: string }
      request_return: { Args: { _p: Json }; Returns: string }
      set_unit_status: {
        Args: { _note: string; _status: string; _unit: string }
        Returns: undefined
      }
      shop_has_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      verify_presence: {
        Args: {
          _accuracy: number
          _code: string
          _ip: string
          _lat: number
          _lng: number
          _user: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "staff"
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
      app_role: ["admin", "staff"],
    },
  },
} as const
