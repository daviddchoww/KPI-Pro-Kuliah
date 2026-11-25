import type {
  AuditLog,
  Contribution,
  Employee,
  KpiAssessment,
  KpiCriteria,
  ManHourEntry,
  Project,
  ProjectAssignment,
  ProjectPhase,
} from '@/data/types';

// --- ID tetap agar seed mudah dirujuk & didebug ---
export const SEED_EMPLOYEE_IDS = {
  budi: '11111111-1111-4111-8111-111111111111',
  siti: '22222222-2222-4222-8222-222222222222',
  andi: '33333333-3333-4333-8333-333333333333',
  dewi: '44444444-4444-4444-8444-444444444444',
  rizky: '55555555-5555-4555-8555-555555555555',
} as const;

export const SEED_PROJECT_IDS = {
  ecommerce: 'a1111111-1111-4111-8111-111111111111',
  mobileHr: 'a2222222-2222-4222-8222-222222222222',
  dashboard: 'a3333333-3333-4333-8333-333333333333',
} as const;

function buildEmployees(): Employee[] {
  return [
    {
      id: SEED_EMPLOYEE_IDS.budi,
      nama: 'Budi Santoso',
      email: 'budi@company.com',
      posisi: 'Frontend Developer',
      departemen: 'Engineering',
      role: 'employee',
      tanggalBergabung: '2023-03-01',
      authUserId: null,
    },
    {
      id: SEED_EMPLOYEE_IDS.siti,
      nama: 'Siti Rahayu',
      email: 'siti@company.com',
      posisi: 'Backend Developer',
      departemen: 'Engineering',
      role: 'employee',
      tanggalBergabung: '2023-06-15',
      authUserId: null,
    },
    {
      id: SEED_EMPLOYEE_IDS.andi,
      nama: 'Andi Wijaya',
      email: 'andi@company.com',
      posisi: 'QA Engineer',
      departemen: 'Quality',
      role: 'employee',
      tanggalBergabung: '2023-09-10',
      authUserId: null,
    },
    {
      id: SEED_EMPLOYEE_IDS.dewi,
      nama: 'Dewi Kusuma',
      email: 'dewi@company.com',
      posisi: 'Project Manager',
      departemen: 'Management',
      role: 'manager',
      tanggalBergabung: '2023-01-10',
      authUserId: null,
    },
    {
      id: SEED_EMPLOYEE_IDS.rizky,
      nama: 'Rizky Pratama',
      email: 'rizky@company.com',
      posisi: 'UI/UX Designer',
      departemen: 'Design',
      role: 'employee',
      tanggalBergabung: '2024-02-20',
      authUserId: null,
    },
  ];
}

function buildProjects(): Project[] {
  return [
    {
      id: SEED_PROJECT_IDS.ecommerce,
      nama: 'Sistem E-Commerce Toko Online',
      deskripsi:
        'Pengembangan platform e-commerce untuk penjualan produk online, mencakup katalog, keranjang, dan pembayaran.',
      status: 'Ongoing',
      managerId: SEED_EMPLOYEE_IDS.dewi,
      tanggalMulai: '2024-11-01',
      tanggalSelesai: null,
      deadline: '2025-06-30',
      qualityScore: 95,
      teamPerformance: 80,
      issueHandling: 100,
      completionRate: 55,
      memberIds: [
        SEED_EMPLOYEE_IDS.budi,
        SEED_EMPLOYEE_IDS.siti,
        SEED_EMPLOYEE_IDS.andi,
        SEED_EMPLOYEE_IDS.rizky,
      ],
      createdAt: '2024-11-01T09:00:00.000Z',
    },
    {
      id: SEED_PROJECT_IDS.mobileHr,
      nama: 'Aplikasi Mobile HR Internal',
      deskripsi: 'Aplikasi mobile untuk pengajuan cuti, absensi, dan slip gaji karyawan.',
      status: 'Ongoing',
      managerId: SEED_EMPLOYEE_IDS.dewi,
      tanggalMulai: '2024-10-01',
      tanggalSelesai: null,
      deadline: '2025-03-31',
      qualityScore: 88,
      teamPerformance: 85,
      issueHandling: 90,
      completionRate: 90,
      memberIds: [SEED_EMPLOYEE_IDS.budi, SEED_EMPLOYEE_IDS.siti],
      createdAt: '2024-10-01T09:00:00.000Z',
    },
    {
      id: SEED_PROJECT_IDS.dashboard,
      nama: 'Dashboard Analytics Data',
      deskripsi: 'Dashboard internal untuk visualisasi data penjualan dan operasional perusahaan.',
      status: 'Planning',
      managerId: SEED_EMPLOYEE_IDS.dewi,
      tanggalMulai: null,
      tanggalSelesai: null,
      deadline: '2025-09-30',
      qualityScore: 0,
      teamPerformance: 0,
      issueHandling: 0,
      completionRate: 5,
      memberIds: [SEED_EMPLOYEE_IDS.andi, SEED_EMPLOYEE_IDS.rizky],
      createdAt: '2025-08-01T09:00:00.000Z',
    },
  ];
}

function buildPhases(): ProjectPhase[] {
  return [
    {
      id: 'b1111111-1111-4111-8111-111111111111',
      projectId: SEED_PROJECT_IDS.ecommerce,
      nama: 'Front End',
      bobot: 40,
      picId: SEED_EMPLOYEE_IDS.budi,
      deadline: '2025-04-30',
      status: 'In Progress',
      progress: 70,
      nilai: null,
      jumlahLaporanDinilai: 0,
    },
    {
      id: 'b2222222-2222-4222-8222-222222222222',
      projectId: SEED_PROJECT_IDS.ecommerce,
      nama: 'Back End',
      bobot: 40,
      picId: SEED_EMPLOYEE_IDS.siti,
      deadline: '2025-05-15',
      status: 'In Progress',
      progress: 50,
      nilai: null,
      jumlahLaporanDinilai: 0,
    },
    {
      id: 'b3333333-3333-4333-8333-333333333333',
      projectId: SEED_PROJECT_IDS.ecommerce,
      nama: 'QA',
      bobot: 20,
      picId: SEED_EMPLOYEE_IDS.andi,
      deadline: '2025-06-15',
      status: 'Not Started',
      progress: 0,
      nilai: null,
      jumlahLaporanDinilai: 0,
    },
  ];
}

function buildManHours(): ManHourEntry[] {
  return [
    {
      id: 'c1111111-1111-4111-8111-111111111111',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.budi,
      tanggal: '2024-11-10',
      jam: 8,
      keterangan: 'Implementasi halaman katalog produk.',
    },
    {
      id: 'c2222222-2222-4222-8222-222222222222',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.siti,
      tanggal: '2024-12-05',
      jam: 6.5,
      keterangan: 'Integrasi API pembayaran.',
    },
    {
      id: 'c3333333-3333-4333-8333-333333333333',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.andi,
      tanggal: '2025-01-20',
      jam: 4,
      keterangan: 'Regression testing modul pembayaran.',
    },
  ];
}

function buildContributions(): Contribution[] {
  return [
    {
      id: 'd1111111-1111-4111-8111-111111111111',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.budi,
      persentase: 35,
    },
    {
      id: 'd1111111-2222-4222-8222-222222222222',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.siti,
      persentase: 30,
    },
    {
      id: 'd1111111-3333-4333-8333-333333333333',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.andi,
      persentase: 20,
    },
    {
      id: 'd1111111-4444-4444-8444-444444444444',
      projectId: SEED_PROJECT_IDS.ecommerce,
      employeeId: SEED_EMPLOYEE_IDS.rizky,
      persentase: 15,
    },
    {
      id: 'd2222222-1111-4111-8111-111111111111',
      projectId: SEED_PROJECT_IDS.mobileHr,
      employeeId: SEED_EMPLOYEE_IDS.budi,
      persentase: 60,
    },
    {
      id: 'd2222222-2222-4222-8222-222222222222',
      projectId: SEED_PROJECT_IDS.mobileHr,
      employeeId: SEED_EMPLOYEE_IDS.siti,
      persentase: 40,
    },
    {
      id: 'd3333333-1111-4111-8111-111111111111',
      projectId: SEED_PROJECT_IDS.dashboard,
      employeeId: SEED_EMPLOYEE_IDS.andi,
      persentase: 50,
    },
    {
      id: 'd3333333-2222-4222-8222-222222222222',
      projectId: SEED_PROJECT_IDS.dashboard,
      employeeId: SEED_EMPLOYEE_IDS.rizky,
      persentase: 50,
    },
  ];
}

function buildCriteria(): KpiCriteria[] {
  return [
    {
      id: 'e1111111-1111-4111-8111-111111111111',
      nama: 'Kecepatan Kerja',
      deskripsi: 'Apakah karyawan menyelesaikan tugas tepat waktu atau sering terlambat?',
      tipe: 'hardskill',
      skorMaks: 100,
      aktif: true,
      urutan: 1,
    },
    {
      id: 'e1111111-2222-4222-8222-222222222222',
      nama: 'Kualitas Hasil Kerja',
      deskripsi: 'Apakah output pekerjaan memenuhi standar kualitas yang ditetapkan?',
      tipe: 'hardskill',
      skorMaks: 100,
      aktif: true,
      urutan: 2,
    },
    {
      id: 'e1111111-3333-4333-8333-333333333333',
      nama: 'Tingkat Error/Bug',
      deskripsi: 'Seberapa banyak error atau bug yang dihasilkan dalam pekerjaan?',
      tipe: 'hardskill',
      skorMaks: 100,
      aktif: true,
      urutan: 3,
    },
    {
      id: 'e1111111-4444-4444-8444-444444444444',
      nama: 'Penguasaan Teknologi',
      deskripsi: 'Seberapa baik karyawan menguasai tools dan teknologi yang digunakan?',
      tipe: 'hardskill',
      skorMaks: 100,
      aktif: true,
      urutan: 4,
    },
    {
      id: 'e2222222-1111-4111-8111-111111111111',
      nama: 'Komunikasi',
      deskripsi: 'Kemampuan berkomunikasi dengan tim dan stakeholder',
      tipe: 'softskill',
      skorMaks: 100,
      aktif: true,
      urutan: 1,
    },
    {
      id: 'e2222222-2222-4222-8222-222222222222',
      nama: 'Kerja Tim',
      deskripsi: 'Kemampuan bekerja sama dan berkolaborasi dalam tim',
      tipe: 'softskill',
      skorMaks: 100,
      aktif: true,
      urutan: 2,
    },
    {
      id: 'e2222222-3333-4333-8333-333333333333',
      nama: 'Inisiatif & Kreativitas',
      deskripsi: 'Apakah karyawan aktif memberikan ide dan solusi?',
      tipe: 'softskill',
      skorMaks: 100,
      aktif: true,
      urutan: 3,
    },
    {
      id: 'e2222222-4444-4444-8444-444444444444',
      nama: 'Adaptabilitas',
      deskripsi: 'Kemampuan beradaptasi dengan perubahan dan situasi baru',
      tipe: 'softskill',
      skorMaks: 100,
      aktif: true,
      urutan: 4,
    },
  ];
}

function buildAssessments(criteria: KpiCriteria[]): KpiAssessment[] {
  return [
    {
      id: 'f1111111-1111-4111-8111-111111111111',
      employeeId: SEED_EMPLOYEE_IDS.siti,
      penilaiId: SEED_EMPLOYEE_IDS.dewi,
      periode: 'Q1 2025',
      projectId: SEED_PROJECT_IDS.ecommerce,
      scores: criteria.map((c) => ({ criteriaId: c.id, nilai: 96, catatan: '' })),
      totalScore: 96,
      rating: 'Top Performer',
      strength: 'Penguasaan teknologi backend sangat baik dan konsisten memenuhi deadline.',
      weakness: 'Perlu lebih proaktif berbagi progres ke tim non-teknis.',
      recommendation: 'Ikutkan pelatihan leadership untuk persiapan jenjang senior.',
      createdAt: '2025-01-15T10:00:00.000Z',
    },
  ];
}

function buildAuditLog(): AuditLog[] {
  return [
    {
      id: '01111111-1111-4111-8111-111111111111',
      entitas: 'Project',
      entitasId: SEED_PROJECT_IDS.ecommerce,
      userEmail: 'dewi@company.com',
      waktu: '2024-11-02T08:00:00.000Z',
      fieldDiubah: 'manager_id',
      nilaiLama: null,
      nilaiBaru: 'Dewi Kusuma',
    },
    {
      id: '02222222-2222-4222-8222-222222222222',
      entitas: 'Project',
      entitasId: SEED_PROJECT_IDS.ecommerce,
      userEmail: 'dewi@company.com',
      waktu: '2024-11-05T08:00:00.000Z',
      fieldDiubah: 'member_ids',
      nilaiLama: 'Budi Santoso, Siti Rahayu, Andi Wijaya',
      nilaiBaru: 'Budi Santoso, Siti Rahayu, Andi Wijaya, Rizky Pratama',
    },
  ];
}

// Penugasan awal = anggota tim seed, masuk sejak tanggal mulai project.
function buildAssignments(projects: Project[]): ProjectAssignment[] {
  return projects.flatMap((p) =>
    p.memberIds.map((employeeId) => ({
      id: crypto.randomUUID(),
      projectId: p.id,
      employeeId,
      tanggalMasuk: p.tanggalMulai ?? p.createdAt.slice(0, 10),
      tanggalKeluar: null,
      alasanKeluar: null,
      pindahKeProjectId: null,
      createdAt: p.createdAt,
    })),
  );
}

export interface SeedData {
  employees: Employee[];
  projects: Project[];
  phases: ProjectPhase[];
  manHours: ManHourEntry[];
  contributions: Contribution[];
  criteria: KpiCriteria[];
  assessments: KpiAssessment[];
  auditLog: AuditLog[];
  assignments: ProjectAssignment[];
}

// Selalu bangun array baru setiap dipanggil, supaya resetToSeed() di store
// tidak membagikan referensi objek dengan state yang sedang berjalan.
export function seedData(): SeedData {
  const criteria = buildCriteria();
  const projects = buildProjects();
  return {
    employees: buildEmployees(),
    projects,
    phases: buildPhases(),
    manHours: buildManHours(),
    contributions: buildContributions(),
    criteria,
    assessments: buildAssessments(criteria),
    auditLog: buildAuditLog(),
    assignments: buildAssignments(projects),
  };
}
