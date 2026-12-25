import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ShieldCheck } from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(5);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((prev) => (prev > 1 ? prev - 1 : 1));
    }, 1000);
    const timer = setTimeout(() => {
      navigate('/dashboard', { replace: true });
    }, 5000);
    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [navigate]);

  return (
    <div className='min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-navy-900 via-blue-950 to-indigo-950 px-4 text-center text-white'>
      <div className='flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-2xl ring-4 ring-white/15 mb-6 animate-pulse'>
        <Compass className='h-10 w-10 text-white' />
      </div>
      <h1 className='text-4xl sm:text-5xl font-extrabold tracking-tight'>CardCompass</h1>
      <p className='mt-3 max-w-md text-sm sm:text-base text-blue-200'>
        Find the Best Credit Card for Your Lifestyle.
      </p>
      <div className='mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium text-blue-100'>
        <ShieldCheck className='h-4 w-4 text-emerald-400' />
        Opening Dashboard in {seconds}s...
      </div>
    </div>
  );
};