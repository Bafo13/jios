// ============================================================
// JIOS — useDelivery Hook
// Data fetching, mutations for vehicle checks and delivery tracking
// ============================================================

import { useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import type { 
  Delivery, 
  VehicleCheckType, 
  FuelLevel, 
  DeliveryStatus,
  Vehicle
} from '../types/deliveryTypes';

export function useDelivery() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch all vehicles for the org (used by supervisors/directors to assign deliveries)
  const fetchVehicles = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('status', 'active');
      
      if (error) throw error;
      return data as Vehicle[];
    } catch (err: any) {
      console.error('[useDelivery] fetchVehicles error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch deliveries assigned to the current driver
  const fetchMyDeliveries = useCallback(async (status?: DeliveryStatus) => {
    if (!user) return [];
    setIsLoading(true);
    try {
      let query = supabase
        .from('deliveries')
        .select(`
          *,
          projects ( id, name, address ),
          vehicles ( id, registration, make, model ),
          profiles ( id, first_name, last_name )
        `)
        .eq('driver_id', user.id)
        .order('scheduled_date', { ascending: true });

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Delivery[];
    } catch (err: any) {
      console.error('[useDelivery] fetchMyDeliveries error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Fetch all deliveries for the org (for supervisors)
  const fetchAllDeliveries = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('deliveries')
        .select(`
          *,
          projects ( id, name, address ),
          vehicles ( id, registration, make, model ),
          profiles!driver_id ( id, first_name, last_name )
        `)
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      return data as Delivery[];
    } catch (err: any) {
      console.error('[useDelivery] fetchAllDeliveries error:', err);
      setError(err.message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Submit vehicle check
  const submitVehicleCheck = useCallback(async (
    deliveryId: string, 
    checkType: VehicleCheckType,
    exteriorPhotos: string[],
    fuelLevel: FuelLevel,
    odometerReading: number,
    isSafeToDrive: boolean,
    issuesNotes?: string
  ) => {
    if (!user) return false;
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('vehicle_checks')
        .insert({
          delivery_id: deliveryId,
          driver_id: user.id,
          check_type: checkType,
          exterior_photos: exteriorPhotos,
          fuel_level: fuelLevel,
          odometer_reading: odometerReading,
          is_safe_to_drive: isSafeToDrive,
          issues_notes: issuesNotes || null
        });

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useDelivery] submitVehicleCheck error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Update delivery status
  const updateDeliveryStatus = useCallback(async (
    deliveryId: string, 
    status: DeliveryStatus,
    arrivedAt?: boolean
  ) => {
    setIsLoading(true);
    try {
      const updates: any = { status };
      if (arrivedAt) {
        updates.arrived_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('deliveries')
        .update(updates)
        .eq('id', deliveryId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useDelivery] updateDeliveryStatus error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Submit loading record
  const submitLoadingRecord = useCallback(async (
    deliveryId: string,
    scannedPackages: string[]
  ) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('loading_records')
        .insert({
          delivery_id: deliveryId,
          scanned_packages: scannedPackages
        });

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useDelivery] submitLoadingRecord error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Log GPS event
  const logGpsEvent = useCallback(async (
    deliveryId: string,
    lat: number,
    lng: number,
    status: DeliveryStatus
  ) => {
    try {
      await supabase
        .from('vehicle_gps_events')
        .insert({
          delivery_id: deliveryId,
          lat,
          lng,
          status
        });
    } catch (err: any) {
      console.error('[useDelivery] logGpsEvent error:', err);
      // Fail silently for background GPS
    }
  }, []);

  // Submit Handover (Driver side)
  const submitHandover = useCallback(async (
    deliveryId: string,
    receiverId: string,
    packagesReceived: string[],
    damagedPackages: string[],
    driverSignature: string
  ) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('delivery_handovers')
        .insert({
          delivery_id: deliveryId,
          receiver_id: receiverId,
          packages_received: packagesReceived,
          damaged_packages: damagedPackages,
          driver_signature: driverSignature
        });

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useDelivery] submitHandover error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Supervisor signs handover
  const signHandover = useCallback(async (
    handoverId: string,
    receiverSignature: string
  ) => {
    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('delivery_handovers')
        .update({
          receiver_signature: receiverSignature,
          both_confirmed_at: new Date().toISOString()
        })
        .eq('id', handoverId);

      if (error) throw error;
      return true;
    } catch (err: any) {
      console.error('[useDelivery] signHandover error:', err);
      setError(err.message);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    isLoading,
    error,
    fetchVehicles,
    fetchMyDeliveries,
    fetchAllDeliveries,
    submitVehicleCheck,
    updateDeliveryStatus,
    submitLoadingRecord,
    logGpsEvent,
    submitHandover,
    signHandover
  };
}
