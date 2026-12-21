(function (global) {
  'use strict';

  function daysAgoIso(daysAgo) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  global.SERVISINKITA_DEFAULT_REMINDERS = {
    oilMonths: 2,
    oilKm: 2000,
    serviceMonths: 6,
    serviceKm: 6000
  };

  // Data contoh (dummy) untuk demo penggunaan Servisinkita di GitHub Pages.
  // Pengguna dapat langsung menghapus data contoh atau mengimpor file backup JSON pribadi.
  global.SERVISINKITA_SEED = {
    vehicles: [
      {
        id: 'veh-demo-motor',
        name: 'Motor Harian (Contoh)',
        type: 'Motor',
        plate: 'B 1234 XYZ',
        notes: 'Contoh catatan unit: arsip foto nota & STNK disimpan di folder cloud pribadi.',
        reminders: { oilMonths: 2, oilKm: 2000, serviceMonths: 6, serviceKm: 6000 }
      },
      {
        id: 'veh-demo-mobil',
        name: 'Mobil Keluarga (Contoh)',
        type: 'Mobil',
        plate: 'D 5678 ABC',
        notes: 'Contoh kendaraan kedua untuk mencatat servis berkala mobil keluarga.',
        reminders: { oilMonths: 6, oilKm: 5000, serviceMonths: 12, serviceKm: 10000 }
      }
    ],
    todos: [
      {
        id: 'pr-demo-1',
        vehicleId: 'veh-demo-motor',
        text: 'Cek ketebalan kampas rem belakang',
        createdAt: daysAgoIso(25),
        done: false
      },
      {
        id: 'pr-demo-2',
        vehicleId: 'veh-demo-motor',
        text: 'Ganti filter udara saat servis berikutnya',
        createdAt: daysAgoIso(12),
        done: false
      },
      {
        id: 'pr-demo-3',
        vehicleId: 'veh-demo-mobil',
        text: 'Ganti karet wiper depan mulai berdecit',
        createdAt: daysAgoIso(8),
        done: false
      }
    ],
    logs: [
      {
        id: 'log-demo-1',
        vehicleId: 'veh-demo-motor',
        date: daysAgoIso(70),
        odometer: 18400,
        notes: 'Contoh pengingat ganti oli yang sudah jatuh tempo.',
        tags: ['oil'],
        items: [
          { name: 'Ganti oli mesin 10W-30', cost: 60000 },
          { name: 'Oli gardan', cost: 18000 }
        ]
      },
      {
        id: 'log-demo-2',
        vehicleId: 'veh-demo-motor',
        date: daysAgoIso(120),
        odometer: 17100,
        notes: 'Servis berkala di bengkel langganan.',
        tags: ['service'],
        items: [
          { name: 'Service injeksi', cost: 95000 },
          { name: 'Bersihkan CVT', cost: 55000 },
          { name: 'Ganti busi', cost: 30000 }
        ]
      },
      {
        id: 'log-demo-3',
        vehicleId: 'veh-demo-motor',
        date: daysAgoIso(240),
        odometer: 15200,
        notes: '',
        tags: [],
        items: [
          { name: 'Ban luar belakang tubeless', cost: 225000 },
          { name: 'Jasa pasang ban', cost: 20000 }
        ]
      },
      {
        id: 'log-demo-4',
        vehicleId: 'veh-demo-mobil',
        date: daysAgoIso(40),
        odometer: 42500,
        notes: 'Contoh jadwal pengingat yang masih aman.',
        tags: ['oil', 'service'],
        items: [
          { name: 'Ganti oli mesin 4L', cost: 340000 },
          { name: 'Filter oli', cost: 45000 },
          { name: 'Service berkala & cek rem', cost: 150000 }
        ]
      }
    ]
  };
})(window);
