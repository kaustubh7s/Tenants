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
        commonAreaElectricityRate: 8,
        hasElectricityMeter: true,
      },
      {
        id: 'prop_2',
        name: 'Property 2',
        address: '',
        totalFloors: 1,
        mainMeterNumber: '',
        commonAreaElectricityRate: 8,
        hasElectricityMeter: false,
      },
      {
        id: 'prop_3',
        name: 'Property 3',
        address: '',
        totalFloors: 1,
        mainMeterNumber: '',
        commonAreaElectricityRate: 10,
        hasElectricityMeter: false,
      },
    ],
    rooms: [],
    tenants: [],
    invoices: [],
    payments: [],
    expenses: [],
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
