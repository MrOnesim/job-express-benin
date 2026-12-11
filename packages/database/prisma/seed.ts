import { PrismaClient, UserRole, UserStatus, JobType, ExperienceLevel, WorkMode, JobStatus, Currency, ApplicationStatus, TransactionType, PaymentProvider, RatingType } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // Clean existing data (in development)
  if (process.env.NODE_ENV !== 'production') {
    await prisma.rating.deleteMany()
    await prisma.message.deleteMany()
    await prisma.conversationParticipant.deleteMany()
    await prisma.conversation.deleteMany()
    await prisma.notification.deleteMany()
    await prisma.application.deleteMany()
    await prisma.savedJob.deleteMany()
    await prisma.job.deleteMany()
    await prisma.transaction.deleteMany()
    await prisma.refreshToken.deleteMany()
    await prisma.candidateProfile.deleteMany()
    await prisma.companyProfile.deleteMany()
    await prisma.companyFollow.deleteMany()
    await prisma.skill.deleteMany()
    await prisma.category.deleteMany()
    await prisma.user.deleteMany()
  }

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({ data: { name: 'Technologie & IT', slug: 'tech-it', icon: 'code', description: 'Développement, infrastructure, data, cybersécurité' } }),
    prisma.category.create({ data: { name: 'Marketing & Communication', slug: 'marketing-comm', icon: 'megaphone', description: 'Digital, contenu, réseaux sociaux, publicité' } }),
    prisma.category.create({ data: { name: 'Finance & Comptabilité', slug: 'finance-comptabilite', icon: 'calculator', description: 'Comptabilité, audit, finance, contrôle de gestion' } }),
    prisma.category.create({ data: { name: 'Ressources Humaines', slug: 'rh', icon: 'users', description: 'Recrutement, formation, paie, relations sociales' } }),
    prisma.category.create({ data: { name: 'Vente & Commercial', slug: 'vente-commercial', icon: 'shopping-cart', description: 'B2B, B2C, développement commercial, account management' } }),
    prisma.category.create({ data: { name: 'Design & Créatif', slug: 'design-creatif', icon: 'palette', description: 'UI/UX, graphisme, motion, architecture' } }),
    prisma.category.create({ data: { name: 'Ingénierie & Technique', slug: 'ingenierie-technique', icon: 'cog', description: 'Mécanique, électrique, civil, industrie' } }),
    prisma.category.create({ data: { name: 'Santé & Social', slug: 'sante-social', icon: 'heart', description: 'Médical, paramédical, social, pharmaceutique' } }),
    prisma.category.create({ data: { name: 'Éducation & Formation', slug: 'education-formation', icon: 'graduation-cap', description: 'Enseignement, formation professionnelle, e-learning' } }),
    prisma.category.create({ data: { name: 'Hôtellerie & Restauration', slug: 'hotellerie-restauration', icon: 'utensils', description: 'Hôtellerie, restauration, tourisme, événementiel' } }),
  ])

  console.log(`✅ Created ${categories.length} categories`)

  // Create sub-categories for Tech
  const techCategory = categories.find(c => c.slug === 'tech-it')!
  await Promise.all([
    prisma.category.create({ data: { name: 'Développement Web', slug: 'dev-web', icon: 'globe', parentId: techCategory.id, description: 'Frontend, Backend, Fullstack' } }),
    prisma.category.create({ data: { name: 'Développement Mobile', slug: 'dev-mobile', icon: 'smartphone', parentId: techCategory.id, description: 'iOS, Android, React Native, Flutter' } }),
    prisma.category.create({ data: { name: 'Data Science & IA', slug: 'data-ia', icon: 'brain', parentId: techCategory.id, description: 'Machine Learning, Data Analysis, Big Data' } }),
    prisma.category.create({ data: { name: 'DevOps & Cloud', slug: 'devops-cloud', icon: 'cloud', parentId: techCategory.id, description: 'AWS, Azure, GCP, Kubernetes, CI/CD' } }),
    prisma.category.create({ data: { name: 'Cybersécurité', slug: 'cybersecurite', icon: 'shield', parentId: techCategory.id, description: 'Sécurité informatique, pentest, audit' } }),
  ])

  // Create skills
  const skills = await Promise.all([
    // Tech skills
    prisma.skill.create({ data: { name: 'JavaScript', slug: 'javascript', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'TypeScript', slug: 'typescript', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'React', slug: 'react', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Node.js', slug: 'nodejs', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Python', slug: 'python', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Java', slug: 'java', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'PHP', slug: 'php', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Laravel', slug: 'laravel', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Django', slug: 'django', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Spring Boot', slug: 'spring-boot', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'PostgreSQL', slug: 'postgresql', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'MongoDB', slug: 'mongodb', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Docker', slug: 'docker', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Kubernetes', slug: 'kubernetes', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'AWS', slug: 'aws', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Azure', slug: 'azure', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Git', slug: 'git', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'GraphQL', slug: 'graphql', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'REST API', slug: 'rest-api', category: 'Technologie' } }),
    prisma.skill.create({ data: { name: 'Redis', slug: 'redis', category: 'Technologie' } }),
    // Marketing skills
    prisma.skill.create({ data: { name: 'SEO', slug: 'seo', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'SEA', slug: 'sea', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'Google Ads', slug: 'google-ads', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'Facebook Ads', slug: 'facebook-ads', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'Content Marketing', slug: 'content-marketing', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'Social Media', slug: 'social-media', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'Email Marketing', slug: 'email-marketing', category: 'Marketing' } }),
    prisma.skill.create({ data: { name: 'Analytics', slug: 'analytics', category: 'Marketing' } }),
    // Design skills
    prisma.skill.create({ data: { name: 'Figma', slug: 'figma', category: 'Design' } }),
    prisma.skill.create({ data: { name: 'Adobe Photoshop', slug: 'photoshop', category: 'Design' } }),
    prisma.skill.create({ data: { name: 'Adobe Illustrator', slug: 'illustrator', category: 'Design' } }),
    prisma.skill.create({ data: { name: 'UI/UX Design', slug: 'ui-ux-design', category: 'Design' } }),
    prisma.skill.create({ data: { name: 'Motion Design', slug: 'motion-design', category: 'Design' } }),
    // Finance skills
    prisma.skill.create({ data: { name: 'Comptabilité', slug: 'comptabilite', category: 'Finance' } }),
    prisma.skill.create({ data: { name: 'Audit', slug: 'audit', category: 'Finance' } }),
    prisma.skill.create({ data: { name: 'Analyse Financière', slug: 'analyse-financiere', category: 'Finance' } }),
    prisma.skill.create({ data: { name: 'Excel Avancé', slug: 'excel-avance', category: 'Finance' } }),
    // HR skills
    prisma.skill.create({ data: { name: 'Recrutement', slug: 'recrutement', category: 'RH' } }),
    prisma.skill.create({ data: { name: 'Gestion des Talents', slug: 'gestion-talents', category: 'RH' } }),
    prisma.skill.create({ data: { name: 'Droit du Travail', slug: 'droit-travail', category: 'RH' } }),
    prisma.skill.create({ data: { name: 'Paie', slug: 'paie', category: 'RH' } }),
  ])

  console.log(`✅ Created ${skills.length} skills`)

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 12)
  const admin = await prisma.user.create({
    data: {
      email: 'admin@jobexpress.bj',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'JobExpress',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      preferredLanguage: 'fr',
    },
  })

  console.log('✅ Created admin user')

  // Create demo company
  const companyPassword = await bcrypt.hash('company123', 12)
  const company = await prisma.user.create({
    data: {
      email: 'company@demo.bj',
      password: companyPassword,
      firstName: 'TechCorp',
      lastName: 'Bénin',
      role: UserRole.COMPANY,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      preferredLanguage: 'fr',
      companyProfile: {
        create: {
          name: 'TechCorp Bénin',
          slug: 'techcorp-benin',
          description: 'Entreprise leader dans les solutions technologiques au Bénin',
          industry: 'Technologie',
          size: '50-200',
          website: 'https://techcorp.bj',
          foundedYear: 2018,
          location: 'Cotonou, Bénin',
          logo: 'https://via.placeholder.com/200x200/0066CC/FFFFFF?text=TC',
        },
      },
    },
  })

  console.log('✅ Created demo company')

  // Create demo candidate
  const candidatePassword = await bcrypt.hash('candidate123', 12)
  const candidate = await prisma.user.create({
    data: {
      email: 'candidate@demo.bj',
      password: candidatePassword,
      firstName: 'Jean',
      lastName: 'Dupont',
      role: UserRole.CANDIDATE,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date(),
      preferredLanguage: 'fr',
      phone: '+229 97 12 34 56',
      location: 'Cotonou, Bénin',
      bio: 'Développeur Full Stack passionné avec 5 ans d\'expérience',
      candidateProfile: {
        create: {
          headline: 'Full Stack Developer | React & Node.js',
          summary: 'Développeur expérimenté spécialisé dans les applications web modernes',
          experienceLevel: ExperienceLevel.SENIOR,
          availability: 'IMMEDIATE',
          expectedSalaryMin: 800000,
          expectedSalaryMax: 1500000,
          currency: Currency.XOF,
          preferredWorkMode: WorkMode.HYBRID,
          preferredLocations: ['Cotonou', 'Porto-Novo', 'Remote'],
          skills: {
            create: skills.filter(s => ['javascript', 'typescript', 'react', 'nodejs', 'postgresql', 'docker', 'git'].includes(s.slug)).map(s => ({ skillId: s.id, level: 'EXPERT' })),
          },
          educations: {
            create: [
              {
                institution: 'Université d\'Abomey-Calavi',
                degree: 'Master',
                fieldOfStudy: 'Informatique',
                startDate: new Date('2016-09-01'),
                endDate: new Date('2018-06-30'),
                current: false,
              },
            ],
          },
          experiences: {
            create: [
              {
                company: 'StartupTech Bénin',
                position: 'Senior Full Stack Developer',
                description: 'Développement d\'applications web pour clients internationaux',
                startDate: new Date('2020-01-01'),
                endDate: null,
                current: true,
                location: 'Cotonou, Bénin',
              },
              {
                company: 'Digital Solutions',
                position: 'Full Stack Developer',
                description: 'Maintenance et évolution de plateformes e-commerce',
                startDate: new Date('2018-07-01'),
                endDate: new Date('2019-12-31'),
                current: false,
                location: 'Cotonou, Bénin',
              },
            ],
          },
          languages: {
            create: [
              { language: 'Français', proficiency: 'NATIVE' },
              { language: 'Anglais', proficiency: 'FLUENT' },
            ],
          },
        },
      },
    },
  })

  console.log('✅ Created demo candidate')

  // Create demo jobs
  const techSkills = skills.filter(s => ['javascript', 'typescript', 'react', 'nodejs', 'postgresql', 'docker', 'git', 'aws'].includes(s.slug))
  const techCategories = await prisma.category.findMany({ where: { slug: { in: ['tech-it', 'dev-web', 'devops-cloud'] } } })

  const jobs = await Promise.all([
    prisma.job.create({
      data: {
        title: 'Senior Full Stack Developer (React/Node.js)',
        description: `Nous recherchons un Senior Full Stack Developer pour rejoindre notre équipe technique dynamique.

**Missions principales :**
- Concevoir et développer des applications web modernes
- Participer à l'architecture technique
- Mentorer les développeurs juniors
- Assurer la qualité du code (tests, reviews)
- Optimiser les performances

**Environnement technique :**
- Frontend: React, TypeScript, Next.js
- Backend: Node.js, NestJS, PostgreSQL
- DevOps: Docker, AWS, CI/CD
- Méthodologie: Agile/Scrum`,
        requirements: `- 5+ ans d'expérience en développement Full Stack
- Maîtrise de React et Node.js
- Expérience avec TypeScript
- Connaissance de PostgreSQL et Docker
- Expérience AWS appréciée
- Anglais technique lu/écrit`,
        benefits: `- Salaire compétitif (800k - 1.5M FCFA/mois)
- Mutuelle santé complète
- Télétravail hybride (3 jours bureau / 2 jours remote)
- Formation continue budget annuel
- Équipement MacBook Pro fourni
- 25 jours de congés payés`,
        type: JobType.FULL_TIME,
        experienceLevel: ExperienceLevel.SENIOR,
        workMode: WorkMode.HYBRID,
        location: { city: 'Cotonou', region: 'Littoral', country: 'Bénin', remoteAllowed: true },
        salary: { min: 800000, max: 1500000, currency: Currency.XOF, period: 'MONTHLY', negotiable: true },
        companyId: company.id,
        status: JobStatus.PUBLISHED,
        publishedAt: new Date(),
        openings: 2,
        isFeatured: true,
        skills: { connect: techSkills.map(s => ({ id: s.id })) },
        categories: { connect: techCategories.map(c => ({ id: c.id })) },
      },
    }),
    prisma.job.create({
      data: {
        title: 'Développeur Frontend React Junior',
        description: `Rejoignez notre équipe en tant que Développeur Frontend React Junior pour créer des interfaces utilisateur exceptionnelles.

**Missions :**
- Développer des composants React réutilisables
- Intégrer les maquettes Figma
- Optimiser les performances frontend
- Participer aux revues de code
- Collaborer avec l'équipe UX/UI`,
        requirements: `- 1-2 ans d'expérience React
- Maîtrise de JavaScript/TypeScript
- Connaissance de HTML/CSS moderne
- Notions de tests (Jest, React Testing Library)
- Git et workflow GitHub`,
        benefits: `- Salaire: 400k - 700k FCFA/mois
- Formation encadrée par des seniors
- Mutuelle santé
- Télétravail 1 jour/semaine
- Ambiance startup dynamique`,
        type: JobType.FULL_TIME,
        experienceLevel: ExperienceLevel.JUNIOR,
        workMode: WorkMode.HYBRID,
        location: { city: 'Cotonou', region: 'Littoral', country: 'Bénin', remoteAllowed: false },
        salary: { min: 400000, max: 700000, currency: Currency.XOF, period: 'MONTHLY', negotiable: true },
        companyId: company.id,
        status: JobStatus.PUBLISHED,
        publishedAt: new Date(),
        openings: 3,
        skills: { connect: skills.filter(s => ['javascript', 'typescript', 'react', 'git'].includes(s.slug)).map(s => ({ id: s.id })) },
        categories: { connect: [{ id: techCategories.find(c => c.slug === 'dev-web')!.id }] },
      },
    }),
    prisma.job.create({
      data: {
        title: 'DevOps Engineer',
        description: `Nous cherchons un DevOps Engineer pour automatiser et optimiser notre infrastructure cloud.

**Responsabilités :**
- Gérer l'infrastructure AWS (EC2, RDS, S3, CloudFront)
- Maintenir les pipelines CI/CD
- Implémenter l'Infrastructure as Code (Terraform)
- Monitoring et alerting (Prometheus, Grafana)
- Sécuriser les environnements`,
        requirements: `- 3+ ans en DevOps/SRE
- AWS certifié (associé minimum)
- Terraform, Docker, Kubernetes
- CI/CD (GitHub Actions, GitLab CI)
- Linux, scripting (Bash/Python)
- Monitoring: Prometheus, Grafana, ELK`,
        benefits: `- Salaire: 1M - 1.8M FCFA/mois
- Full remote possible
- Certification funding
- Conférences tech annuelles
- Stock options`,
        type: JobType.FULL_TIME,
        experienceLevel: ExperienceLevel.SENIOR,
        workMode: WorkMode.REMOTE,
        location: { city: 'Remote', country: 'Bénin', remoteAllowed: true },
        salary: { min: 1000000, max: 1800000, currency: Currency.XOF, period: 'MONTHLY', negotiable: true },
        companyId: company.id,
        status: JobStatus.PUBLISHED,
        publishedAt: new Date(),
        openings: 1,
        isUrgent: true,
        skills: { connect: skills.filter(s => ['docker', 'kubernetes', 'aws', 'terraform', 'linux', 'python'].includes(s.slug)).map(s => ({ id: s.id })) },
        categories: { connect: [{ id: techCategories.find(c => c.slug === 'devops-cloud')!.id }] },
      },
    }),
  ])

  console.log(`✅ Created ${jobs.length} demo jobs`)

  // Create demo application
  const application = await prisma.application.create({
    data: {
      candidateId: candidate.id,
      jobId: jobs[0].id,
      coverLetter: `Bonjour,

Je suis très intéressé par le poste de Senior Full Stack Developer chez TechCorp Bénin. Avec 5 ans d'expérience en développement React/Node.js, je suis convaincu de pouvoir apporter une valeur immédiate à votre équipe.

Mes réalisations récentes incluent :
- Refonte complète d'une plateforme e-commerce (React/Next.js + Node.js/NestJS)
- Migration vers une architecture microservices avec Docker/Kubernetes
- Mise en place de CI/CD réduisant le temps de déploiement de 80%

Je serais ravi d'échanger sur ce poste.

Cordialement,
Jean Dupont`,
      expectedSalary: '1200000',
      status: ApplicationStatus.PENDING,
    },
  })

  console.log('✅ Created demo application')

  // Create demo conversation
  const conversation = await prisma.conversation.create({
    data: {
      jobId: jobs[0].id,
      applicationId: application.id,
      subject: 'Candidature - Senior Full Stack Developer',
      participants: {
        create: [
          { userId: candidate.id },
          { userId: company.id },
        ],
      },
      messages: {
        create: [
          {
            senderId: candidate.id,
            content: 'Bonjour, je viens de postuler pour le poste de Senior Full Stack Developer. Je suis disponible pour un entretien cette semaine.',
            type: 'TEXT',
          },
          {
            senderId: company.id,
            content: 'Bonjour Jean, merci pour votre candidature. Votre profil correspond bien à nos attentes. Êtes-vous disponible jeudi 15h pour un entretien vidéo ?',
            type: 'TEXT',
          },
        ],
      },
    },
  })

  console.log('✅ Created demo conversation')

  // Create demo transaction
  await prisma.transaction.create({
    data: {
      userId: company.id,
      type: TransactionType.JOB_POSTING,
      amount: 50000,
      currency: Currency.XOF,
      provider: PaymentProvider.FLUTTERWAVE,
      reference: `TXN-${Date.now()}-DEMO1`,
      jobId: jobs[0].id,
      description: 'Publication offre Senior Full Stack Developer',
      status: 'COMPLETED',
      providerReference: 'FLW-DEMO-123',
      completedAt: new Date(),
    },
  })

  console.log('✅ Created demo transaction')

  // Create demo rating
  await prisma.rating.create({
    data: {
      raterId: company.id,
      targetId: candidate.id,
      type: RatingType.CANDIDATE,
      score: 5,
      comment: 'Excellent développeur, très professionnel et technique. Je recommande vivement.',
      applicationId: application.id,
    },
  })

  console.log('✅ Created demo rating')

  // Create demo notifications
  await Promise.all([
    prisma.notification.create({
      data: {
        userId: candidate.id,
        type: 'APPLICATION_STATUS',
        title: 'Candidature reçue',
        message: 'Votre candidature pour "Senior Full Stack Developer" a été reçue',
        data: { applicationId: application.id, jobId: jobs[0].id },
      },
    }),
    prisma.notification.create({
      data: {
        userId: company.id,
        type: 'NEW_APPLICATION',
        title: 'Nouvelle candidature',
        message: 'Jean Dupont a postulé à "Senior Full Stack Developer"',
        data: { applicationId: application.id, jobId: jobs[0].id },
      },
    }),
  ])

  console.log('✅ Created demo notifications')

  console.log('🎉 Database seed completed successfully!')
  console.log(`
  Demo accounts:
  - Admin: admin@jobexpress.bj / admin123
  - Company: company@demo.bj / company123
  - Candidate: candidate@demo.bj / candidate123
  `)
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })