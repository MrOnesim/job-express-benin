/* Seed de démonstration — données béninoises réalistes.
   Comptes de test créés (mot de passe commun : Demo2026!) */
import { PrismaClient, JobType, JobStatus, ContractType, ExperienceLevel, ApplicationStatus, EscrowStatus, Provider, TxStatus, TxType, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

let slugSeq = 0;
function slug(input: string): string {
  slugSeq += 1;
  return `${slugify(input)}-${slugSeq}`;
}

function days(n: number): Date {
  return new Date(Date.now() + n * 86_400_000);
}

async function main() {
  console.log("Seed — Job Express Bénin");

  const password = await bcrypt.hash("Demo2026!", 12);

  // -------------------------------------------------------------------
  // Catégories
  // -------------------------------------------------------------------
  const categoryData = [
    { slug: "btp-artisanat", name: "BTP & Artisanat", icon: "hammer", order: 1 },
    { slug: "tech-digital", name: "Technologie & Digital", icon: "code", order: 2 },
    { slug: "commerce-vente", name: "Commerce & Vente", icon: "commerce", order: 3 },
    { slug: "agriculture", name: "Agriculture & Élevage", icon: "agriculture", order: 4 },
    { slug: "education", name: "Éducation & Formation", icon: "education", order: 5 },
    { slug: "sante", name: "Santé", icon: "health", order: 6 },
    { slug: "transport-livraison", name: "Transport & Livraison", icon: "transport", order: 7 },
    { slug: "beaute-mode", name: "Beauté & Mode", icon: "beauty", order: 8 },
  ];
  for (const c of categoryData) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, order: c.order },
      create: c,
    });
  }
  const cat = (s: string) => categoryData.find((c) => c.slug === s)!;

  // -------------------------------------------------------------------
  // Utilisateurs
  // -------------------------------------------------------------------
  type SeedUser = {
    email: string;
    firstName: string;
    lastName: string;
    role: Role;
    city: string;
    phone: string;
    headline: string;
    company?: string;
    bio?: string;
  };

  const users: Record<string, SeedUser> = {
    admin: {
      email: "admin@jobexpress.bj",
      firstName: "Onesime",
      lastName: "Admin",
      role: Role.ADMIN,
      city: "Cotonou",
      phone: "+229 97 00 00 01",
      headline: "Équipe de modération Job Express",
    },
    employer1: {
      email: "rh@technobenin.bj",
      firstName: "Sylvia",
      lastName: "Dossou",
      role: Role.EMPLOYER,
      company: "TechnoBénin SARL",
      city: "Cotonou",
      phone: "+229 97 11 22 33",
      headline: "Responsable RH",
    },
    employer2: {
      email: "contact@btpcotonou.bj",
      firstName: "Gérard",
      lastName: "Kponou",
      role: Role.EMPLOYER,
      company: "BTP Cotonou & Fils",
      city: "Abomey-Calavi",
      phone: "+229 95 44 55 66",
      headline: "Directeur des travaux",
    },
    worker1: {
      email: "ahouansou.dev@gmail.com",
      firstName: "Rachid",
      lastName: "Ahouansou",
      role: Role.CANDIDATE,
      city: "Cotonou",
      phone: "+229 96 12 34 56",
      headline: "Développeur web fullstack · React & Node",
      bio: "5 ans d'expérience sur des projets e-commerce et SaaS. Disponible pour des missions ponctuelles ou un CDI.",
    },
    worker2: {
      email: "fatou.assistante@gmail.com",
      firstName: "Fatou",
      lastName: "Bio",
      role: Role.CANDIDATE,
      city: "Porto-Novo",
      phone: "+229 66 78 90 12",
      headline: "Assistante de direction bilingue",
      bio: "Organisée et discrète, habituée aux PME en croissance.",
    },
    worker3: {
      email: "kodjo.plomberie@gmail.com",
      firstName: "Kodjo",
      lastName: "Amoussou",
      role: Role.CANDIDATE,
      city: "Abomey-Calavi",
      phone: "+229 94 55 66 77",
      headline: "Plombier-sanitaire certifié",
      bio: "Installations sanitaires, dépannage rapide, devis gratuit.",
    },
  };

  for (const [key, u] of Object.entries(users)) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        passwordHash: password,
        firstName: u.firstName,
        lastName: u.lastName,
        phone: u.phone,
        role: u.role,
        company: u.company,
        headline: u.headline,
        bio: u.bio,
        city: u.city,
        isVerified: true,
      },
    });
  }
  const dbUser = (email: string) => prisma.user.findUniqueOrThrow({ where: { email } });

  const admin = await dbUser(users.admin.email);
  const employer1 = await dbUser(users.employer1.email);
  const employer2 = await dbUser(users.employer2.email);
  const worker1 = await dbUser(users.worker1.email);
  const worker2 = await dbUser(users.worker2.email);
  const worker3 = await dbUser(users.worker3.email);

  // -------------------------------------------------------------------
  // Offres d'emploi
  // -------------------------------------------------------------------
  const jobs: Array<{
    type: JobType;
    title: string;
    description: string;
    requirements: string;
    categorySlug: string;
    authorId: string;
    city: string;
    contractType?: ContractType;
    experienceLevel?: ExperienceLevel;
    salaryMin?: number;
    salaryMax?: number;
    budget?: number;
    deadline?: Date;
    featured?: boolean;
  }> = [
    {
      type: JobType.OFFER,
      title: "Développeur Fullstack (React / Node.js)",
      description:
        "TechnoBénin SARL, agence digitale basée à Cotonou, recrute un développeur fullstack pour concevoir des applications web et mobiles destinées aux PME de la sous-région. Vous rejoindrez une équipe produit de 8 personnes : conception, développement, revues de code et déploiement continu sur Vercel et Railway. Télétravail partiel possible après la période d'essai.",
      requirements: "Maîtrise de React, Node.js et PostgreSQL. 3 ans d'expérience minimum. Français courant, anglais technique.",
      categorySlug: "tech-digital",
      authorId: employer1.id,
      city: "Cotonou",
      contractType: ContractType.FULL_TIME,
      experienceLevel: ExperienceLevel.ADVANCED,
      salaryMin: 350000,
      salaryMax: 600000,
      deadline: days(21),
      featured: true,
    },
    {
      type: JobType.OFFER,
      title: "Assistant(e) de direction bilingue",
      description:
        "Nous recherchons un(e) assistant(e) de direction bilingue (français / anglais) pour accompagner la direction générale d'un groupe agro-industriel basé à Porto-Novo. Missions : gestion d'agenda, préparation de missions, rédaction de comptes rendus, interface avec les partenaires locaux et internationaux.",
      requirements: "Bac+3 minimum, 2 ans d'expérience sur un poste similaire, maîtrise du pack Office et des outils collaboratifs.",
      categorySlug: "commerce-vente",
      authorId: employer1.id,
      city: "Porto-Novo",
      contractType: ContractType.FULL_TIME,
      experienceLevel: ExperienceLevel.INTERMEDIATE,
      salaryMin: 180000,
      salaryMax: 250000,
      deadline: days(14),
    },
    {
      type: JobType.OFFER,
      title: "Chef de chantier — lotissement Akpakpa",
      description:
        "BTP Cotonou & Fils recrute un chef de chantier expérimenté pour superviser un lotissement de 40 parcelles à Akpakpa. Vous coordonnerez les équipes de maçons et ferrailleurs, suivrez les approvisionnements et garantirez le respect des règles d'hygiène et de sécurité.",
      requirements: "10 ans d'expérience BTP minimum, lectures de plans, gestion d'équipes de 15+ personnes.",
      categorySlug: "btp-artisanat",
      authorId: employer2.id,
      city: "Cotonou",
      contractType: ContractType.CONTRACT,
      experienceLevel: ExperienceLevel.EXPERT,
      salaryMin: 300000,
      salaryMax: 450000,
      deadline: days(10),
      featured: true,
    },
    {
      type: JobType.OFFER,
      title: "Commercial terrain (Abomey-Calavi)",
      description:
        "En tant que commercial terrain, vous développerez un portefeuille de clients PME pour une gamme de produits d'entretien écologiques. Rémunération fixe + commissions non plafonnées, véhicule de service fourni.",
      requirements: "Permis B, 2 ans d'expérience en vente terrain, goût du contact.",
      categorySlug: "commerce-vente",
      authorId: employer1.id,
      city: "Abomey-Calavi",
      contractType: ContractType.FULL_TIME,
      experienceLevel: ExperienceLevel.BEGINNER,
      salaryMin: 120000,
      salaryMax: 200000,
      deadline: days(30),
    },
    {
      type: JobType.OFFER,
      title: "Infirmier(ère) diplômé(e) d'État — clinique de quartier",
      description:
        "Clinique privée à Parakou recherche un(e) infirmier(ère) diplômé(e) d'État pour les soins courants, la petite chirurgie et l'éducation thérapeutique des patients. Plateau technique moderne et équipe médicale stable.",
      requirements: "Diplôme d'État, inscription à l'ordre, 3 ans d'expérience hospitalière.",
      categorySlug: "sante",
      authorId: employer2.id,
      city: "Parakou",
      contractType: ContractType.FULL_TIME,
      experienceLevel: ExperienceLevel.INTERMEDIATE,
      salaryMin: 150000,
      salaryMax: 220000,
      deadline: days(25),
    },
    {
      type: JobType.OFFER,
      title: "Formateur(se) en comptabilité (vacations)",
      description:
        "Centre de formation professionnelle à Bohicon cherche un(e) formateur(se) en comptabilité pour des cycles du soir (18h–21h, 3 soirs par semaine). Public : jeunes en reconversion et artisans.",
      requirements: "Bac+3 comptabilité/finance, aisance pédagogique.",
      categorySlug: "education",
      authorId: employer1.id,
      city: "Bohicon",
      contractType: ContractType.PART_TIME,
      experienceLevel: ExperienceLevel.INTERMEDIATE,
      salaryMin: 80000,
      salaryMax: 120000,
      deadline: days(18),
    },
    // Missions
    {
      type: JobType.MISSION,
      title: "Création d'un site vitrine pour restaurant (5 pages)",
      description:
        "Restaurant familial à Fidjrossè souhaite moderniser sa présence en ligne : site vitrine 5 pages (accueil, menu, galerie, avis, contact), responsive, avec formulaire de réservation et référencement local Google. Contenus (textes et photos) fournis. Paiement séquestré via Job Express : les fonds sont bloqués puis libérés à la livraison validée.",
      requirements: "Portfolio exigé : au moins 2 sites vitrines en ligne. Délai : 3 semaines.",
      categorySlug: "tech-digital",
      authorId: employer1.id,
      city: "Cotonou",
      budget: 250000,
      deadline: days(12),
      featured: true,
    },
    {
      type: JobType.MISSION,
      title: "Réparation fuite d'eau + installation robinetterie",
      description:
        "Appartement au 2e étage à Abomey-Calavi (Zogbadjè) : fuite sous l'évier de cuisine à diagnostiquer et réparer, remplacement de deux mitigeurs, vérification de la pression. Matériaux fournis par le client, main d'œuvre payée via escrow à la fin de l'intervention.",
      requirements: "Outillage complet, expérience min. 2 ans, disponibilité cette semaine.",
      categorySlug: "btp-artisanat",
      authorId: employer2.id,
      city: "Abomey-Calavi",
      budget: 30000,
      deadline: days(5),
    },
    {
      type: JobType.MISSION,
      title: "Distribution de 500 flyers centre-ville Parakou",
      description:
        "Campagne de promotion d'une pharmacie : distribution de 500 flyers aux abords du marché Dèrèrè et des établissements scolaires. Photo de preuve attendue à la fin de chaque demi-journée. Paiement séquestré, libération après validation des preuves.",
      requirements: "Connaissance du centre-ville de Parakou, ponctualité.",
      categorySlug: "commerce-vente",
      authorId: employer1.id,
      city: "Parakou",
      budget: 20000,
      deadline: days(7),
    },
    {
      type: JobType.MISSION,
      title: "Traduction FR→EN de catalogue produits (30 pages)",
      description:
        "Entreprise d'exportation d'anacarde recherche un traducteur pour son catalogue commercial (30 pages, vocabulaire technique agroalimentaire). Livraison au format Word, relecture incluse. Paiement en deux tranches via escrow.",
      requirements: "Bilingue, expérience en traduction commerciale, délai 10 jours.",
      categorySlug: "education",
      authorId: employer2.id,
      city: "Cotonou",
      budget: 150000,
      deadline: days(9),
    },
  ];

  const createdJobs: Record<string, { id: string; slug: string }> = {};
  for (const j of jobs) {
    const s = slug(j.title);
    const created = await prisma.job.upsert({
      where: { slug: s },
      update: {},
      create: {
        slug: s,
        type: j.type,
        status: JobStatus.PUBLISHED,
        title: j.title,
        description: j.description,
        requirements: j.requirements,
        category: { connect: { slug: j.categorySlug } },
        author: { connect: { id: j.authorId } },
        city: j.city,
        contractType: j.contractType,
        experienceLevel: j.experienceLevel,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        budget: j.budget,
        deadline: j.deadline,
        featured: j.featured ?? false,
      },
    });
    createdJobs[j.title] = { id: created.id, slug: created.slug };
  }

  // -------------------------------------------------------------------
  // Candidatures
  // -------------------------------------------------------------------
  const missionSite = createdJobs["Création d'un site vitrine pour restaurant (5 pages)"];
  const missionPlomberie = createdJobs["Réparation fuite d'eau + installation robinetterie"];
  const offerDev = createdJobs["Développeur Fullstack (React / Node.js)"];

  await prisma.application.upsert({
    where: { jobId_userId: { jobId: missionSite.id, userId: worker1.id } },
    update: { status: ApplicationStatus.ACCEPTED },
    create: {
      jobId: missionSite.id,
      userId: worker1.id,
      coverLetter:
        "Bonjour, j'ai livré 12 sites vitrines pour des commerces de Cotonou. Je peux livrer sous 3 semaines avec un prototype en 5 jours. Portfolio : ahouansou.dev.bj",
      proposedBudget: 250000,
      status: ApplicationStatus.ACCEPTED,
    },
  });
  await prisma.application.upsert({
    where: { jobId_userId: { jobId: missionPlomberie.id, userId: worker3.id } },
    update: {},
    create: {
      jobId: missionPlomberie.id,
      userId: worker3.id,
      coverLetter: "Plombier certifié basé à Calavi, je peux passer demain matin. Devis main d'œuvre : 30 000 FCFA.",
      proposedBudget: 30000,
    },
  });
  await prisma.application.upsert({
    where: { jobId_userId: { jobId: offerDev.id, userId: worker1.id } },
    update: {},
    create: {
      jobId: offerDev.id,
      userId: worker1.id,
      coverLetter: "5 ans d'expérience React/Node, je vous partage mon dépôt GitHub et deux références SaaS.",
    },
  });

  // -------------------------------------------------------------------
  // Escrow financé (démo du parcours complet)
  // -------------------------------------------------------------------
  await prisma.job.update({
    where: { id: missionSite.id },
    data: {
      status: JobStatus.IN_PROGRESS,
      selectedApplicationId: (
        await prisma.application.findUniqueOrThrow({
          where: { jobId_userId: { jobId: missionSite.id, userId: worker1.id } },
        })
      ).id,
    },
  });

  const escrowExists = await prisma.escrowAccount.findUnique({ where: { jobId: missionSite.id } });
  if (!escrowExists) {
    const escrow = await prisma.escrowAccount.create({
      data: {
        jobId: missionSite.id,
        clientId: employer1.id,
        workerId: worker1.id,
        amount: 250000,
        fee: 25000,
        workerAmount: 225000,
        status: EscrowStatus.FUNDED,
        provider: Provider.CELTIIS_CASH,
        reference: "ESC-SEED-DEMO1",
        fundedAt: days(-2),
      },
    });
    await prisma.transaction.createMany({
      data: [
        {
          userId: employer1.id,
          escrowId: escrow.id,
          type: TxType.ESCROW_DEPOSIT,
          amount: -250000,
          provider: Provider.MTN_MONEY,
          status: TxStatus.COMPLETED,
          reference: "ESC-SEED-DEMO1",
        },
      ],
    });
  }

  console.log("Seed terminé.");
  console.log("   Comptes de démonstration (mot de passe : Demo2026!)");
  console.log("   • admin@jobexpress.bj            (ADMIN)");
  console.log("   • rh@technobenin.bj              (EMPLOYER)");
  console.log("   • contact@btpcotonou.bj          (EMPLOYER)");
  console.log("   • ahouansou.dev@gmail.com        (CANDIDATE)");
  console.log("   • fatou.assistante@gmail.com     (CANDIDATE)");
  console.log("   • kodjo.plomberie@gmail.com      (CANDIDATE)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
