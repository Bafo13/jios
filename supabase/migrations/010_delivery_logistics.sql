-- ============================================================
-- JIOS Phase 1 — Migration 010: Delivery & Logistics
-- Tables for fleet, vehicle checks, deliveries, and handover
-- ============================================================

-- VEHICLES TABLE
CREATE TABLE vehicles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  registration VARCHAR(20) NOT NULL,
  make VARCHAR(100),
  model VARCHAR(100),
  status VARCHAR(20) DEFAULT 'active', -- active, maintenance, inactive
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- DELIVERIES TABLE
CREATE TABLE deliveries (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  driver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  status delivery_status DEFAULT 'scheduled' NOT NULL,
  scheduled_date TIMESTAMPTZ NOT NULL,
  arrived_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- VEHICLE CHECKS TABLE
CREATE TABLE vehicle_checks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  check_type vehicle_check_type NOT NULL,
  exterior_photos TEXT[] NOT NULL,
  fuel_level fuel_level NOT NULL,
  odometer_reading INTEGER NOT NULL,
  is_safe_to_drive BOOLEAN NOT NULL,
  issues_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- LOADING RECORDS TABLE
CREATE TABLE loading_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  scanned_packages JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of package strings/objects
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- DELIVERY HANDOVERS TABLE
CREATE TABLE delivery_handovers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT, -- Usually Site Supervisor
  packages_received JSONB NOT NULL DEFAULT '[]'::jsonb,
  damaged_packages JSONB NOT NULL DEFAULT '[]'::jsonb,
  driver_signature TEXT,
  receiver_signature TEXT,
  both_confirmed_at TIMESTAMPTZ, -- Immutable timestamp when both sides agree
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- VEHICLE GPS EVENTS TABLE (IMMUTABLE LOG)
CREATE TABLE vehicle_gps_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  delivery_id UUID NOT NULL REFERENCES deliveries(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  status delivery_status NOT NULL,
  recorded_at TIMESTAMPTZ DEFAULT NOW()
);

-- INDEXES
CREATE INDEX idx_vehicles_org ON vehicles(org_id);
CREATE INDEX idx_deliveries_org ON deliveries(org_id);
CREATE INDEX idx_deliveries_project ON deliveries(project_id);
CREATE INDEX idx_deliveries_driver ON deliveries(driver_id);
CREATE INDEX idx_deliveries_status ON deliveries(status);
CREATE INDEX idx_vehicle_checks_delivery ON vehicle_checks(delivery_id);
CREATE INDEX idx_loading_records_delivery ON loading_records(delivery_id);
CREATE INDEX idx_delivery_handovers_delivery ON delivery_handovers(delivery_id);
CREATE INDEX idx_vehicle_gps_events_delivery ON vehicle_gps_events(delivery_id);

-- TRIGGERS FOR UPDATED_AT
CREATE TRIGGER set_updated_at_vehicles BEFORE UPDATE ON vehicles FOR EACH ROW EXECUTE FUNCTION update_modified_column();
CREATE TRIGGER set_updated_at_deliveries BEFORE UPDATE ON deliveries FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- RLS
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE loading_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE vehicle_gps_events ENABLE ROW LEVEL SECURITY;

-- RLS POLICIES FOR VEHICLES
CREATE POLICY "Users can view vehicles in their organization"
  ON vehicles FOR SELECT
  USING (org_id = (SELECT org_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Directors can insert/update vehicles"
  ON vehicles FOR ALL
  USING (
    org_id = (SELECT org_id FROM profiles WHERE id = auth.uid()) AND 
    (SELECT role FROM profiles WHERE id = auth.uid()) = 'director'
  );

-- RLS POLICIES FOR DELIVERIES
CREATE POLICY "Users can view deliveries in their organization"
  ON deliveries FOR SELECT
  USING (org_id = (SELECT org_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Directors/Supervisors can insert/update deliveries"
  ON deliveries FOR ALL
  USING (
    org_id = (SELECT org_id FROM profiles WHERE id = auth.uid()) AND 
    (SELECT role FROM profiles WHERE id = auth.uid()) IN ('director', 'supervisor')
  );

CREATE POLICY "Drivers can update their assigned deliveries"
  ON deliveries FOR UPDATE
  USING (driver_id = auth.uid());

-- RLS POLICIES FOR VEHICLE CHECKS
CREATE POLICY "Users can view checks for their org's deliveries"
  ON vehicle_checks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = vehicle_checks.delivery_id 
      AND d.org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Drivers can insert checks for their deliveries"
  ON vehicle_checks FOR INSERT
  WITH CHECK (driver_id = auth.uid());

-- RLS POLICIES FOR LOADING RECORDS
CREATE POLICY "Users can view loading for their org's deliveries"
  ON loading_records FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = loading_records.delivery_id 
      AND d.org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Drivers can insert loading records for their deliveries"
  ON loading_records FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = loading_records.delivery_id 
      AND d.driver_id = auth.uid()
    )
  );

-- RLS POLICIES FOR DELIVERY HANDOVERS
CREATE POLICY "Users can view handovers for their org's deliveries"
  ON delivery_handovers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = delivery_handovers.delivery_id 
      AND d.org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Drivers can insert/update handovers"
  ON delivery_handovers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = delivery_handovers.delivery_id 
      AND d.driver_id = auth.uid()
    )
  );

CREATE POLICY "Supervisors can update handovers (signing)"
  ON delivery_handovers FOR UPDATE
  USING (
    receiver_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM deliveries d 
      JOIN projects p ON d.project_id = p.id
      WHERE d.id = delivery_handovers.delivery_id 
      AND p.supervisor_id = auth.uid()
    )
  );

-- RLS POLICIES FOR GPS EVENTS
CREATE POLICY "Users can view GPS events for their org's deliveries"
  ON vehicle_gps_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = vehicle_gps_events.delivery_id 
      AND d.org_id = (SELECT org_id FROM profiles WHERE id = auth.uid())
    )
  );

CREATE POLICY "Drivers can insert GPS events for their deliveries"
  ON vehicle_gps_events FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM deliveries d 
      WHERE d.id = vehicle_gps_events.delivery_id 
      AND d.driver_id = auth.uid()
    )
  );
