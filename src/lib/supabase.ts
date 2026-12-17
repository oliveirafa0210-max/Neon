import { createClient } from '@supabase/supabase-js'

// A URL base do projeto é sem o sufixo /rest/v1/ (o cliente já o adiciona).
export const SUPABASE_URL = 'https://ofcrlvjatfppviaaarxd.supabase.co'
export const SUPABASE_ANON_KEY = 'sb_publishable_hF306NP_U1vJWytlTT88hA_6Rnpan51'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
