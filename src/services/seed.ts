import type { RentFlowState } from '../types/domain';

export function createLiveState(): RentFlowState {
  return {
    properties: [
      {
        id: 'prop_1',
        name: 'Property 1',
        address: '',
        totalFloors: 1,
        mainMeterNumber: '',
        commonAreaElectricityRate: 11,
        hasElectricityMeter: true,
      },
      {
        id: 'prop_2',
        name: 'Property 2',
        address: '',
        totalFloors: 1,
        mainMeterNumber: '',
        commonAreaElectricityRate: 11,
        hasElectricityMeter: false,
      },
      {
        id: 'prop_3',
        name: 'Property 3',
        address: '',
        totalFloors: 1,
        mainMeterNumber: '',
        commonAreaElectricityRate: 11,
        hasElectricityMeter: false,
      },
    ],
    rooms: [],
    tenants: [],
    invoices: [],
    payments: [],
    expenses: [],
    meterReadings: [],
    settings: {
      landlordName: '',
      landlordPhone: '',
      landlordUpiId: '',
      landlordPan: '',
      currency: 'INR',
      defaultLateFee: 500,
      theme: 'light',
    },
  };
}
