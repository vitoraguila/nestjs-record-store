import React from 'react';
import { Link } from 'react-router-dom';
import { Disc, ShoppingCart } from 'lucide-react';
import Card from '../components/atoms/Card';
import Button from '../components/atoms/Button';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 py-16">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="flex items-center space-x-3">
                <div className="p-3 bg-primary-600 rounded-full">
                  <Disc className="h-8 w-8 text-white" />
                </div>
                <h1 className="text-4xl md:text-6xl font-bold text-gray-900">
                  Record Store
                  <span className="bg-gradient-to-r from-primary-600 to-purple-600 bg-clip-text text-transparent">
                    Admin
                  </span>
                </h1>
              </div>
            </div>

            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Professional admin panel for managing vinyl records, CDs, and digital music inventory. Built with modern
              web technologies for optimal performance and user experience.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <Card className="p-8 text-center hover:shadow-xl transition-all duration-300 group">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-6 group-hover:scale-110 transition-transform">
                <Disc className="h-8 w-8 text-primary-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Records Management</h3>
              <p className="text-gray-600 mb-6">
                Create, edit, and manage your music inventory with MusicBrainz integration for automatic tracklist
                population.
              </p>
              <Link to="/records">
                <Button variant="primary" size="lg" className="w-full">
                  Manage Records
                </Button>
              </Link>
            </Card>

            <Card className="p-8 text-center hover:shadow-xl transition-all duration-300 group">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-6 group-hover:scale-110 transition-transform">
                <ShoppingCart className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Orders Management</h3>
              <p className="text-gray-600 mb-6">
                Process orders, track status, and manage customer information with intelligent stock validation.
              </p>
              <Link to="/orders">
                <Button variant="success" size="lg" className="w-full">
                  Manage Orders
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
