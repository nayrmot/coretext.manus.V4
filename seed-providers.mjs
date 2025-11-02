import { drizzle } from "drizzle-orm/mysql2";
import { providers } from "./drizzle/schema.js";

/**
 * Seed script to populate default global providers
 * These are common providers across all cases in the Cleveland area
 */

const defaultProviders = [
  // Major Cleveland Hospital Systems
  {
    name: "Cleveland Clinic",
    providerType: "hospital",
    contactInfo: "Main Campus: 9500 Euclid Avenue, Cleveland, OH 44195",
  },
  {
    name: "University Hospitals Cleveland Medical Center",
    providerType: "hospital",
    contactInfo: "11100 Euclid Avenue, Cleveland, OH 44106",
  },
  {
    name: "MetroHealth Medical Center",
    providerType: "hospital",
    contactInfo: "2500 MetroHealth Drive, Cleveland, OH 44109",
  },
  {
    name: "Cleveland Clinic Akron General",
    providerType: "hospital",
    contactInfo: "1 Akron General Avenue, Akron, OH 44307",
  },
  {
    name: "St. Vincent Charity Medical Center",
    providerType: "hospital",
    contactInfo: "2351 E 22nd Street, Cleveland, OH 44115",
  },

  // Major Insurance Companies
  {
    name: "State Farm Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-STATE-FARM",
  },
  {
    name: "Progressive Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-776-4737",
  },
  {
    name: "Allstate Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-255-7828",
  },
  {
    name: "Geico Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-841-3000",
  },
  {
    name: "Nationwide Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-877-669-6877",
  },
  {
    name: "Liberty Mutual Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-290-7933",
  },
  {
    name: "Farmers Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-435-7764",
  },
  {
    name: "USAA Insurance",
    providerType: "insurance",
    contactInfo: "Claims: 1-800-531-8722",
  },

  // Government Entities
  {
    name: "Social Security Administration",
    providerType: "other",
    contactInfo: "1-800-772-1213",
  },
  {
    name: "Medicare",
    providerType: "insurance",
    contactInfo: "1-800-MEDICARE (1-800-633-4227)",
  },
  {
    name: "Medicaid - Ohio Department of Medicaid",
    providerType: "insurance",
    contactInfo: "1-800-324-8680",
  },
  {
    name: "Ohio Bureau of Workers' Compensation",
    providerType: "insurance",
    contactInfo: "1-800-644-6292",
  },

  // Common Employer Types (Examples)
  {
    name: "Amazon Fulfillment Center",
    providerType: "employer",
    contactInfo: "Various locations in Ohio",
  },
  {
    name: "Cleveland Clinic (Employer)",
    providerType: "employer",
    contactInfo: "HR: 216-444-2000",
  },
  {
    name: "University Hospitals (Employer)",
    providerType: "employer",
    contactInfo: "HR Department",
  },

  // Common Medical Specialties (Placeholder for AI suggestions)
  {
    name: "Independent Medical Examiner",
    providerType: "other",
    contactInfo: "Various physicians",
  },
  {
    name: "Vocational Rehabilitation Specialist",
    providerType: "other",
    contactInfo: "Various specialists",
  },
];

async function seedProviders() {
  console.log("🌱 Seeding default global providers...");

  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL not found in environment variables");
    process.exit(1);
  }

  const db = drizzle(process.env.DATABASE_URL);

  try {
    // Insert all default providers
    for (const provider of defaultProviders) {
      await db.insert(providers).values(provider);
      console.log(`✅ Added: ${provider.name} (${provider.providerType})`);
    }

    console.log(`\n🎉 Successfully seeded ${defaultProviders.length} default providers!`);
    console.log("\nProvider breakdown:");
    console.log(`- Hospitals: ${defaultProviders.filter(p => p.type === "hospital").length}`);
    console.log(`- Insurance: ${defaultProviders.filter(p => p.type === "insurance").length}`);
    console.log(`- Employers: ${defaultProviders.filter(p => p.type === "employer").length}`);
    console.log(`- Other: ${defaultProviders.filter(p => p.type === "other").length}`);

  } catch (error) {
    console.error("❌ Error seeding providers:", error);
    process.exit(1);
  }

  process.exit(0);
}

seedProviders();
