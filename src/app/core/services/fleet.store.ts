import { Injectable, computed, signal } from '@angular/core';
import { INITIAL_DRIVERS, INITIAL_VEHICLES } from '../mocks/fleet.dummy';
import {
  CreateDriverInput,
  CreateVehicleInput,
  Driver,
  DriverStatus,
  Vehicle,
  VehicleStatus,
} from '../models/fleet.model';

@Injectable({ providedIn: 'root' })
export class FleetStore {
  private readonly _drivers = signal<Driver[]>(INITIAL_DRIVERS);
  private readonly _vehicles = signal<Vehicle[]>(INITIAL_VEHICLES);

  readonly drivers = this._drivers.asReadonly();
  readonly vehicles = this._vehicles.asReadonly();

  readonly availableDrivers = computed(() =>
    this._drivers().filter((driver) => driver.status === 'DISPONIBLE'),
  );

  readonly availableVehicles = computed(() =>
    this._vehicles().filter((vehicle) => vehicle.status === 'DISPONIBLE'),
  );

  readonly summary = computed(() => {
    const drivers = this._drivers();
    const vehicles = this._vehicles();

    return {
      totalDrivers: drivers.length,
      availableDrivers: drivers.filter((d) => d.status === 'DISPONIBLE').length,
      driversOnRoute: drivers.filter((d) => d.status === 'EN_RUTA').length,
      inactiveDrivers: drivers.filter((d) => d.status === 'INACTIVO').length,
      totalVehicles: vehicles.length,
      availableVehicles: vehicles.filter((v) => v.status === 'DISPONIBLE').length,
      vehiclesOnRoute: vehicles.filter((v) => v.status === 'EN_RUTA').length,
      vehiclesInMaintenance: vehicles.filter((v) => v.status === 'MANTENIMIENTO').length,
    };
  });

  getDriverById(driverId: string | null): Driver | undefined {
    if (!driverId) return undefined;
    return this._drivers().find((d) => d.id === driverId);
  }

  getVehicleByPlate(plate: string | null): Vehicle | undefined {
    if (!plate) return undefined;
    return this._vehicles().find((v) => v.plate === plate);
  }

  setDriverStatus(driverId: string, status: DriverStatus): void {
    this._drivers.update((list) =>
      list.map((driver) => (driver.id === driverId ? { ...driver, status } : driver)),
    );
  }

  setVehicleStatus(plate: string, status: VehicleStatus): void {
    this._vehicles.update((list) =>
      list.map((vehicle) => (vehicle.plate === plate ? { ...vehicle, status } : vehicle)),
    );
  }

  addDriver(input: CreateDriverInput): Driver {
    const nextIndex = this._drivers().length + 1;
    const created: Driver = {
      id: `drv-${Date.now()}-${nextIndex}`,
      fullName: input.fullName.trim(),
      rut: input.rut.trim(),
      phone: input.phone.trim(),
      licenseClass: input.licenseClass.trim(),
      licenseExpiry: input.licenseExpiry,
      status: 'DISPONIBLE',
      defaultVehiclePlate: null,
    };

    this._drivers.update((list) => [created, ...list]);
    return created;
  }

  addVehicle(input: CreateVehicleInput): Vehicle {
    const nextIndex = this._vehicles().length + 1;
    const created: Vehicle = {
      id: `veh-${Date.now()}-${nextIndex}`,
      plate: input.plate.trim().toUpperCase(),
      brandModel: input.brandModel.trim(),
      type: input.type.trim(),
      capacityTons: Number(input.capacityTons),
      technicalReviewExpiry: input.technicalReviewExpiry,
      status: 'DISPONIBLE',
    };

    this._vehicles.update((list) => [created, ...list]);
    return created;
  }
}
