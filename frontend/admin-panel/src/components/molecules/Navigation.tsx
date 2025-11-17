import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Disc, ShoppingCart } from 'lucide-react';

export default function Navigation() {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Home, label: 'Dashboard', exactMatch: true },
    { path: '/records', icon: Disc, label: 'Records' },
    { path: '/orders', icon: ShoppingCart, label: 'Orders' },
  ];

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link to="/" className="flex items-center space-x-3">
            <div className="p-2 bg-primary-600 rounded-lg">
              <Disc className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="font-bold text-gray-900 text-lg">Record Store</div>
              <div className="text-xs text-gray-500 -mt-1">Admin Panel</div>
            </div>
          </Link>

          <nav className="flex space-x-1">
            {navItems.map(item => {
              const active = item.exactMatch
                ? location.pathname === item.path
                : location.pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                    active
                      ? 'bg-primary-50 text-primary-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span className="hidden sm:block">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
