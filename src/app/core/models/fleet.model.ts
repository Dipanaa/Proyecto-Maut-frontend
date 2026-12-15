export type DriverStatus = 'DISPONIBLE' | 'EN_RUTA' | 'INACTIVO';

export type VehicleStatus = 'DISPONIBLE' | 'EN_RUTA' | 'MANTENIMIENTO';

export interface Driver {
  id: string;
  fullName: string;
  rut: string;
  phone: string;
  licenseClass: string;
  licenseExpiry: string;
  status: DriverStatus;
  defaultVehiclePlate: string | null;
}

export interface Vehicle {
  id: string;
  plate: string;
  brandModel: string;
  type: string;
  capacityTons: number;
  technicalReviewExpiry: string;
  status: VehicleStatus;
}

export interface CreateDriverInput {
  fullName: string;
  rut: string;
  phone: string;
  licenseClass: string;
  licenseExpiry: string;
}

export interface CreateVehicleInput {
  plate: string;
  brandModel: string;
  type: string;
  capacityTons: number;
  technicalReviewExpiry: string;
}
