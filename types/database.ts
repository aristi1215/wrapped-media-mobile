export type DriverStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';
export type DriverCampaignStatus = 'assigned' | 'wrapped' | 'completed' | 'removed';
export type WrapType = 'full' | 'partial' | 'tablet';
export type GigPlatform = 'uber' | 'doordash' | 'skip' | 'lyft' | 'other';

export type Driver = {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  gig_platforms: GigPlatform[];
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  vehicle_color: string;
  vehicle_photo_url: string | null;
  avg_daily_hours: number;
  status: DriverStatus;
  created_at: string;
  updated_at: string;
};

export type Campaign = {
  id: string;
  name: string;
  brand_name: string;
  client_id: string | null;
  cities: string[];
  wrap_type: WrapType;
  start_date: string;
  end_date: string;
  driver_pay_monthly: number;
  budget: number | null;
  impressions_per_km: number;
  description: string | null;
  status: CampaignStatus;
  created_at: string;
};

export type DriverCampaign = {
  id: string;
  driver_id: string;
  campaign_id: string;
  status: DriverCampaignStatus;
  assigned_at: string;
  completed_at: string | null;
  campaign?: Campaign;
};

export type DriverCampaignInsert = {
  driver_id: string;
  campaign_id: string;
  status?: DriverCampaignStatus;
};

export type GpsSession = {
  id: string;
  driver_id: string;
  campaign_id: string | null;
  started_at: string;
  ended_at: string | null;
  total_km: number;
  total_points: number;
  estimated_impressions: number;
};

export type GpsPoint = {
  id?: string;
  session_id: string;
  driver_id: string;
  lat: number;
  lng: number;
  speed_kmh: number;
  accuracy_m: number;
  recorded_at: string;
};

export type Database = {
  public: {
    Tables: {
      drivers: {
        Row: Driver;
        Insert: Omit<Driver, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Driver, 'id' | 'created_at'>>;
        Relationships: [];
      };
      campaigns: {
        Row: Campaign;
        Insert: Omit<Campaign, 'id' | 'created_at'>;
        Update: Partial<Omit<Campaign, 'id' | 'created_at'>>;
        Relationships: [];
      };
      driver_campaigns: {
        Row: Omit<DriverCampaign, 'campaign'>;
        Insert: DriverCampaignInsert;
        Update: Partial<DriverCampaignInsert & { status: DriverCampaignStatus; completed_at: string }>;
        Relationships: [];
      };
      gps_sessions: {
        Row: GpsSession;
        Insert: Omit<GpsSession, 'id'>;
        Update: Partial<Omit<GpsSession, 'id'>>;
        Relationships: [];
      };
      gps_points: {
        Row: Required<GpsPoint>;
        Insert: Omit<GpsPoint, 'id'>;
        Update: Partial<Omit<GpsPoint, 'id'>>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
