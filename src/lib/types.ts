export type Status = 'red' | 'yellow' | 'green'

export interface Product {
  id: string
  name: string
  barcode: string | null
  category: string | null
}

export interface Batch {
  id: string
  product_id: string
  quantity: number
  unit_type: string
  expiration_date: string
  batch_number: string | null
  location: string | null
  created_by: string | null
  updated_by: string | null
  updated_at: string | null
  products?: Product | null
}

export interface Category {
  id: string
  name: string
}
