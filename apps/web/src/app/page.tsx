import { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Briefcase,
  Building2,
  Users,
  Star,
  ArrowRight,
  Search,
  MapPin,
  Clock,
  Tag,
  TrendingUp,
  CheckCircle,
} from 'lucide-react'

export const metadata: Metadata = {
  title: 'Trouvez votre emploi idéal au Bénin',
  description: 'La plateforme de référence pour l\'emploi au Bénin. Des milliers d\'offres d\'emploi à Cotonou, Porto-Novo et partout au Bénin.',
}

const stats = [
  { icon: Briefcase, value: '2,500+', label: 'Offres d\'emploi' },
  { icon: Building2, value: '800+', label: 'Entreprises' },
  { icon: Users, value: '50,000+', label: 'Candidats' },
  { icon: Star, value: '95%', label: 'Satisfaction' },
]

const categories = [
  { name: 'Technologie', icon: '💻', count: 450, color: 'blue' },
  { name: 'Finance & Comptabilité', icon: '💰', count: 320, color: 'green' },
  { name: 'Marketing & Ventes', icon: '📈', count: 280, color: 'purple' },
  { name: 'Ressources Humaines', icon: '👥', count: 150, color: 'orange' },
  { name: 'Ingénierie', icon: '⚙️', count: 400, color: 'gray' },
  { name: 'Santé', icon: '🏥', count: 200, color: 'red' },
  { name: 'Éducation', icon: '🎓', count: 180, color: 'indigo' },
  { name: 'Hôtellerie & Tourisme', icon: '🏨', count: 120, color: 'pink' },
]

const featuredJobs = [
  {
    id: '1',
    title: 'Senior Full Stack Developer',
    company: 'TechBenin Solutions',
    location: 'Cotonou',
    type: 'Temps plein',
    remote: 'Hybride',
    salary: '1.2M - 2M FCFA',
    posted: 'Il y a 2 jours',
    featured: true,
  },
  {
    id: '2',
    title: 'Directeur Financier',
    company: 'Banque Atlantique',
    location: 'Cotonou',
    type: 'Temps plein',
    remote: 'Sur site',
    salary: '2.5M - 4M FCFA',
    posted: 'Il y a 1 jour',
    featured: true,
  },
  {
    id: '3',
    title: 'Chef de Projet Marketing Digital',
    company: 'Afrikrea',
    location: 'Porto-Novo',
    type: 'Temps plein',
    remote: 'À distance',
    salary: '800K - 1.3M FCFA',
    posted: 'Il y a 3 jours',
    featured: false,
  },
  {
    id: '4',
    title: 'Infirmier Diplômé d\'État',
    company: 'CHN Cotonou',
    location: 'Cotonou',
    type: 'Temps plein',
    remote: 'Sur site',
    salary: '600K - 900K FCFA',
    posted: 'Il y a 5 jours',
    featured: false,
  },
]

export default function HomePage() {
  return (
    <main className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 via-background to-background py-20 lg:py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <Badge variant="secondary" className="mb-6 text-lg px-4 py-2">
              <TrendingUp className="mr-2 h-4 w-4" />
              Nouveautés : Alertes emploi personnalisées & Chat en temps réel
            </Badge>
            <h1 className="text-4xl lg:text-6xl font-bold tracking-tight text-foreground mb-6">
              Trouvez votre{' '}
              <span className="text-primary">emploi idéal</span>{' '}
              au Bénin
            </h1>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              La plateforme de référence pour l'emploi au Bénin. Des milliers d'offres à Cotonou, Porto-Novo et partout dans le pays. Postulez en un clic.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
              <Button size="xl" className="w-full sm:w-auto gap-2" asChild>
                <Link href="/jobs">
                  <Search className="h-5 w-5" />
                  Rechercher des offres
                </Link>
              </Button>
              <Button size="xl" variant="outline" className="w-full sm:w-auto" asChild>
                <Link href="/register?role=candidate">
                  Créer mon compte candidat
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="container mx-auto px-4 mt-16">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {stats.map((stat, index) => (
              <div key={index} className="text-center p-6 rounded-xl bg-card border shadow-sm">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary mb-4 mx-auto">
                  <stat.icon className="h-8 w-8" />
                </div>
                <div className="text-3xl lg:text-4xl font-bold text-foreground">{stat.value}</div>
                <div className="text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight mb-4">
              Explorer par catégorie
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Trouvez des offres dans votre domaine d'expertise
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 max-w-6xl mx-auto">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                href={`/jobs?category=${cat.name.toLowerCase().replace(/[&]/g, '').replace(/\s+/g, '-')}`}
                className="group p-6 rounded-xl bg-card border shadow-sm hover:shadow-md transition-all text-center"
              >
                <div className="text-4xl mb-3">{cat.icon}</div>
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                  {cat.name}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">{cat.count} offres</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl lg:text-4xl font-bold tracking-tight">
                Offres à la une
              </h2>
              <p className="text-muted-foreground">Les meilleures opportunités du moment</p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/jobs">
                Voir toutes les offres
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredJobs.map((job) => (
              <Card key={job.id} className={job.featured ? 'ring-2 ring-primary/20' : ''}>
                {job.featured && (
                  <div className="absolute top-4 right-4 z-10">
                    <Badge variant="secondary" className="gap-1">
                      <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                      À la une
                    </Badge>
                  </div>
                )}
                <CardContent className="p-6">
                  <div className="flex items-start gap-1 mb-3">
                    <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <span className="text-sm text-muted-foreground">{job.location}</span>
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2 line-clamp-2">
                    {job.title}
                  </h3>
                  <p className="text-muted-foreground mb-4">{job.company}</p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <Badge variant="outline" className="gap-1">
                      <Briefcase className="h-3 w-3" />
                      {job.type}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <Clock className="h-3 w-3" />
                      {job.remote}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t">
                    <span className="font-semibold text-primary">{job.salary}</span>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/jobs/${job.id}`}>
                        Voir détails
                        <ArrowRight className="ml-1 h-3 w-3" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold tracking-tight mb-4">
              Comment ça marche
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Trouvez votre prochain emploi en 3 étapes simples
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 text-primary mb-6 mx-auto">
                <CheckCircle className="h-10 w-10" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Créez votre profil</h3>
              <p className="text-muted-foreground">
                Inscrivez-vous gratuitement, complétez votre profil avec vos compétences, expériences et CV.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 text-primary mb-6 mx-auto">
                <Search className="h-10 w-10" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Recherchez des offres</h3>
              <p className="text-muted-foreground">
                Utilisez nos filtres avancés pour trouver les offres qui correspondent à votre profil.
              </p>
            </div>
            <div className="text-center p-6">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/10 text-primary mb-6 mx-auto">
                <ArrowRight className="h-10 w-10" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Postulez en un clic</h3>
              <p className="text-muted-foreground">
                Candidatez directement via la plateforme et suivez l'avancement de vos candidatures.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold tracking-tight mb-6">
            Prêt à trouver votre prochain emploi ?
          </h2>
          <p className="text-primary-foreground/80 max-w-2xl mx-auto mb-8">
            Rejoignez plus de 50 000 candidats qui nous font confiance pour leur recherche d'emploi.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button size="xl" variant="secondary" className="w-full sm:w-auto" asChild>
              <Link href="/register?role=candidate">
                Créer mon compte gratuit
              </Link>
            </Button>
            <Button size="xl" variant="outline" className="w-full sm:w-auto border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10" asChild>
              <Link href="/employer/register">
                Je suis un employeur
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Trust indicators */}
      <section className="py-16 bg-background">
        <div className="container mx-auto px-4">
          <p className="text-center text-muted-foreground mb-8">Ils nous font confiance</p>
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 opacity-60">
            <span className="text-xl font-bold text-primary">TechBenin</span>
            <span className="text-xl font-bold text-blue-600">Banque Atlantique</span>
            <span className="text-xl font-bold text-green-600">Afrikrea</span>
            <span className="text-xl font-bold text-red-600">CHN Cotonou</span>
            <span className="text-xl font-bold text-purple-600">MTN Bénin</span>
            <span className="text-xl font-bold text-orange-600">Cora Bénin</span>
          </div>
        </div>
      </section>
    </main>
  )
}