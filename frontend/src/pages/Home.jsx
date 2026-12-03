import { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import {
  Search,
  ShieldCheck,
  Clock,
  Star,
  MapPin,
  ArrowRight,
  Sparkles,
  Sprout,
  Truck,
  BookOpen,
  Wrench,
  Home as HomeIcon,
  Briefcase,
  CheckCircle2,
  Users
} from 'lucide-react';

const POPULAR_CATEGORIES = [
  { name: 'Cleaning', icon: Sparkles },
  { name: 'Gardening', icon: Sprout },
  { name: 'Moving', icon: Truck },
  { name: 'Tutoring', icon: BookOpen },
  { name: 'Other', icon: Wrench }
];

const PREVIEW_TASKS = [
  {
    title: 'Backyard Leaf Clearing & Patio Sweep',
    category: 'Gardening',
    price: 75,
    location: 'Oakwood Neighborhood',
    schedule: 'Sat Morning · ~3 hrs',
    posted: '2h ago',
    homeowner: 'Maya R.',
    initial: 'M',
    applicants: 3
  },
  {
    title: 'Weekend Two-Bedroom Deep Clean',
    category: 'Cleaning',
    price: 120,
    location: 'Maple Heights',
    schedule: 'Sun Flexible · ~4 hrs',
    posted: '4h ago',
    homeowner: 'Daniel K.',
    initial: 'D',
    applicants: 5
  },
  {
    title: 'High School Algebra & Geometry Prep',
    category: 'Tutoring',
    price: 55,
    location: 'Cedar Park / Remote',
    schedule: 'Tue & Thu · 2 hrs',
    posted: 'Today',
    homeowner: 'Priya S.',
    initial: 'P',
    applicants: 2
  }
];

const Home = () => {
  const { user, isAdmin } = useContext(AuthContext);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/jobs?search=${encodeURIComponent(trimmed)}` : '/jobs');
  };

  const searchDestination = searchQuery.trim()
    ? `/jobs?search=${encodeURIComponent(searchQuery.trim())}`
    : '/jobs';

  const homeownerCtaPath = user
    ? isAdmin || String(user.role || '').toLowerCase() === 'admin'
      ? '/admin'
      : '/dashboard'
    : '/signup';

  return (
    <div className="bg-stone-50">
      {/* Split Hero Section */}
      <section className="relative overflow-hidden border-b border-stone-200/80 bg-gradient-to-b from-white via-stone-50 to-stone-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Hero Left */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs sm:text-sm font-semibold mb-6">
                <MapPin size={14} className="text-amber-600 flex-shrink-0" />
                <span>Trusted local tasks &amp; part-time neighborhood work</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold text-slate-900 tracking-tight leading-[1.1] mb-5">
                Get neighborhood tasks done by people{' '}
                <span className="text-teal-700">you can trust.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-8">
                TaskMatch connects homeowners with dependable locals and students for everyday
                help—from yard care and home cleaning to moving and tutoring.
              </p>

              {/* Inline Search Bar linking to /jobs */}
              <form
                onSubmit={handleSearchSubmit}
                className="bg-white border border-stone-200 rounded-2xl p-2 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-2 focus-within:ring-2 focus-within:ring-teal-500/30 focus-within:border-teal-700 transition-all max-w-2xl"
              >
                <div className="flex items-center flex-1 px-3">
                  <Search size={20} className="text-slate-400 flex-shrink-0 mr-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="What do you need help with? (e.g. cleaning, tutoring)"
                    aria-label="Search local tasks"
                    className="w-full py-2.5 bg-transparent text-slate-900 placeholder:text-slate-400 text-sm sm:text-base outline-none"
                  />
                </div>
                <Link
                  to={searchDestination}
                  className="inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-6 py-3 rounded-xl font-semibold text-sm sm:text-base shadow-xs hover:-translate-y-0.5 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500/30 flex-shrink-0"
                >
                  <span>Browse Tasks</span>
                  <ArrowRight size={17} />
                </Link>
              </form>

              {/* Popular Category Chips */}
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 mr-1">
                  Popular:
                </span>
                {POPULAR_CATEGORIES.map(({ name, icon: Icon }) => (
                  <Link
                    key={name}
                    to={`/jobs?category=${encodeURIComponent(name)}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-stone-200/90 text-slate-700 hover:text-teal-800 hover:border-teal-300 hover:bg-teal-50/50 text-xs sm:text-sm font-medium transition-all hover:-translate-y-0.5 shadow-2xs"
                  >
                    <Icon size={14} className="text-teal-700" />
                    <span>{name}</span>
                  </Link>
                ))}
              </div>
            </motion.div>

            {/* Hero Right: Animated Floating Preview Task Cards */}
            <div className="lg:col-span-5">
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
                className="relative rounded-3xl bg-gradient-to-br from-teal-50/70 via-stone-100/80 to-amber-50/70 border border-stone-200/80 p-4 sm:p-6 shadow-sm"
              >
                <div className="flex items-center justify-between mb-4 px-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Live Neighborhood Feed
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 bg-white/90 border border-teal-200/70 px-2.5 py-1 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
                    Active locally
                  </span>
                </div>

                <div className="space-y-3.5">
                  {PREVIEW_TASKS.map((task, idx) => (
                    <motion.div
                      key={task.title}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: [0, -4, 0] }}
                      transition={{
                        opacity: { duration: 0.35, delay: 0.15 + idx * 0.1 },
                        y: {
                          duration: 4.5 + idx * 0.6,
                          repeat: Infinity,
                          repeatType: 'reverse',
                          ease: 'easeInOut',
                          delay: idx * 0.4
                        }
                      }}
                    >
                      <Link
                        to={`/jobs?category=${encodeURIComponent(task.category)}`}
                        className="block bg-white border border-stone-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group"
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="min-w-0">
                            <span className="inline-block text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200/60 px-2.5 py-0.5 rounded-full mb-1.5">
                              {task.category}
                            </span>
                            <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base leading-snug group-hover:text-teal-800 transition-colors">
                              {task.title}
                            </h3>
                          </div>
                          <span className="flex-shrink-0 font-display font-bold text-base text-amber-800 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-xl tabular-nums">
                            ${task.price}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mb-3">
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={13} className="text-teal-700" />
                            {task.location}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={13} className="text-amber-600" />
                            {task.schedule}
                          </span>
                        </div>

                        <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-teal-700 text-white flex items-center justify-center font-semibold text-[11px]">
                              {task.initial}
                            </div>
                            <span className="font-medium text-slate-700">{task.homeowner}</span>
                          </div>
                          <span className="text-slate-600 font-medium inline-flex items-center gap-1">
                            <Users size={13} className="text-teal-700" />
                            <span className="tabular-nums">{task.applicants}</span> applied ·{' '}
                            {task.posted}
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Dual-Audience Section: For Homeowners vs. For Job Seekers */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Built for both sides of the street
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2 mb-3 tracking-tight">
              Simple for homeowners. Rewarding for helpers.
            </h2>
            <p className="text-slate-600 text-base sm:text-lg">
              Whether you need an extra pair of hands this weekend or want flexible part-time
              earnings nearby, TaskMatch keeps things clear from start to finish.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
            {/* Homeowners Card */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35 }}
              className="bg-white border border-stone-200/80 rounded-2xl shadow-sm p-7 sm:p-9 flex flex-col hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center">
                  <HomeIcon size={24} />
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                  For Homeowners
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">
                Tick off your weekend to-do list
              </h3>
              <p className="text-slate-600 mb-6 leading-relaxed">
                Post odd jobs around the house with an upfront price and connect directly with
                motivated neighbors ready to help.
              </p>

              <ul className="space-y-3 mb-8 flex-1">
                {[
                  'Post a task with budget and location in under two minutes',
                  'Review interested applicants from your dashboard',
                  'Coordinate timing directly with built-in task chat'
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <Link
                to={homeownerCtaPath}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm transition-all shadow-xs hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <span>{user ? 'Go to Dashboard' : 'Post Your First Task'}</span>
                <ArrowRight size={16} />
              </Link>
            </motion.div>

            {/* Job Seekers Card */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="bg-white border border-stone-200/80 rounded-2xl shadow-sm p-7 sm:p-9 flex flex-col hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center">
                  <Briefcase size={24} />
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80">
                  For Job Seekers
                </span>
              </div>

              <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">
                Pick up flexible local work
              </h3>
              <p className="text-slate-600 mb-6 leading-relaxed">
                Great for students and locals looking for straightforward, part-time tasks
                without long applications or guesswork.
              </p>

              <ul className="space-y-3 mb-8 flex-1">
                {[
                  'Filter tasks by category, remote/local, and pay instantly',
                  'See clear fixed rates upfront before you apply',
                  'Track applications and chat with homeowners in one place'
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 size={18} className="text-teal-700 flex-shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <Link
                to="/jobs"
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 rounded-xl bg-stone-100 hover:bg-stone-200/80 text-slate-900 border border-stone-200 font-semibold text-sm transition-all hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              >
                <span>Explore Open Tasks</span>
                <ArrowRight size={16} />
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trust & Safety Feature Strip */}
      <section className="py-14 bg-white border-t border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200/70 text-teal-700 flex items-center justify-center flex-shrink-0">
                <ShieldCheck size={24} />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                  Account-Verified Neighbors
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Every homeowner and job seeker signs in with a dedicated role profile before
                  posting or messaging.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center flex-shrink-0">
                <Clock size={24} />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                  Quick &amp; Flexible Scheduling
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Find one-off weekend tasks that fit around classes or get urgent chores handled
                  quickly.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200/70 text-teal-700 flex items-center justify-center flex-shrink-0">
                <Star size={24} />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                  Direct &amp; Transparent
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Upfront task pricing and instant 1-on-1 chat keep expectations clear for
                  everyone.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
