export type DeliveryStatus = 
  | 'scheduled'
  | 'loading'
  | 'in_transit'
  | 'arrived'
  | 'confirming'
  | 'complete'
  | 'failed';

export type VehicleCheckType = 'pre_departure' | 'return';

export type FuelLevel = 'full' | 'three_quarter' | 'half' | 'quarter' | 'low';

export interface Vehicle {
  id: string;
  org_id: string;
  registration: string;
  make: string | null;
  model: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Delivery {
  id: string;
  org_id: string;
  project_id: string;
  vehicle_id: string;
  driver_id: string;
  status: DeliveryStatus;
  scheduled_date: string;
  arrived_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  
  // Joined fields
  projects?: {
    id: string;
    name: string;
    address: string;
  };
  vehicles?: {
    id: string;
    registration: string;
  };
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
  };
}

export interface VehicleCheck {
  id: string;
  delivery_id: string;
  driver_id: string;
  check_type: VehicleCheckType;
  exterior_photos: string[];
  fuel_level: FuelLevel;
  odometer_reading: number;
  is_safe_to_drive: boolean;
  issues_notes: string | null;
  created_at: string;
}

export interface LoadingRecord {
  id: string;
  delivery_id: string;
  scanned_packages: any;
  created_at: string;
}

export interface DeliveryHandover {
  id: string;
  delivery_id: string;
  receiver_id: string;
  packages_received: any;
  damaged_packages: any;
  driver_signature: string | null;
  receiver_signature: string | null;
  both_confirmed_at: string | null;
  created_at: string;
}

export interface VehicleGpsEvent {
  id: string;
  delivery_id: string;
  lat: number;
  lng: number;
  status: DeliveryStatus;
  recorded_at: string;
}
