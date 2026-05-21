import React from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Clock, Star } from 'lucide-react';

const Home = () => {
  return (
    <div>
      {/* Hero Section */}
      <section className="bg-primary text-white py-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-6 tracking-tight">
            Find the perfect task. <br className="hidden md:block"/> Hire the perfect talent.
          </h1>
          <p className="text-xl md:text-2xl text-indigo-200 mb-10 max-w-3xl mx-auto">
            TaskMatch connects homeowners with skilled locals for part-time jobs and quick tasks.
          </p>
          
          <div className="max-w-3xl mx-auto bg-white rounded-full p-2 flex items-center shadow-2xl">
            <Search className="text-gray-400 ml-4" size={24} />
            <input 
              type="text" 
              placeholder="What do you need help with? (e.g. cleaning, tutoring, moving)" 
              className="flex-1 px-4 py-3 outline-none text-gray-800 text-lg"
            />
            <Link to="/jobs" className="bg-secondary hover:bg-emerald-600 text-white px-8 py-3 rounded-full font-semibold transition-colors text-lg">
              Search
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 grid md:grid-cols-3 gap-10">
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <ShieldCheck size={32} />
            </div>
            <h3 className="text-2xl font-bold mb-3">Verified Users</h3>
            <p className="text-gray-600">Every homeowner and job seeker is verified through Google Auth for your safety.</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Clock size={32} />
            </div>
            <h3 className="text-2xl font-bold mb-3">Quick & Flexible</h3>
            <p className="text-gray-600">Find part-time work that fits your schedule, or get tasks done immediately.</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Star size={32} />
            </div>
            <h3 className="text-2xl font-bold mb-3">Community Rated</h3>
            <p className="text-gray-600">Build your reputation with reviews and ratings after every completed task.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
