import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Home } from 'lucide-react';
import Button from '../components/common/Button';

export const NotFound = () => {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4">
        <AlertTriangle className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">404 - Page Not Found</h1>
      <p className="text-sm text-slate-600 mt-2 max-w-md">
        The page you are looking for does not exist or has been moved in this version of LifeLink.
      </p>
      <div className="mt-6">
        <Link to="/">
          <Button variant="primary" size="md" icon={Home}>
            Return to LifeLink Overview
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
