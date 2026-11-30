import 'dotenv/config';
import * as bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppointmentStatus, PrismaClient, Role } from '../src/generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding Illajwala database...');

  const adminHash = await bcrypt.hash('Admin@123', 10);
  const doctorHash = await bcrypt.hash('Doctor@123', 10);
  const staffHash = await bcrypt.hash('Staff@123', 10);

  // 1. Super Admin
  await prisma.user.upsert({
    where: { phone: '9999999999' },
    update: { passwordHash: adminHash, role: Role.SUPER_ADMIN },
    create: {
      phone: '9999999999',
      name: 'Illajwala Admin',
      passwordHash: adminHash,
      role: Role.SUPER_ADMIN,
    },
  });

  // 2. Seed Verified Patna Clinics
  const clinicsSeed = [
    {
      name: 'City Care Clinic',
      slug: 'city-care',
      locality: 'Boring Road',
      city: 'Patna',
      address: '2nd Floor, Alankar Place, Boring Road Crossing, Patna 800001',
      phone: '9876543211',
      timings: '10:00 AM - 2:00 PM, 5:00 PM - 8:30 PM',
      doctor: {
        name: 'Rajesh Verma',
        phone: '9876543210',
        specialty: 'General Physician',
        qualification: 'MBBS, MD (Medicine)',
        registrationNo: 'BMC-24891',
        consultationFee: 500,
        avgConsultMins: 10,
      },
      receptionist: {
        name: 'Pooja Kumari',
        phone: '9876543211',
      },
    },
    {
      name: 'Patna Smile Dental Care',
      slug: 'smile-dental',
      locality: 'Kankarbagh',
      city: 'Patna',
      address: 'Near Kendriya Vidyalaya, Main Road, Kankarbagh, Patna 800020',
      phone: '9876543221',
      timings: '10:30 AM - 1:30 PM, 4:30 PM - 8:00 PM',
      doctor: {
        name: 'Priya Sinha',
        phone: '9876543220',
        specialty: 'Dentist',
        qualification: 'BDS, MDS (Endodontics)',
        registrationNo: 'BDC-11204',
        consultationFee: 400,
        avgConsultMins: 15,
      },
      receptionist: {
        name: 'Rahul Kumar',
        phone: '9876543221',
      },
    },
    {
      name: 'OrthoPlus Bone & Joint Clinic',
      slug: 'ortho-plus',
      locality: 'Bailey Road',
      city: 'Patna',
      address: 'Opposite Pillar No. 45, Bailey Road, Patna 800014',
      phone: '9876543231',
      timings: '11:00 AM - 2:30 PM, 6:00 PM - 9:00 PM',
      doctor: {
        name: 'Amit Kumar',
        phone: '9876543230',
        specialty: 'Orthopedic',
        qualification: 'MBBS, MS (Orthopedics)',
        registrationNo: 'BMC-30119',
        consultationFee: 600,
        avgConsultMins: 12,
      },
      receptionist: {
        name: 'Suman Devi',
        phone: '9876543231',
      },
    },
  ];

  for (const c of clinicsSeed) {
    const clinic = await prisma.clinic.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        locality: c.locality,
        city: c.city,
        address: c.address,
        phone: c.phone,
        timings: c.timings,
        isVerified: true,
        isActive: true,
      },
      create: {
        name: c.name,
        slug: c.slug,
        locality: c.locality,
        city: c.city,
        address: c.address,
        phone: c.phone,
        timings: c.timings,
        isVerified: true,
        isActive: true,
      },
    });

    const docUser = await prisma.user.upsert({
      where: { phone: c.doctor.phone },
      update: { name: c.doctor.name, clinicId: clinic.id, role: Role.DOCTOR, passwordHash: doctorHash },
      create: {
        phone: c.doctor.phone,
        name: c.doctor.name,
        passwordHash: doctorHash,
        role: Role.DOCTOR,
        clinicId: clinic.id,
      },
    });

    const doctor = await prisma.doctor.upsert({
      where: { userId: docUser.id },
      update: {
        clinicId: clinic.id,
        specialty: c.doctor.specialty,
        qualification: c.doctor.qualification,
        registrationNo: c.doctor.registrationNo,
        consultationFee: c.doctor.consultationFee,
        avgConsultMins: c.doctor.avgConsultMins,
        timings: c.timings,
      },
      create: {
        userId: docUser.id,
        clinicId: clinic.id,
        specialty: c.doctor.specialty,
        qualification: c.doctor.qualification,
        registrationNo: c.doctor.registrationNo,
        consultationFee: c.doctor.consultationFee,
        avgConsultMins: c.doctor.avgConsultMins,
        timings: c.timings,
      },
    });

    await prisma.user.upsert({
      where: { phone: c.receptionist.phone },
      update: {
        name: c.receptionist.name,
        clinicId: clinic.id,
        role: Role.RECEPTIONIST,
        passwordHash: staffHash,
      },
      create: {
        phone: c.receptionist.phone,
        name: c.receptionist.name,
        passwordHash: staffHash,
        role: Role.RECEPTIONIST,
        clinicId: clinic.id,
      },
    });

    // Seed sample today's queue for City Care Clinic if empty
    if (c.slug === 'city-care') {
      const todayIso = new Date().toISOString().slice(0, 10);
      const todayDate = new Date(`${todayIso}T00:00:00.000Z`);
      const existingCount = await prisma.appointment.count({
        where: { doctorId: doctor.id, appointmentDate: todayDate },
      });

      if (existingCount === 0) {
        await prisma.appointment.createMany({
          data: [
            {
              clinicId: clinic.id,
              doctorId: doctor.id,
              patientName: 'Ramesh Prasad',
              patientPhone: '9123456701',
              patientAge: 45,
              appointmentDate: todayDate,
              tokenNumber: 1,
              status: AppointmentStatus.IN_CONSULTATION,
              calledAt: new Date(),
            },
            {
              clinicId: clinic.id,
              doctorId: doctor.id,
              patientName: 'Sunita Devi',
              patientPhone: '9123456702',
              patientAge: 38,
              appointmentDate: todayDate,
              tokenNumber: 2,
              status: AppointmentStatus.CHECKED_IN,
              isWalkIn: true,
              checkedInAt: new Date(),
            },
            {
              clinicId: clinic.id,
              doctorId: doctor.id,
              patientName: 'Vikash Singh',
              patientPhone: '9123456703',
              patientAge: 29,
              appointmentDate: todayDate,
              tokenNumber: 3,
              status: AppointmentStatus.BOOKED,
            },
          ],
        });
      }
    }
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
